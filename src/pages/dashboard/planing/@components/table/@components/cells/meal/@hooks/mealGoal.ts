import { useMemo } from "react";
import { Macros } from "@src/helpers/macros";
import type PlannedMeal from "@src/helpers/plannedMeal";
import { useFetchRecipeType } from "@src/services/tanstack/data/recipeTypes";

/**
 * El tipo con el que se trabaja una comida guardada: el de su pauta y, sin pauta, «Receta propia». null si su pauta
 * no es de ningún tipo
 */
export const savedMealTypeId = (meal: PlannedMeal, customRecipeTypeId: number | null) =>
  meal.typeId ?? (meal.prescribed ? null : customRecipeTypeId);

/**
 * Objetivo de una comida: las macros pautadas (`macros`) o, sin ellas, las del tipo que se planifica.
 * `target` es undefined mientras no se sabe; en «Receta propia» no tiene macros
 */
export const useMealGoal = ({ typeId, macros }: { typeId: number | null; macros: Macros | null }) => {
  const { data: type } = useFetchRecipeType(typeId);

  const target = useMemo<Macros | undefined>(() => {
    if (macros) return macros;
    return type
      ? Macros.from({ prot: type.prot ?? 0, fat: type.fat ?? 0, hc: type.hc ?? 0, kcal: type.kcal })
      : undefined;
  }, [type, macros]);

  return { type, target };
};
