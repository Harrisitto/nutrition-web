/**
 * Datos del titular del sitio que exige el art. 10 de la LSSI.
 *
 * No se escriben aquí: el repositorio es público. Se leen al compilar de las variables VITE_LEGAL_OWNER_*
 * del `.env`, que git ignora (ver `.env.example`). Mientras falte alguna (`isLegalOwnerComplete` es false)
 * no se publica nada a medias: el enlace del pie de la página de inicio no se muestra y la ruta
 * `/legal-notice` enseña la página 404.
 *
 * `registry` (datos del Registro Mercantil, si procede) y `professionalInfo` (colegio profesional,
 * número de colegiado y título, si la actividad es una profesión regulada) son opcionales.
 */
export type LegalOwner = {
  name: string | null;
  taxId: string | null;
  address: string | null;
  email: string;
  registry?: string;
  professionalInfo?: string;
};

// Vacía o sin definir cuenta como que falta
const fromEnv = (value: string | undefined) => value?.trim() || null;

export const legalOwner: LegalOwner = {
  name: fromEnv(import.meta.env.VITE_LEGAL_OWNER_NAME),
  taxId: fromEnv(import.meta.env.VITE_LEGAL_OWNER_TAX_ID),
  address: fromEnv(import.meta.env.VITE_LEGAL_OWNER_ADDRESS),
  email: "joseptomas@ezfood.fit",
};

export const isLegalOwnerComplete =
  legalOwner.name !== null &&
  legalOwner.taxId !== null &&
  legalOwner.address !== null;
