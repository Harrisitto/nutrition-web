import { useCallback, useRef } from "react";
import { cleanAmount, Food } from "@src/helpers/food";
import type { MealIngredient } from "@src/services/tanstack/data/ingredients";
import { useCreateRecipeFromMeal } from "@src/services/tanstack/user/customRecipes";
import { useNotification } from "@src/store/slices/notification/hook";
import { useAppSelector } from "@src/store/store";
import type { TableActions } from "../../../../context/actions";
import type { MealCell } from "../data";

/** Lo que lleva la comida, sin lo que está a 0. Un adicional que ya está en la receta suma a su línea, en su unidad */
const mergeFoods = (rows: MealIngredient[]) => {
  const foods = new Map<number, MealIngredient>();
  // Primero las líneas de la receta
  const sorted = [...rows].sort((a, b) => Number(a.recipe_id === null) - Number(b.recipe_id === null));
  for (const row of sorted) {
    if (row.amount <= 0) continue;
    const line = foods.get(row.ingredient_id);
    const food = new Food({ units: row.ingredient?.units ?? [] });
    const unitGrams = line && food.grams(1, line.unit_id);
    foods.set(
      row.ingredient_id,
      line && unitGrams
        ? {
            ...line,
            amount: line.amount + food.grams(row.amount, row.unit_id) / unitGrams,
            // En una línea solo cabe un producto: el de la receta o, si no lleva, el del adicional
            product: line.product ?? row.product,
          }
        : row,
    );
  }
  return [...foods.values()].map((row) => ({ ...row, amount: cleanAmount(row.amount) }));
};

/** La receta ya creada y lo que llevaba la comida: si falla ponerla, al reintentar no se crea otra */
export interface MealRecipeProgress {
  recipeId: number;
  foods: MealIngredient[];
}

/** Guardar una comida con adicionales como receta propia */
export const useMealRecipe = (saveMeal: TableActions["saveMeal"]) => {
  const { mutateAsync: createRecipe } = useCreateRecipeFromMeal();
  const { add: addNotification } = useNotification();
  const dietKey = useAppSelector((state) => state.config.keyboardCommands.tableNavigation.addToDiet);
  // Cerrar la ventana mientras guarda y volver a guardar crearía otra receta
  const isBusyRef = useRef(false);

  /**
   * Crea la receta con los alimentos de la comida y la pone en ella, sin adicionales. La base de datos escala la receta
   * nueva a la pauta: después se reponen las cantidades (y los productos) que había, y la pauta pasa a ser lo que suman.
   * Devuelve lo que falta por reintentar (con `progress`), o null si ha ido todo bien
   */
  const saveMealAsRecipe = useCallback(
    async ({
      cell,
      name,
      isForAll,
      progress,
    }: {
      cell: MealCell;
      name: string;
      /** Del nutricionista: la ven todos sus clientes. Si no, del cliente */
      isForAll: boolean;
      progress: MealRecipeProgress | null;
    }): Promise<{ pending: MealRecipeProgress | null } | null> => {
      const { meal } = cell;
      if (!meal?.ingredients || isBusyRef.current) return { pending: progress };
      isBusyRef.current = true;
      try {
        let done = progress;
        if (!done) {
          const foods = mergeFoods(meal.ingredients);
          try {
            const recipeId = await createRecipe({
              name,
              toNutri: isForAll,
              baseId: cell.hasRecipe ? meal.recipeId : null,
              lines: foods.map((food) => ({
                ingredientId: food.ingredient_id,
                originalIngredientId: food.original_ingredient_id,
                amount: food.amount,
                unitId: food.unit_id,
                cookingMethodId: food.cooking_method_id,
              })),
            });
            done = { recipeId, foods };
          } catch {
            // El aviso ya lo da la mutación
            return { pending: null };
          }
        }
        const { recipeId, foods } = done;
        const isSaved = await saveMeal({
          date: cell.day,
          mealId: cell.mealId,
          // Al cambiar de receta la base de datos quita el candado si no se manda
          meal: { recipe_id: recipeId, is_fixed_recipe: meal.isFixed },
          // `saved` vacío: se reponen todas las líneas, porque no se sabe cuáles ha movido la base de datos
          changes: {
            ingredients: foods.map((food) => ({
              recipeId,
              ingredientId: food.ingredient_id,
              amount: food.amount,
              unitId: food.unit_id,
              product: food.product,
            })),
            saved: [],
          },
        });
        if (!isSaved) return { pending: done };
        addNotification({
          type: "success",
          message: "data:dashboardTable.mealRecipe.saved",
          params: { recipe: name, key: dietKey.toUpperCase() },
        });
        return null;
      } finally {
        isBusyRef.current = false;
      }
    },
    [createRecipe, saveMeal, addNotification, dietKey],
  );

  return { saveMealAsRecipe };
};
