/**
 * Textos traducidos de la base de datos (jsonb con un string por idioma).
 *
 * Son los idiomas del contenido (nombres de recetas, etc.), distintos de `supportedLngs` de i18n, que son los
 * de la interfaz. La base exige los cinco en cada texto (CHECK `*_translated`, error 23514 si falta alguno).
 * Para añadir un idioma hay que tocar también la base: ver nutrition-proton.
 */
export const CONTENT_LANGUAGES = ["es", "en", "pt", "fr", "de"] as const;
export type ContentLanguage = (typeof CONTENT_LANGUAGES)[number];

/** Texto con los cinco idiomas, tal como lo guarda la base */
export type TranslatedText = Record<ContentLanguage, string>;

/** Texto en edición: puede faltar cualquier idioma o estar en blanco */
export type PartialTranslatedText = Partial<Record<ContentLanguage, string>>;

/** Idiomas sin texto (vacío o en blanco) */
export const missingLanguages = (text: PartialTranslatedText | null | undefined): ContentLanguage[] =>
  CONTENT_LANGUAGES.filter((lng) => !text?.[lng]?.trim());

export const isFullyTranslated = (text: PartialTranslatedText | null | undefined): text is TranslatedText =>
  missingLanguages(text).length === 0;

/** Los cinco idiomas sin espacios sobrantes (vacío el que falte): para guardar, o comparar sin que importe un idioma ausente */
export const trimText = (text: PartialTranslatedText) =>
  Object.fromEntries(CONTENT_LANGUAGES.map((lng) => [lng, text[lng]?.trim() ?? ""])) as TranslatedText;

/** Idioma de origen para traducir: el activo si tiene texto; si no, el primero de CONTENT_LANGUAGES que lo tenga */
export const sourceLanguage = (text: PartialTranslatedText, active: ContentLanguage) =>
  [active, ...CONTENT_LANGUAGES].find((code) => text[code]?.trim());

/**
 * Quita las traducciones atrasadas: las que siguen como en `before` aunque el español haya cambiado. Corregir una
 * traducción no toca las demás
 */
export const dropOutdatedLanguages = (text: PartialTranslatedText, before: PartialTranslatedText): PartialTranslatedText => {
  const now = trimText(text);
  const was = trimText(before);
  if (!now.es || now.es === was.es) return text;
  return Object.fromEntries(Object.entries(now).filter(([lng, value]) => value !== was[lng as ContentLanguage]));
};

/** Rellena con una traducción los idiomas que siguen vacíos (nunca pisa texto). `filled`: cuántos ha rellenado */
export const fillMissingLanguages = (text: PartialTranslatedText, translation: PartialTranslatedText | undefined) => {
  const languages = missingLanguages(text).filter((lng) => translation?.[lng]?.trim());
  return {
    text: { ...text, ...Object.fromEntries(languages.map((lng) => [lng, translation?.[lng]])) } as PartialTranslatedText,
    filled: languages.length,
  };
};
