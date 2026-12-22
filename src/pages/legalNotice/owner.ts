/**
 * Datos del titular del sitio que exige el art. 10 de la LSSI.
 *
 * EL TITULAR DEBE RELLENARLOS: `name`, `taxId` y `address` están a `null` a propósito, porque no se
 * inventan datos legales. Mientras falte alguno (`isLegalOwnerComplete` es false) no se publica nada a
 * medias: el enlace del pie de la página de inicio no se muestra y la ruta `/legal-notice` enseña la
 * página 404.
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

export const legalOwner: LegalOwner = {
  name: null,
  taxId: null,
  address: null,
  email: "joseptomasjuan@gmail.com",
};

export const isLegalOwnerComplete =
  legalOwner.name !== null &&
  legalOwner.taxId !== null &&
  legalOwner.address !== null;
