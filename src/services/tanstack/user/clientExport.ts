import { useCallback, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import { isHealthConsentWithdrawnError } from "@src/services/supabase/errors";
import { saveBlobAsFile, saveJsonAsFile } from "@src/helpers/files";
import { useNotification } from "@src/store/slices/notification/hook";

// Pausa entre descargas de ficheros: el navegador puede bloquear muchas descargas seguidas
const PAUSE_BETWEEN_FILES_MS = 400;

type ExportFile = { bucket: string; path: string };

type ClientExportPayload = { files?: ExportFile[] } & Record<string, unknown>;

export type ClientExportResult = { failedFiles: string[]; totalFiles: number };

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const todayIso = () => new Date().toISOString().slice(0, 10);

/** "María Pérez" -> "maria-perez" (para el nombre de los ficheros) */
export const slugify = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "cliente";

const fileNameOf = (path: string) => path.split("/").filter(Boolean).pop() ?? "archivo";

/** RPC nutri_clients_export: 42501 si no es el nutricionista aceptado, o con reason health_consent_withdrawn */
const fetchClientExport = async (clientId: string) => {
  const { data, error } = await supabase.rpc("nutri_clients_export", { p_client_id: clientId });
  if (error) throw error;
  return (data ?? {}) as ClientExportPayload;
};

const listFiles = (payload: ClientExportPayload) =>
  Array.isArray(payload.files) ? payload.files.filter((f) => f?.bucket && f?.path) : [];

/**
 * Descarga los ficheros de Storage uno a uno (sin zip) con el nombre `ezfood-cliente-<slug>-<fichero>`; si dos
 * comparten nombre se añade un número. Un fallo (p.ej. 404) no corta el resto: se devuelve la ruta fallida.
 */
const downloadFiles = async (slug: string, files: ExportFile[]) => {
  const failedFiles: string[] = [];
  const used = new Set<string>();
  for (const [index, file] of files.entries()) {
    if (index > 0) await sleep(PAUSE_BETWEEN_FILES_MS);
    try {
      const { data, error } = await supabase.storage.from(file.bucket).download(file.path);
      if (error || !data) throw error ?? new Error("empty file");
      const base = fileNameOf(file.path);
      const dot = base.lastIndexOf(".");
      const stem = dot > 0 ? base.slice(0, dot) : base;
      const ext = dot > 0 ? base.slice(dot) : "";
      let name = `ezfood-cliente-${slug}-${stem}${ext}`;
      for (let n = 2; used.has(name); n++) name = `ezfood-cliente-${slug}-${stem}-${n}${ext}`;
      used.add(name);
      saveBlobAsFile(data, name);
    } catch {
      failedFiles.push(`${file.bucket}/${file.path}`);
    }
  }
  return failedFiles;
};

/**
 * Descarga los datos de un cliente (nutricionista aceptado): su JSON `ezfood-cliente-<nombre>-<fecha>.json` y
 * después cada fichero (GPX, imágenes de carreras, documentos). Devuelve los ficheros que no se pudieron bajar.
 */
export const useExportClient = () => {
  const { add, addMutationError } = useNotification();

  return useMutation({
    mutationFn: async ({ clientId, name }: { clientId: string; name: string }): Promise<ClientExportResult> => {
      const payload = await fetchClientExport(clientId);
      const slug = slugify(name);
      saveJsonAsFile(payload, `ezfood-cliente-${slug}-${todayIso()}.json`);
      const files = listFiles(payload);
      const failedFiles = await downloadFiles(slug, files);
      return { failedFiles, totalFiles: files.length };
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
 * Exporta los datos de varios clientes uno tras otro. Todos los JSON van en UN fichero
 * `ezfood-clientes-<fecha>.json` ({ exported_at, clients }) y luego se bajan los ficheros de Storage con una
 * pausa. Un fallo en un cliente no detiene a los demás. `finished` + `failures` vacío = todo descargado.
 */
export const useExportAllClients = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [phase, setPhase] = useState<"data" | "files" | null>(null);
  const [failures, setFailures] = useState<BulkExportFailure[]>([]);
  const [finished, setFinished] = useState(false);
  const runningRef = useRef(false);

  const run = useCallback(async (clients: BulkClient[]) => {
    if (runningRef.current || clients.length === 0) return;
    runningRef.current = true;
    setIsRunning(true);
    setFinished(false);
    setFailures([]);
    setPhase("data");
    setProgress({ done: 0, total: clients.length });
    const failed: BulkExportFailure[] = [];
    const exported: { client: BulkClient; payload: ClientExportPayload }[] = [];

    try {
      for (const [index, client] of clients.entries()) {
        try {
          exported.push({ client, payload: await fetchClientExport(client.id) });
        } catch (error) {
          failed.push({
            id: client.id,
            name: client.name,
            reason: isHealthConsentWithdrawnError(error) ? "withdrawn" : "error",
          });
        }
        setProgress({ done: index + 1, total: clients.length });
      }

      if (exported.length > 0) {
        saveJsonAsFile(
          {
            exported_at: new Date().toISOString(),
            clients: exported.map(({ client, payload }) => ({ client_id: client.id, name: client.name, ...payload })),
          },
          `ezfood-clientes-${todayIso()}.json`,
        );
        setPhase("files");
        for (const { client, payload } of exported) {
          const files = listFiles(payload);
          if (files.length === 0) continue;
          await sleep(PAUSE_BETWEEN_FILES_MS);
          const failedFiles = await downloadFiles(slugify(client.name), files);
          if (failedFiles.length > 0) {
            failed.push({ id: client.id, name: client.name, reason: "files", failedFiles: failedFiles.length });
          }
        }
      }
    } finally {
      setFailures(failed);
      setPhase(null);
      setFinished(true);
      setIsRunning(false);
      runningRef.current = false;
    }
  }, []);

  return { run, isRunning, progress, phase, failures, finished };
};
