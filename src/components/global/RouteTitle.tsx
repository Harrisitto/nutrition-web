import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { APP_ROUTES } from "@src/hooks/navigation/routes";

// Clave (system:a11y.routeTitles.*) de cada ruta principal. Se busca por la ruta exacta
// y, si no, por la más larga que sea prefijo (las rutas con comodín no se listan)
const TITLE_KEYS: [string, string][] = [
  [APP_ROUTES.HOME, "home"],
  [APP_ROUTES.INFO, "info"],
  [APP_ROUTES.SIGN_UP, "signUp"],
  [APP_ROUTES.PRIVACY_POLICY, "privacyPolicy"],
  [APP_ROUTES.REFERENCES, "references"],
  [APP_ROUTES.DATABASE_EDITORS, "editors"],
  [APP_ROUTES.DASHBOARD, "planning"],
  [APP_ROUTES.CANCEL_PAYMENT, "cancelPayment"],
  [APP_ROUTES.CONFIG, "config"],
  [APP_ROUTES.INVITE_CLIENT, "inviteClient"],
  [APP_ROUTES.RECIPES_CONFIG, "recipes"],
  [APP_ROUTES.MY_RECIPES, "recipes"],
  [APP_ROUTES.KEYBOARD, "keyboard"],
  [APP_ROUTES.AUTH_MANAGEMENT, "authManagement"],
  [APP_ROUTES.RACE_INGREDIENTS, "raceIngredients"],
  [APP_ROUTES.APPOINTMENT_THEMES, "appointmentThemes"],
  [APP_ROUTES.GLOBAL_USER_PRESETS, "presets"],
  [APP_ROUTES.MY_VIDEOS, "videos"],
  [APP_ROUTES.DOCUMENTS, "documents"],
  [APP_ROUTES.APP_UPDATES, "updates"],
  [APP_ROUTES.FORM_PRESET, "presets"],
  [APP_ROUTES.FORM_MEASURE, "measures"],
  [APP_ROUTES.FORM_CLIENT_RECIPES, "recipes"],
  [APP_ROUTES.FORM_APPOINTMENT, "appointment"],
  [APP_ROUTES.APPOINTMENTS, "appointments"],
  [APP_ROUTES.APPOINTMENTS_CALENDAR, "calendar"],
  [APP_ROUTES.RACES, "races"],
  [APP_ROUTES.DIETS, "diets"],
  [APP_ROUTES.FORM_CLIENT_DIET, "diets"],
  [APP_ROUTES.NOT_FOUND, "notFound"],
];

const normalize = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

const findKey = (pathname: string): string | null => {
  const path = normalize(pathname);
  let best: { len: number; key: string } | null = null;
  for (const [route, key] of TITLE_KEYS) {
    const r = normalize(route);
    const matches = path === r || (r !== "/" && path.startsWith(`${r}/`));
    if (matches && (!best || r.length > best.len)) best = { len: r.length, key };
  }
  return best?.key ?? null;
};

/** Pone document.title según la ruta (WCAG 2.4.2). No pinta nada. */
export const RouteTitle = () => {
  const { pathname } = useLocation();
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const key = findKey(pathname);
    document.title = key ? `${t(`system:a11y.routeTitles.${key}`)} · EzFood` : "EzFood";
  }, [pathname, t, i18n.language]);

  return null;
};
