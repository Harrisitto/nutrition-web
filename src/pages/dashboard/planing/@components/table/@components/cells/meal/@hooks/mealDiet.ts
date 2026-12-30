import { useCallback, useRef } from "react";
import {
  isPendingRequest,
  useApproveDietRecipe,
  useFetchDiets,
  useInsertDiet,
  useInsertDietRecipe,
} from "@src/services/tanstack/data/diets";
import { useRecipeForDiet } from "@src/services/tanstack/user/customRecipes";
import { useAssignClientDiet, useFetchClientDietRows } from "@src/services/tanstack/user/diet";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";
import { useNotification } from "@src/store/slices/notification/hook";
import type { TableActions } from "../../../../context/actions";
import { MEAL_VIEWS, type MealCell } from "../data";

/** Lo que ya se ha hecho al crear una dieta: si algo falla, al reintentar no se repite */
export interface DietProgress {
  dietId?: number;
  isInTemplate?: boolean;
  isAssigned?: boolean;
}

/** Poner la receta de una comida, con sus adicionales, en la dieta del cliente */
export const useMealDiet = (open: TableActions["open"]) => {
  const { data: client } = useFetchSingleUser();
  const { data: diets } = useFetchDiets();
  const { data: rows } = useFetchClientDietRows();
  // `mutateAsync` es estable; el objeto de la mutación cambia con su estado
  const { mutateAsync: recipeForDiet } = useRecipeForDiet();
  const { mutateAsync: insertDiet } = useInsertDiet();
  const { mutateAsync: assignDiet } = useAssignClientDiet();
  const { mutateAsync: insertRecipe } = useInsertDietRecipe();
  const { mutateAsync: approveRecipe } = useApproveDietRecipe();
  const { add: addNotification, addMutationError } = useNotification();
  // Pulsar la tecla dos veces seguidas crearía dos recetas
  const isBusyRef = useRef(false);

  /** La receta para la dieta; null si falla. Es la única de estas mutaciones que no avisa de su error */
  const getRecipe = useCallback(
    async ({ meal }: MealCell, isShared: boolean) => {
      if (!meal?.recipeId) return null;
      try {
        return await recipeForDiet({ recipeId: meal.recipeId, extras: meal.extras, isShared });
      } catch (error) {
        console.error("Error preparing the recipe for the diet:", error);
        addMutationError(error);
        return null;
      }
    },
    [recipeForDiet, addMutationError],
  );

  const addMealToDiet = useCallback(
    async (cell: MealCell) => {
      // Sin los datos del cliente no se sabe si tiene dieta
      if (!client || isBusyRef.current) return;
      const dietId = client.diet_id;
      if (!dietId) {
        open(cell, MEAL_VIEWS.diet);
        return;
      }

      isBusyRef.current = true;
      try {
        const recipe = await getRecipe(cell, false);
        if (!recipe) return;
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
        else await insertRecipe({ ...target, recipe: { ...recipe, imageUrl: null } });
        addNotification({ type: "success", message: "data:dashboardTable.mealDiet.added", params });
      } catch {
        // El aviso ya lo da cada mutación
      } finally {
        isBusyRef.current = false;
      }
    },
    [client, diets, rows, open, getRecipe, insertRecipe, approveRecipe, addNotification],
  );

  /**
   * Crea una dieta con la receta de la comida y se la pone al cliente. Las dietas son siempre del nutricionista:
   * `isForAll` pone la receta en la plantilla, que se copia a quien se le asigne; si no, solo en la copia del cliente.
   * Devuelve lo que falta por reintentar (con `progress`), o null si ha ido todo bien
   */
  const createMealDiet = useCallback(
    async ({
      cell,
      name,
      isForAll,
      progress,
    }: {
      cell: MealCell;
      name: string;
      isForAll: boolean;
      progress: DietProgress;
    }): Promise<DietProgress | null> => {
      if (!client || isBusyRef.current) return progress;
      const done = { ...progress };
      isBusyRef.current = true;
      try {
        // Antes que la dieta: si falla, no queda una vacía
        const recipe = await getRecipe(cell, isForAll);
        if (!recipe) return done;
        const { mealId } = cell;
        const draft = { ...recipe, imageUrl: null };

        done.dietId ??= (await insertDiet(name)).id;
        const { dietId } = done;
        if (isForAll && !done.isInTemplate) {
          await insertRecipe({ dietId, clientId: null, mealId, recipe: draft });
          done.isInTemplate = true;
        }
        if (!done.isAssigned) {
          await assignDiet({ clientId: client.id, dietId });
          done.isAssigned = true;
        }
        if (!isForAll) await insertRecipe({ dietId, clientId: client.id, mealId, recipe: draft });
        addNotification({
          type: "success",
          message: "data:dashboardTable.mealDiet.created",
          params: { recipe: recipe.name, diet: name },
        });
        return null;
      } catch {
        // El aviso ya lo da cada mutación
        return done;
      } finally {
        isBusyRef.current = false;
      }
    },
    [client, getRecipe, insertDiet, insertRecipe, assignDiet, addNotification],
  );

  return { addMealToDiet, createMealDiet };
};
