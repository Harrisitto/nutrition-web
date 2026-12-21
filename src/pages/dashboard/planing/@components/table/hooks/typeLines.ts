import { useMemo } from "react";
import type FromDate from "@src/helpers/dates";
import { useFetchRecipesIngredientsForType } from "@src/services/tanstack/data/recipes";
import { useFetchMealRecipeLines, type MealRecipeLine } from "@src/services/tanstack/user/meals";

/**
 * Cantidades de una receta en un tipo: las que copia la base de datos al ponerla en esta comida, en la unidad con la
 * que el cliente tomó cada alimento por última vez (useFetchMealRecipeLines). Mientras llegan, las del tipo en la
 * unidad de la receta. undefined hasta tener unas u otras, o sin receta. Una propia que no llega al tipo no está en
 * el catálogo: entonces se buscan sus cantidades de partida
 */
export const useTypeLines = ({
  date,
  mealId,
  typeId,
  recipeId,
}: {
  date: FromDate;
  mealId: number;
  typeId: number | undefined;
  recipeId: number | null;
}): MealRecipeLine[] | undefined => {
  const mealLines = useFetchMealRecipeLines({ date, mealId, typeId, recipeId });
  const recipeIdPages = useMemo(() => (recipeId === null ? [] : [[recipeId]]), [recipeId]);
  const query = { typeId: typeId ?? 0, recipeIdPages };
  const catalog = useFetchRecipesIngredientsForType({
    ...query,
    source: "catalog",
    enabled: typeId !== undefined,
  });
  const catalogLines = recipeId === null ? undefined : catalog.get(recipeId);
  const isCustom = catalogLines?.length === 0;
  const custom = useFetchRecipesIngredientsForType({
    ...query,
    source: "custom",
    enabled: isCustom,
  });
  return mealLines ?? (isCustom && recipeId !== null ? custom.get(recipeId) : catalogLines);
};
