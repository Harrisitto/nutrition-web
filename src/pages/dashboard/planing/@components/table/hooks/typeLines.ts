import { useMemo } from "react";
import { useFetchRecipesIngredientsForType } from "@src/services/tanstack/data/recipes";

/**
 * Cantidades de una receta en un tipo: las que copia la base de datos al ponerla. undefined hasta tenerlas, o sin
 * receta. Una propia que no llega al tipo no está en el catálogo: entonces se buscan sus cantidades de partida
 */
export const useTypeLines = ({
  typeId,
  recipeId,
}: {
  typeId: number | undefined;
  recipeId: number | null;
}) => {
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
  return isCustom && recipeId !== null ? custom.get(recipeId) : catalogLines;
};
