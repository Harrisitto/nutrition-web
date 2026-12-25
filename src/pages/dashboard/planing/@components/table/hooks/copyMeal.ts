import { useCallback } from "react";
import { useCopyPlaningMeal } from "@src/services/tanstack/user/meals";
import { useNotification } from "@src/store/slices/notification/hook";

/** Corto: la comida ya se ve en su celda */
const SUCCESS_DURATION = 2500;

export type MealSlot = { date: string; mealId: number };

/**
 * Copia una comida a una o varias celdas con `useCopyPlaningMeal` (RPC user_planning_meals_copy, en
 * paralelo): la fila de `user_planning_meals` y sus ingredientes, cada copia en su transacción. Lo que
 * hubiera en el destino se sustituye. Sin `keepRecipe`, la receta solo se mantiene si lleva candado. Un solo aviso
 * para todas
 */
export const useCopyMeal = () => {
  // `mutateAsync` es estable; el objeto de la mutación cambia con su estado
  const { mutateAsync: copyPlaningMeal, isPending } = useCopyPlaningMeal();
  const { add: addNotification, addMutationError } = useNotification();

  const copyMeal = useCallback(
    async ({ from, to, keepRecipe }: { from: MealSlot; to: MealSlot[]; keepRecipe: boolean }) => {
      const targets = to.filter(
        (slot) => slot.date !== from.date || slot.mealId !== from.mealId,
      );
      if (!targets.length) return;
      try {
        await copyPlaningMeal({ copies: targets.map((slot) => ({ from, to: slot })), keepRecipe });
      } catch (error) {
        console.error("Error copying meal:", error);
        // El primero de las copias que fallaron: p. ej. 23514 type_retired (comida del tipo 23)
        addMutationError(error instanceof AggregateError ? error.errors[0] : error);
        return;
      }
      addNotification({
        type: "success",
        message: keepRecipe
          ? "data:dashboardTable.actions.copyMealWithRecipeSuccess"
          : "data:dashboardTable.actions.copyMealSuccess",
        duration: SUCCESS_DURATION,
      });
    },
    [copyPlaningMeal, addNotification, addMutationError],
  );

  return { copyMeal, isPending };
};
