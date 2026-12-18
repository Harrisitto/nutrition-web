import { useCallback } from "react";
import FromDate from "@src/helpers/dates";
import {
  useCloneDayMeals,
  useCopyPlaningMeal,
  type MealRecipeToSet,
} from "@src/services/tanstack/user/meals";
import { useNotification } from "@src/store/slices/notification/hook";

export type MealSlot = { date: string; mealId: number };

/**
 * Copia una comida a una o varias celdas con `useCopyPlaningMeal` (RPC user_planning_meals_copy, en
 * paralelo): la fila de `user_planning_meals` y sus ingredientes, cada copia en su transacción. Lo que
 * hubiera en el destino se sustituye. Un solo aviso para todas
 */
export const useCopyMeal = () => {
  // `mutateAsync` es estable; el objeto de la mutación cambia con su estado
  const { mutateAsync: copyPlaningMeal, isPending } = useCopyPlaningMeal();
  const { add: addNotification, addMutationError } = useNotification();

  const copyMeal = useCallback(
    async ({ from, to }: { from: MealSlot; to: MealSlot[] }) => {
      const targets = to.filter(
        (slot) => slot.date !== from.date || slot.mealId !== from.mealId,
      );
      if (!targets.length) return;
      try {
        await copyPlaningMeal(targets.map((slot) => ({ from, to: slot })));
      } catch (error) {
        console.error("Error copying meal:", error);
        // El primero de las copias que fallaron: p. ej. 23514 type_retired (comida del tipo 23)
        addMutationError(error instanceof AggregateError ? error.errors[0] : error);
        return;
      }
      addNotification({
        type: "success",
        message: "data:dashboardTable.actions.copyMealSuccess",
      });
    },
    [copyPlaningMeal, addNotification, addMutationError],
  );

  return { copyMeal, isPending };
};

/**
 * Clona las comidas (e ingredientes) de un día en uno o varios días con `useCloneDayMeals` (RPC
 * user_planning_days_clone, en paralelo): cada destino queda igual que el origen, salvo las recetas sin fijar
 * que no estén en `keep`, que se vuelven a elegir. Un solo aviso para todos
 */
export const useCloneDay = () => {
  const { mutateAsync: cloneDayMeals, isPending } = useCloneDayMeals();
  const { add: addNotification, addMutationError } = useNotification();

  const cloneDay = useCallback(
    async ({ from, to, keep }: { from: string; to: string[]; keep: MealRecipeToSet[] }) => {
      try {
        await cloneDayMeals(
          to.map((date) => ({
            from: new FromDate(from),
            to: new FromDate(date),
            keep: keep.map(({ meal_id, recipe_id }) => ({ meal_id, recipe_id })),
          })),
        );
      } catch (error) {
        console.error("Error cloning day:", error);
        addMutationError();
        return;
      }
      addNotification({
        type: "success",
        message: "data:dashboardTable.actions.cloneDaySuccess",
      });
    },
    [cloneDayMeals, addNotification, addMutationError],
  );

  return { cloneDay, isPending };
};
