import { useMemo } from "react";
import type FromDate from "@src/helpers/dates";
import type { TargetMacros } from "@src/services/supabase/database";
import { useFetchRecipesIngredientsForType } from "@src/services/tanstack/data/recipes";
import { useFetchMealRecipeLines, type MealRecipeLine } from "@src/services/tanstack/user/meals";

/**
 * Cantidades de una receta en el objetivo de la comida: las que copia la base de datos al ponerla, en la unidad con la
 * que el cliente tomó cada alimento por última vez (useFetchMealRecipeLines). Mientras llegan, o si no se pueden pedir
 * (rpcTypeId null, ver useMealGoal), las escaladas a las macros pautadas (o al tipo) en la unidad de la receta.
 * undefined hasta tener unas u otras, o sin receta. Una propia que no llega al objetivo no está en el catálogo:
 * entonces se buscan sus cantidades de partida
 */
export const useTypeLines = ({
  date,
  mealId,
  typeId,
  macros,
  rpcTypeId,
  recipeId,
}: {
  date: FromDate;
  mealId: number;
  typeId: number | null;
  macros: TargetMacros | null;
  rpcTypeId: number | null;
  recipeId: number | null;
}): MealRecipeLine[] | undefined => {
  const mealLines = useFetchMealRecipeLines({ date, mealId, typeId: rpcTypeId, recipeId });
  const recipeIdPages = useMemo(() => (recipeId === null ? [] : [[recipeId]]), [recipeId]);
  const query = { typeId, macros, recipeIdPages };
  const catalog = useFetchRecipesIngredientsForType({
    ...query,
    source: "catalog",
    enabled: typeId !== null || macros !== null,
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
