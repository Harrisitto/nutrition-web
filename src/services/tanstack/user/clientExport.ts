import { useCallback, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { strFromU8, unzipSync } from "fflate";
import { fetchExportZip, isTooLargeError } from "@src/services/supabase/exportZip";
import { isHealthConsentWithdrawnError } from "@src/services/supabase/errors";
import { saveBlobAsFile } from "@src/helpers/files";
import { useNotification } from "@src/store/slices/notification/hook";

export type ClientExportResult = { failedFiles: string[] };

/** Entrada de `errores.json`, la última del zip y solo presente si algo ha fallado */
type ExportZipError = {
  id: string;
  name?: string;
  reason: "withdrawn" | "error" | "files";
  failedFiles?: number;
  files?: string[];
};

const ERRORS_ENTRY = "errores.json";

const todayIso = () => new Date().toISOString().slice(0, 10);

/** "María Pérez" -> "maria-perez" (para el nombre de los ficheros) */
export const slugify = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "cliente";

/** Zip de uno o varios clientes, con las entradas de su `errores.json` (solo se descomprime esa entrada) */
const fetchClientsZip = async (clientIds: string[]) => {
  const { blob, bytes } = await fetchExportZip({ client_ids: clientIds });
  const entry = unzipSync(bytes, { filter: (file) => file.name === ERRORS_ENTRY })[ERRORS_ENTRY];
  const errors = entry ? (JSON.parse(strFromU8(entry)) as { errors: ExportZipError[] }).errors : [];
  return { blob, errors };
};

/**
 * Descarga los datos de un cliente (nutricionista aceptado) en `ezfood-cliente-<nombre>-<fecha>.zip`: su JSON y sus
 * ficheros (GPX, imágenes de carreras, documentos). Devuelve los ficheros que no se pudieron incluir.
 */
export const useExportClient = () => {
  const { add, addMutationError } = useNotification();

  return useMutation({
    mutationFn: async ({ clientId, name }: { clientId: string; name: string }): Promise<ClientExportResult> => {
      const { blob, errors } = await fetchClientsZip([clientId]);
      saveBlobAsFile(blob, `ezfood-cliente-${slugify(name)}-${todayIso()}.zip`);
      return { failedFiles: errors.find((e) => e.id === clientId && e.reason === "files")?.files ?? [] };
    },
    onSuccess: ({ failedFiles }) => {
      if (failedFiles.length > 0) {
        add({
          type: "error",
          message: "data:clientExport.someFilesFailed",
          params: { count: failedFiles.length },
          duration: 10000,
        });
      } else {
        add({ type: "success", message: "data:clientExport.success" });
      }
    },
    onError: (error, { name }) => {
      if (isHealthConsentWithdrawnError(error)) {
        add({ type: "error", message: "data:clientExport.withdrawn", params: { name }, duration: 10000 });
      } else if (isTooLargeError(error)) {
        add({ type: "error", message: "data:clientExport.tooLargeSingle", duration: 10000 });
      } else {
        addMutationError(error);
      }
    },
  });
};

export type BulkExportFailure = {
  id: string;
  name: string;
  /** withdrawn: consentimiento retirado; files: se bajó el JSON pero no todos los ficheros; error: cualquier otro */
  reason: "withdrawn" | "error" | "files";
  failedFiles?: number;
};

type BulkClient = { id: string; name: string };

/**
 * Exporta los datos de varios clientes en UNA llamada, que devuelve `ezfood-clientes-<fecha>.zip`. Un fallo en un
 * cliente no detiene a los demás. `finished` + `failures` vacío = todo descargado. No hay progreso por cliente:
 * `progress` es siempre null y `phase` es "files" mientras se ejecuta. `tooLarge`: superado el límite (413).
 */
export const useExportAllClients = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [progress] = useState<{ done: number; total: number } | null>(null);
  const [phase, setPhase] = useState<"data" | "files" | null>(null);
  const [failures, setFailures] = useState<BulkExportFailure[]>([]);
  const [finished, setFinished] = useState(false);
  const [tooLarge, setTooLarge] = useState(false);
  const runningRef = useRef(false);

  const run = useCallback(async (clients: BulkClient[]) => {
    if (runningRef.current || clients.length === 0) return;
    runningRef.current = true;
    setIsRunning(true);
    setFinished(false);
    setFailures([]);
    setTooLarge(false);
    setPhase("files");
    let failed: BulkExportFailure[] = [];

    try {
      const { blob, errors } = await fetchClientsZip(clients.map((client) => client.id));
      const found: BulkExportFailure[] = errors.map(({ id, name, reason, failedFiles, files }) => ({
        id,
        name: clients.find((client) => client.id === id)?.name ?? name ?? id,
        reason,
        ...(reason === "files" && { failedFiles: failedFiles ?? files?.length }),
      }));
      // Si no se ha podido exportar ningún cliente no se guarda un zip sin datos
      if (clients.some((client) => !found.some((f) => f.id === client.id && f.reason !== "files"))) {
        saveBlobAsFile(blob, `ezfood-clientes-${todayIso()}.zip`);
      }
      failed = found;
    } catch (error) {
      // Si falla la llamada entera fallan TODOS: una lista vacía se tomaría como exportación completa (permite
      // borrar la cuenta sin avisar). Con un solo cliente la función responde con el error de ese cliente
      const reason = clients.length === 1 && isHealthConsentWithdrawnError(error) ? "withdrawn" : "error";
      failed = clients.map(({ id, name }) => ({ id, name, reason }));
      setTooLarge(isTooLargeError(error));
    } finally {
      setFailures(failed);
      setPhase(null);
      setFinished(true);
      setIsRunning(false);
      runningRef.current = false;
    }
  }, []);

  return { run, isRunning, progress, phase, failures, finished, tooLarge };
};
