import { parseAmount, recipeMacros } from "@src/helpers/food";
import type { CustomIngredient } from "@src/services/tanstack/data/ingredients";

// La cantidad se guarda como texto mientras se escribe ("" o "1." son válidos al teclear)
// unitId: unidad del alimento (catalog_ingredient_units) en la que va la cantidad
export type DraftRecipeIngredient = { ingredientId: number; amount: string; unitId: number };

/** Texto para buscar sin distinguir mayúsculas ni acentos */
export const normalizeSearch = (str: string) =>
  str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/**
 * Macros totales de un borrador de alimentos. Las filas con cantidad inválida o con un alimento que
 * aún no está en el catálogo cargado no suman
 */
export const draftMacros = (
  draft: DraftRecipeIngredient[],
  catalogById: Map<number, CustomIngredient>,
) =>
  recipeMacros(
    draft.flatMap((row) => {
      const amount = parseAmount(row.amount);
      return amount === null
        ? []
        : [{ amount, unit_id: row.unitId, ingredient: catalogById.get(row.ingredientId) }];
    }),
  );
