import { useCallback } from "react";
import type FromDate from "@src/helpers/dates";
import { Macros } from "@src/helpers/macros";
import { useMutatePlaningMeals } from "@src/services/tanstack/user/meals";
import { useDeletePlaning, useMutatePlaning } from "@src/services/tanstack/user/planing";
import { useInsertPreset, type Preset, type PresetInput } from "@src/services/tanstack/user/preset";
import { useNotification } from "@src/store/slices/notification/hook";

// Poner un día predefinido, crearlo a partir de un día o limpiar el día. Al ponerlo, allSettled porque cada mutación ya avisa
// de su error; se espera a las dos
export const useApplyPreset = () => {
  // `mutateAsync` es estable entre renders; el objeto de la mutación no (cambia con su estado)
  const { mutateAsync: saveMeals } = useMutatePlaningMeals();
  const { mutateAsync: savePlaning } = useMutatePlaning();
  const { mutateAsync: deletePlaning } = useDeletePlaning();

  const { mutateAsync: insertClientPreset } = useInsertPreset();
  const { mutateAsync: insertGlobalPreset } = useInsertPreset({ global: true });
  const { add: addNotification } = useNotification();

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

  const createPreset = useCallback(
    async ({ isForAll, preset }: { isForAll: boolean; preset: PresetInput }) => {
      try {
        await (isForAll ? insertGlobalPreset : insertClientPreset)(preset);
      } catch {
        // El aviso ya lo da useInsertPreset
        return false;
      }
      addNotification({
        type: "success",
        message: "data:dashboardTable.presetDay.created",
        params: { name: preset.name },
      });
      return true;
    },
    [insertClientPreset, insertGlobalPreset, addNotification],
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

  return { applyPreset, createPreset, clearDay };
};
