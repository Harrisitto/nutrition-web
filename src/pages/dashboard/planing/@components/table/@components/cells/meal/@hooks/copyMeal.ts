import { useCallback } from "react";
import {
  useCopyPlaningMeal,
  useUndoCopyMeal,
  type CopiedMeals,
} from "@src/services/tanstack/user/meals";
import { useNotification } from "@src/store/slices/notification/hook";

/** Corto: la comida ya se ve en su celda */
const SUCCESS_DURATION = 2500;
/** El tiempo que hay para deshacer */
const UNDO_DURATION = 5000;

export type MealSlot = { date: string; mealId: number };

/**
 * Copia una comida a una o varias celdas con `useCopyPlaningMeal` (RPC user_planning_meals_copy_many):
 * la fila de `user_planning_meals` y sus ingredientes, todas en una transacción. Lo que hubiera en el
 * destino se sustituye. Un solo aviso para todas, con un botón que las deshace
 */
export const useCopyMeal = () => {
  // `mutateAsync` es estable; el objeto de la mutación cambia con su estado
  const { mutateAsync: copyPlaningMeal, isPending } = useCopyPlaningMeal();
  const { mutateAsync: undoCopyMeal } = useUndoCopyMeal();
  const { add: addNotification, addMutationError } = useNotification();

  const undo = useCallback(
    async (copied: CopiedMeals) => {
      let changed: number;
      try {
        changed = await undoCopyMeal(copied);
      } catch (error) {
        console.error("Error undoing the copy of a meal:", error);
        addMutationError(error);
        return;
      }
      // Las que han cambiado después de pegarlas se quedan como están
      if (changed > 0) {
        addNotification(
          changed >= copied.count
            ? { type: "error", message: "system:messages.checkErrors.copy_outdated" }
            : { type: "info", message: "data:dashboardTable.actions.undoPastePartial", params: { count: changed } },
        );
        return;
      }
      addNotification({
        type: "success",
        message: "data:dashboardTable.actions.undoPasteSuccess",
        duration: SUCCESS_DURATION,
      });
    },
    [undoCopyMeal, addNotification, addMutationError],
  );

  const copyMeal = useCallback(
    async ({ from, to, keepRecipe }: { from: MealSlot; to: MealSlot[]; keepRecipe: boolean }) => {
      const targets = to.filter(
        (slot) => slot.date !== from.date || slot.mealId !== from.mealId,
      );
      if (!targets.length) return;
      let copied: CopiedMeals;
      try {
        copied = await copyPlaningMeal({ from, to: targets, keepRecipe });
      } catch (error) {
        console.error("Error copying meal:", error);
        addMutationError(error);
        return;
      }
      addNotification({
        type: "success",
        message: keepRecipe
          ? "data:dashboardTable.actions.copyMealWithRecipeSuccess"
          : "data:dashboardTable.actions.copyMealSuccess",
        duration: UNDO_DURATION,
        action: {
          label: "data:dashboardTable.actions.undoPaste",
          onClick: () => undo(copied),
        },
      });
    },
    [copyPlaningMeal, undo, addNotification, addMutationError],
  );

  return { copyMeal, isPending };
};
