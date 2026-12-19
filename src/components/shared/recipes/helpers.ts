import { Macros } from "@src/helpers/macros";
import {
  ingredientUnit,
  mealIngredientMacros,
  referenceAmount,
  type CustomIngredient,
} from "@src/services/tanstack/data/ingredients";
import type { CustomRecipe } from "@src/services/tanstack/user/customRecipes";

// La cantidad se guarda como texto mientras se escribe ("" o "1." son válidos al teclear)
// unitId: unidad del alimento (catalog_ingredient_units) en la que va la cantidad
export type DraftRecipeIngredient = { ingredientId: number; amount: string; unitId: number };

/** Texto para buscar sin distinguir mayúsculas ni acentos */
export const normalizeSearch = (str: string) =>
  str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Cantidad válida (> 0) o null si el texto no lo es */
export const parseAmount = (amount: string) => {
  const value = Number(amount);
  return amount !== "" && Number.isFinite(value) && value > 0 ? value : null;
};

/**
 * `grams` de un alimento en la unidad `unitId`. g y ml, con un decimal (hay unidades de 0,2 g); las demás, en la
 * fracción más pequeña que se puede planificar (min_scale) o cuartos, sin bajar de una
 */
export const gramsToUnit = (ingredient: Pick<CustomIngredient, "units">, grams: number, unitId: number) => {
  const unit = ingredientUnit(ingredient, unitId);
  const step = referenceAmount(unit) > 1 ? 0.1 : (unit?.min_scale ?? 0.25);
  const amount = grams / (unit?.grams ?? 1);
  return Number(Math.max(step, Math.round(amount / step) * step).toFixed(2));
};

/** Macros totales de una receta propia: suma de sus alimentos según su cantidad */
export const recipeMacros = (recipe: CustomRecipe) =>
  Macros.sum(
    recipe.ingredients.flatMap((row) =>
      row.ingredient ? [mealIngredientMacros(row.ingredient, row.amount, row.unit_id)] : [],
    ),
  );

/**
 * Macros totales de un borrador de alimentos. Las filas con cantidad inválida o con un alimento que
 * aún no está en el catálogo cargado no suman
 */
export const draftMacros = (
  draft: DraftRecipeIngredient[],
  catalogById: Map<number, CustomIngredient>,
) =>
  Macros.sum(
    draft.flatMap((row) => {
      const ingredient = catalogById.get(row.ingredientId);
      const amount = parseAmount(row.amount);
      return ingredient && amount !== null
        ? [mealIngredientMacros(ingredient, amount, row.unitId)]
        : [];
    }),
  );
