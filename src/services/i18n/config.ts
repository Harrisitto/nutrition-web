import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import enSystem from "./locales/en/system.json";
import enAuth from "./locales/en/auth.json";
import enApp from "./locales/en/data.json";
import enForms from "./locales/en/forms.json";
import enHome from "./locales/en/home.json";

import esSystem from "./locales/es/system.json";
import esAuth from "./locales/es/auth.json";
import esApp from "./locales/es/data.json";
import esForms from "./locales/es/forms.json";
import esHome from "./locales/es/home.json";

export const resources = {
    en: {
        system: enSystem,
        auth: enAuth,
        data: enApp,
        forms: enForms,
        home: enHome,
    }, // English translations
    es: {
        system: esSystem,
        auth: esAuth,
        data: esApp,
        forms: esForms,
        home: esHome,
    }, // Spanish translations
};

export const savedLngKey = "lng"
export const supportedLngs = ["en", 'es'] as const;
export type SupportedLanguage = typeof supportedLngs[number];

i18next
    .use(LanguageDetector)
    .use(initReactI18next) // passes i18n down to react-i18next
    .init({
        resources,
        fallbackLng: "en",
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
