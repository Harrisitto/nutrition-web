import type { EditorRecipeStatus } from "@src/services/tanstack/data/editorRecipes";

// Campos de texto y desplegables de la página de editores
export const fieldStyle =
  "rounded-lg border border-nutrition-green/20 bg-white px-3 py-2 text-sm text-dark-green outline-none transition-all placeholder:text-text-muted/80 focus:border-nutrition-green/50 focus:ring-2 focus:ring-light-green/40";

// Campo pequeño dentro de una línea de la receta
export const smallFieldStyle =
  "rounded-md border border-nutrition-green/30 bg-white px-2 py-1 text-xs text-dark-green outline-none focus:border-dark-green disabled:opacity-40";

const badge = "inline-block rounded-full px-2 py-0.5 text-xs font-semibold";

export const statusBadgeStyle: Record<EditorRecipeStatus | "retired", string> = {
  published: `${badge} bg-nutrition-green/15 text-dark-green`,
  draft: `${badge} bg-gray-blue-100 text-gray-blue-700`,
  request: `${badge} bg-amber-100 text-amber-800`,
  // Solo los tipos de comida: retirado
  retired: `${badge} bg-red-50 text-red-700`,
};

// Barra fija de guardar y publicar: opaca, para que no se vea el formulario que pasa por debajo
export const actionBarStyle =
  "sticky bottom-2 z-20 rounded-2xl border border-nutrition-green/20 bg-white shadow-lg";

export const sectionTitleStyle = "mb-3 text-lg font-semibold text-text-title";

// Botón secundario (despublicar, volver)
export const secondaryButtonStyle =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-nutrition-green/40 px-4 py-2 text-sm font-semibold text-dark-green transition hover:bg-white-green/60 disabled:opacity-50";
