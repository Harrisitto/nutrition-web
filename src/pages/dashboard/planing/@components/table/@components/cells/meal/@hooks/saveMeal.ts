import { useCallback } from "react";
import type FromDate from "@src/helpers/dates";
import { toMealIngredients, type DraftMealIngredient } from "@src/services/tanstack/data/ingredients";
import {
  useDeletePlaningMeal,
  useMutatePlaningMeals,
  type PlaningMealInput,
} from "@src/services/tanstack/user/meals";

/** Ingredientes de la comida cambiados a mano */
export type MealIngredientChanges = {
  ingredients: DraftMealIngredient[];
  /** Los que tendría sin tocarlos: de las líneas de la receta solo se guardan las que cambian */
  saved: DraftMealIngredient[];
};

// Guardar y quitar la comida de un día
export const useSaveMeal = () => {
  // `mutateAsync` es estable entre renders; el objeto de la mutación no (cambia con su estado)
  const { mutateAsync: saveMeals } = useMutatePlaningMeals();
  const { mutateAsync: deleteMeals } = useDeletePlaningMeal();

  /**
   * La comida y, si se han tocado, sus alimentos en una sola llamada: la base de datos guarda primero la comida (si
   * cambia la receta, copia sus líneas nuevas y deja los adicionales) y después los alimentos. Si algo falla no se
   * guarda nada: false, para que el editor siga abierto y se pueda reintentar
   */
  const saveMeal = useCallback(
    async ({
      date,
      mealId,
      meal,
      changes,
    }: {
      date: FromDate;
      mealId: number;
      /** Sin ella la comida no cambia */
      meal?: Omit<PlaningMealInput, "date" | "meal_id" | "ingredients">;
      changes?: MealIngredientChanges;
    }) => {
      if (!meal && !changes) return true;
      const ingredients = changes && toMealIngredients(changes.ingredients, changes.saved);
      try {
        await saveMeals([{ date: date.save(), meal_id: mealId, ...meal, ...(ingredients && { ingredients }) }]);
      } catch {
        // El aviso ya lo da la mutación
        return false;
      }
      return true;
    },
    [saveMeals],
  );

  const deleteMeal = useCallback(
    async ({ date, mealId }: { date: FromDate; mealId: number }) => {
      // El aviso ya lo da useDeletePlaningMeal
      await deleteMeals({ date, mealId }).catch(() => {});
    },
    [deleteMeals],
  );

  return { saveMeal, deleteMeal };
};
