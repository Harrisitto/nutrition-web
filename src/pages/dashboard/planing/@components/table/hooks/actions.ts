import { useCallback, useMemo } from "react";
import FromDate from "@src/helpers/dates";
import { useGeneratePlaningDay } from "@src/services/tanstack/user/generate";
import { useMutatePlaning } from "@src/services/tanstack/user/planing";
import type { TableActions } from "../context/actions";
import { useCopyMeal } from "../@components/cells/meal/@hooks/copyMeal";
import { useMealDiet } from "../@components/cells/meal/@hooks/mealDiet";
import { useMealRecipe } from "../@components/cells/meal/@hooks/mealRecipe";
import { useSaveMeal } from "../@components/cells/meal/@hooks/saveMeal";
import { useApplyPreset } from "../@components/cells/preset/@hooks/preset";
import { useSaveTraining } from "../@components/cells/training/@hooks/training";
import { useClone } from "../../cloneDialog/context/cloneContext";

/** Valor de `TableActionsContext`: lo que cambia el estado de la tabla más las mutaciones */
export const useTableActionsValue = ({
  open,
  close,
  move,
}: Pick<TableActions, "open" | "close" | "move">) => {
  const { copyMeal } = useCopyMeal();
  const { saveMeal, deleteMeal } = useSaveMeal();
  const { addMealToDiet, createMealDiet } = useMealDiet(open);
  const { saveMealAsRecipe } = useMealRecipe(saveMeal);
  // Con el ajuste automatico activo tambien reajustan las comidas del dia
  const { saveTrainingKcal, saveTrainingHc } = useSaveTraining();
  // `mutate` y no `mutateAsync`: nadie espera el resultado y el error ya lo avisa la mutación
  const { mutate: savePlaning } = useMutatePlaning();
  const { applyPreset, openPresetForm, clearDay } = useApplyPreset();
  // `mutateAsync` es estable; el objeto de la mutación cambia con su estado
  const { mutateAsync: generateDay } = useGeneratePlaningDay();

  const { requestClone } = useClone();
  const cloneDay = useCallback<TableActions["cloneDay"]>(
    ({ from, to }) => {
      const targets = to.filter((date) => date !== from);
      if (!targets.length) return;
      requestClone({
        isWeek: false,
        from: new FromDate(from),
        to: targets.map((date) => new FromDate(date)),
      });
    },
    [requestClone],
  );

  return useMemo<TableActions>(
    () => ({
      open,
      close,
      move,
      cloneDay,
      copyMeal,
      saveMeal,
      deleteMeal,
      addMealToDiet,
      createMealDiet,
      saveMealAsRecipe,
      savePlaning,
      saveTrainingKcal,
      saveTrainingHc,
      applyPreset,
      openPresetForm,
      clearDay,
      generateDay,
    }),
    [
      open,
      close,
      move,
      cloneDay,
      copyMeal,
      saveMeal,
      deleteMeal,
      addMealToDiet,
      createMealDiet,
      saveMealAsRecipe,
      savePlaning,
      saveTrainingKcal,
      saveTrainingHc,
      applyPreset,
      openPresetForm,
      clearDay,
      generateDay,
    ],
  );
};
