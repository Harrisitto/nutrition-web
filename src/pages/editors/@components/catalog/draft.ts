import { trimText, type PartialTranslatedText } from "@src/helpers/translatedText";
import type { EditorCatalogItem } from "@src/services/tanstack/data/editorCatalogs";

/**
 * Lo que se está editando: `translated` en las unidades, estados y métodos; `plain` (nombre) y `url` en las fuentes.
 * La parte que no toca a la ventana se queda vacía
 */
export type CatalogDraft = { translated: PartialTranslatedText; plain: string; url: string };

export const toDraft = (item: EditorCatalogItem | null): CatalogDraft => {
  if (item && "url" in item) return { translated: {}, plain: item.name, url: item.url ?? "" };
  return { translated: item?.fullName ?? {}, plain: "", url: "" };
};

/** Para saber si hay cambios sin que importen los espacios sobrantes */
export const draftKey = (draft: CatalogDraft) =>
  JSON.stringify([trimText(draft.translated), draft.plain.trim(), draft.url.trim()]);

/** Solo estos se enlazan: nunca otro esquema como href */
export const isHttpUrl = (value: string) => {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};
