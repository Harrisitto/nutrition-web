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
