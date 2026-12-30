import { useCallback, useRef } from "react";
import {
  isPendingRequest,
  useApproveDietRecipe,
  useFetchDiets,
  useInsertDietRecipe,
} from "@src/services/tanstack/data/diets";
import { useCreateClientDiet, useFetchClientDietRows } from "@src/services/tanstack/user/diet";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";
import { useNotification } from "@src/store/slices/notification/hook";
import type { TableActions } from "../../../../context/actions";
import { MEAL_VIEWS, type MealCell } from "../data";

/** La receta de una comida, para la dieta. Una dieta solo guarda recetas: con adicionales, antes hay que guardarla como receta */
const dietRecipe = ({ meal }: MealCell) =>
  meal?.recipeId && !meal.extras.length ? { id: meal.recipeId, name: meal.recipeName, imageUrl: null } : null;

/** Poner la receta de una comida en la dieta del cliente */
export const useMealDiet = (open: TableActions["open"]) => {
  const { data: client } = useFetchSingleUser();
  const { data: diets } = useFetchDiets();
  const { data: rows } = useFetchClientDietRows();
  // `mutateAsync` es estable; el objeto de la mutación cambia con su estado
  const { mutateAsync: createDiet } = useCreateClientDiet();
  const { mutateAsync: insertRecipe } = useInsertDietRecipe();
  const { mutateAsync: approveRecipe } = useApproveDietRecipe();
  const { add: addNotification } = useNotification();
  // Pulsar la tecla dos veces seguidas la añadiría dos veces
  const isBusyRef = useRef(false);

  const addMealToDiet = useCallback(
    async (cell: MealCell) => {
      // Sin los datos del cliente no se sabe si tiene dieta
      const recipe = dietRecipe(cell);
      if (!client || !recipe || isBusyRef.current) return;
      const dietId = client.diet_id;
      if (!dietId) {
        open(cell, MEAL_VIEWS.diet);
        return;
      }

      isBusyRef.current = true;
      try {
        const { mealId } = cell;
        const params = { recipe: recipe.name, diet: diets?.find((diet) => diet.id === dietId)?.name ?? "" };
        const row = rows?.find((el) => el.mealId === mealId && el.recipeId === recipe.id);
        if (row && !isPendingRequest(row)) {
          addNotification({ type: "info", message: "data:dashboardTable.mealDiet.alreadyAdded", params });
          return;
        }
        const target = { dietId, clientId: client.id, mealId };
        // La había pedido el cliente: añadirla es aprobarla
        if (row) await approveRecipe({ ...target, recipeId: recipe.id, revisedAt: new Date().toISOString() });
        else await insertRecipe({ ...target, recipe });
        addNotification({ type: "success", message: "data:dashboardTable.mealDiet.added", params });
      } catch {
        // El aviso ya lo da cada mutación
      } finally {
        isBusyRef.current = false;
      }
    },
    [client, diets, rows, open, insertRecipe, approveRecipe, addNotification],
  );

  /**
   * Crea una dieta con la receta de la comida y se la pone al cliente. Las dietas son siempre del nutricionista:
   * `isForAll` pone la receta en la plantilla, que se copia a quien se le asigne; si no, solo en la copia del cliente.
   * false si no se ha creado
   */
  const createMealDiet = useCallback(
    async ({ cell, name, isForAll }: { cell: MealCell; name: string; isForAll: boolean }) => {
      const recipe = dietRecipe(cell);
      if (!client || !recipe || isBusyRef.current) return false;
      isBusyRef.current = true;
      try {
        await createDiet({ clientId: client.id, name, mealId: cell.mealId, recipeId: recipe.id, isForAll });
        addNotification({
          type: "success",
          message: "data:dashboardTable.mealDiet.created",
          params: { recipe: recipe.name, diet: name },
        });
        return true;
      } catch {
        // El aviso ya lo da la mutación
        return false;
      } finally {
        isBusyRef.current = false;
      }
    },
    [client, createDiet, addNotification],
  );

  return { addMealToDiet, createMealDiet };
};
