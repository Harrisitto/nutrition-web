import { useCallback } from "react";
import type FromDate from "@src/helpers/dates";
import { useSaveMealIngredients, type DraftMealIngredient } from "@src/services/tanstack/data/ingredients";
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
  const { mutateAsync: saveIngredients } = useSaveMealIngredients();
  const { mutateAsync: deleteMeals } = useDeletePlaningMeal();

  /**
   * Orden obligado: la comida primero (los ingredientes cuelgan de ella por FK; si cambia la receta, la base
   * de datos copia sus líneas nuevas y deja los adicionales) y después los ingredientes, si se han tocado:
   * los adicionales se reemplazan y las líneas de la receta cambiadas a mano se actualizan.
   * false si algo falla, para que el editor siga abierto y se pueda reintentar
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
      meal?: Omit<PlaningMealInput, "date" | "meal_id">;
      changes?: MealIngredientChanges;
    }) => {
      try {
        if (meal) await saveMeals([{ date: date.save(), meal_id: mealId, ...meal }]);
        if (changes) await saveIngredients({ date, mealId, ...changes });
      } catch {
        // El aviso ya lo da cada mutación
        return false;
      }
      return true;
    },
    [saveMeals, saveIngredients],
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
