import i18next, { type BackendModule, type ResourceLanguage } from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

export const savedLngKey = "lng"
export const supportedLngs = ["en", 'es'] as const;
export type SupportedLanguage = typeof supportedLngs[number];

// Cada idioma va en su propio archivo del build y solo se descarga el que se usa
const locales: Record<SupportedLanguage, () => Promise<{ default: ResourceLanguage }>> = {
    en: () => import("./locales/en"),
    es: () => import("./locales/es"),
};

export const loadLocale = async (language: SupportedLanguage): Promise<ResourceLanguage> =>
    (await locales[language]()).default;

const localeBackend: BackendModule = {
    type: "backend",
    init: () => undefined,
    // Si no se puede descargar (sin red, o el archivo ya no existe tras publicar otra versión), el otro
    // idioma: i18next no lo reintenta y se verían las claves. Al recargar se vuelve a pedir el elegido
    read: async (language: string, namespace: string) => {
        const locale = await loadLocale(language as SupportedLanguage).catch((error: unknown) => {
            const other = supportedLngs.find((lng) => lng !== language);
            if (!other) throw error;
            console.error(`Error loading locale "${language}", using "${other}":`, error);
            return loadLocale(other);
        });
        return locale[namespace];
    },
};

/** Se resuelve con los textos del idioma ya cargados: hasta entonces no se puede pintar la app */
export const i18nReady = i18next
    .use(localeBackend)
    .use(LanguageDetector)
    .use(initReactI18next) // passes i18n down to react-i18next
    .init({
        ns: ["system", "auth", "data", "forms", "home"],
        // El español no recurre al inglés: habría que descargar los dos. Un idioma no soportado usa el inglés
        fallbackLng: { es: [], default: ["en"] },
        supportedLngs: supportedLngs,
        load: "languageOnly",
        // detection options: prefer navigator languages, then querystring/localStorage/cookie
        detection: {
            // 1. Pon 'localStorage' al principio del orden
            order: ["localStorage", "navigator", "querystring", "cookie", "htmlTag"],
            // 2. Dile a i18next qué clave buscar en localStorage
            lookupLocalStorage: savedLngKey,
            // 3. Guarda automáticamente la selección del usuario en localStorage
            caches: ["localStorage"],
        },

        interpolation: {
            escapeValue: false // react already safes from xss
        }
    });

// Idioma del documento (WCAG 3.1.1): lectores de pantalla y traductores lo leen de <html lang>
const syncHtmlLang = (lng?: string) => {
    const code = (lng ?? i18next.resolvedLanguage ?? i18next.language ?? "es").slice(0, 2);
    document.documentElement.lang = code;
};
i18next.on("initialized", () => syncHtmlLang(i18next.language));
i18next.on("languageChanged", syncHtmlLang);
syncHtmlLang(i18next.language || undefined);

export default i18next;
