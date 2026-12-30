import { useCallback } from "react";
import type FromDate from "@src/helpers/dates";
import { Macros } from "@src/helpers/macros";
import { useMutatePlaningMeals } from "@src/services/tanstack/user/meals";
import { useDeletePlaning, useMutatePlaning } from "@src/services/tanstack/user/planing";
import type { Preset } from "@src/services/tanstack/user/preset";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";
import type { PlannedDay } from "@src/pages/dashboard/preset/components/form/hook";

// Poner un día predefinido, llevar un día al formulario que crea uno o limpiar el día. Al ponerlo, allSettled porque cada mutación ya avisa
// de su error; se espera a las dos
export const useApplyPreset = () => {
  // `mutateAsync` es estable entre renders; el objeto de la mutación no (cambia con su estado)
  const { mutateAsync: saveMeals } = useMutatePlaningMeals();
  const { mutateAsync: savePlaning } = useMutatePlaning();
  const { mutateAsync: deletePlaning } = useDeletePlaning();

  const { navigateTo } = useAppNavigation();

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

  const openPresetForm = useCallback(
    (plannedDay: PlannedDay) => navigateTo(APP_ROUTES.FORM_PRESET, { state: { plannedDay } }),
    [navigateTo],
  );

  const clearDay = useCallback(
    async (date: FromDate) => {
      try {
        await deletePlaning(date);
      } catch {
        // El aviso ya lo da useDeletePlaning
        return false;
      }
      return true;
    },
    [deletePlaning],
  );

  return { applyPreset, openPresetForm, clearDay };
};
