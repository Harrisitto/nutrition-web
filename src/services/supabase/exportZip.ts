import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@src/services/supabase/client";

// Registro de fin del directorio central de un zip sin comentario: su firma ("PK\x05\x06") y su tamaño
const ZIP_END_SIGNATURE = 0x06054b50;
const ZIP_END_SIZE = 22;

/** Error de la función con `code` y `details`, como los de la base de datos (isHealthConsentWithdrawnError...) */
const toExportError = async (error: FunctionsHttpError) => {
  const response = error.context as Response;
  let body: { error?: string; code?: string; details?: string } = {};
  try {
    body = (await response.json()) ?? {};
  } catch {
    // La respuesta no es JSON (p.ej. un error de la pasarela)
  }
  return Object.assign(new Error(body.error ?? error.message), {
    code: response.status === 413 ? "export_too_large" : body.code,
    details: body.details,
  });
};

export const isTooLargeError = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && error.code === "export_too_large";

/**
 * Edge function `export-zipped-data`: con `{ client_ids }`, un zip con los datos y ficheros de esos clientes; con
 * `{}`, con los del propio usuario. Lanza si el zip está cortado: sin el final del directorio central no se puede
 * dar por buena la exportación. Se comprueba que esté justo al final porque fflate lo busca hacia atrás y podría
 * encontrar el de un adjunto que también sea un zip (docx, xlsx...).
 */
export const fetchExportZip = async (body: { client_ids?: string[] }) => {
  // La función responde siempre application/octet-stream, lo único con lo que supabase-js devuelve un Blob:
  // application/zip lo leería como texto y lo corrompería
  const { data, error } = await supabase.functions.invoke<Blob>("export-zipped-data", { body });
  if (error) throw error instanceof FunctionsHttpError ? await toExportError(error) : error;
  if (!(data instanceof Blob)) throw new Error("export-zipped-data did not return a file");
  const bytes = new Uint8Array(await data.arrayBuffer());
  const end = bytes.length - ZIP_END_SIZE;
  if (end < 0 || new DataView(bytes.buffer).getUint32(end, true) !== ZIP_END_SIGNATURE) {
    throw new Error("truncated zip");
  }
  return { blob: data, bytes };
};
