import { useCallback } from "react";
import type FromDate from "@src/helpers/dates";
import { Macros } from "@src/helpers/macros";
import { useDeletePlaningMeal, useMutatePlaningMeals } from "@src/services/tanstack/user/meals";
import { useDeletePlaning, useMutatePlaning } from "@src/services/tanstack/user/planing";
import type { Preset } from "@src/services/tanstack/user/preset";

// Poner un día predefinido o limpiar el día. allSettled porque cada mutación ya avisa de su
// error; se espera a las dos
export const useApplyPreset = () => {
  // `mutateAsync` es estable entre renders; el objeto de la mutación no (cambia con su estado)
  const { mutateAsync: saveMeals } = useMutatePlaningMeals();
  const { mutateAsync: savePlaning } = useMutatePlaning();
  const { mutateAsync: deleteMeals } = useDeletePlaningMeal();
  const { mutateAsync: deletePlaning } = useDeletePlaning();

  const applyPreset = useCallback(
    async ({ date, preset }: { date: FromDate; preset: Preset }) => {
      await Promise.allSettled([
        saveMeals(
          preset.meals.map((meal) => ({
            date: date.save(),
            meal_id: meal.meal.id,
            target: Macros.ofType(meal.type),
          })),
        ),
        savePlaning({
          date,
          comment: preset.comment ?? "",
          training_hc: preset.training_hc,
        }),
      ]);
    },
    [saveMeals, savePlaning],
  );

  const clearDay = useCallback(
    async (date: FromDate) => {
      await Promise.allSettled([deleteMeals({ date }), deletePlaning(date)]);
    },
    [deleteMeals, deletePlaning],
  );

  return { applyPreset, clearDay };
};
