import i18next, { type i18n } from "i18next";
import { queryOptions } from "@tanstack/react-query";
import { loadLocale, type SupportedLanguage } from "@src/services/i18n/config";
import { queryKeys } from "@src/services/tanstack/keys";

/**
 * Traducciones para pintar la imagen de la carrera en el idioma del corredor, que puede no ser
 * el de la web. Es una instancia aparte (no un clon de la global): cambiarle el idioma no toca
 * el de la web ni el que el detector guarda en localStorage. Falla si no se pueden descargar.
 */
const loadPosterI18n = async (language: SupportedLanguage): Promise<i18n> => {
  const instance = i18next.createInstance({
    resources: { [language]: await loadLocale(language) },
    lng: language,
    interpolation: { escapeValue: false },
    showSupportNotice: false,
  });
  await instance.init();
  return instance;
};

/** La comparten la vista previa y el png, para prepararlas una sola vez por idioma */
export const posterI18nQuery = (language: SupportedLanguage) =>
  queryOptions({
    queryKey: queryKeys({ language }).data.posterI18n,
    queryFn: () => loadPosterI18n(language),
    staleTime: Infinity,
    // Sin conexión, que falle y se avise en vez de quedarse en pausa
    networkMode: "always",
  });
