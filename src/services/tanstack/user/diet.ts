import { useMutation, useQuery, type MutationKey } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import { useNotification } from "@src/store/slices/notification/hook";
import { useGetAuthSession } from "../auth/get";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";
import { invalidateDietDependentSelectors } from "../data/diets";
import { useFetchSingleUser } from "./profile";

/** Lo que cambia al ponerle una dieta a un cliente, además de su perfil */
const invalidateAssignedDiet = (clientId: string, nutritionistId: string | undefined) => {
  queryClient.invalidateQueries({ queryKey: queryKeys({ userId: nutritionistId }).user.fromNutritionist });
  // Las filas copiadas de la plantilla
  queryClient.invalidateQueries({ queryKey: queryKeys().data.dietRecipesBase });
  invalidateDietDependentSelectors(clientId);
};

const updateClientDiet = async (clientId: string, dietId: number | null) => {
  const { error } = await supabase.from("nutri_clients").update({ diet_id: dietId }).eq("id", clientId);
  if (error) throw error;
};

/**
 * Asigna una dieta al cliente (nutri_clients.diet_id; null = quitarla). Al asignarla, la base de datos copia
 * las recetas de la plantilla al cliente si aun no tiene filas de esa dieta. 23514 si la dieta no es del
 * nutricionista (lo traduce addMutationError). `mutationKey`: solo la ventana de la botonera, que no se cierra
 * mientras guarda; lo asignado desde otro sitio no debe bloquearla
 */
export const useAssignClientDiet = ({ mutationKey }: { mutationKey?: MutationKey } = {}) => {
  const nutritionistId = useGetAuthSession().data?.userId;
  const { addMutationError } = useNotification();

  return useMutation({
    mutationKey,
    mutationFn: ({ clientId, dietId }: { clientId: string; dietId: number | null }) => updateClientDiet(clientId, dietId),
    onSuccess: (_data, { clientId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys({ userId: clientId }).user.single });
      invalidateAssignedDiet(clientId, nutritionistId);
    },
    onError: addMutationError,
  });
};

/**
 * Crea una dieta con una receta y se la asigna al cliente (RPC nutri_diets_create_for_client, en una transacción).
 * `isForAll`: la receta va en la plantilla; si no, solo en las filas del cliente. Devuelve el id de la dieta
 */
export const useCreateClientDiet = () => {
  const nutritionistId = useGetAuthSession().data?.userId;
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async ({
      clientId,
      name,
      mealId,
      recipeId,
      isForAll,
    }: {
      clientId: string;
      name: string;
      mealId: number;
      recipeId: number;
      isForAll: boolean;
    }) => {
      const { data, error } = await supabase.rpc("nutri_diets_create_for_client", {
        p_client_id: clientId,
        p_name: name,
        p_meal_id: mealId,
        p_recipe_id: recipeId,
        p_is_for_all: isForAll,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (_data, { clientId }) => {
      invalidateAssignedDiet(clientId, nutritionistId);
      // Acaba con la dieta del cliente ya releída: hasta entonces, añadir otra comida abriría la ventana de crear otra
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys({ userId: clientId }).user.single }),
        queryClient.invalidateQueries({ queryKey: queryKeys({ userId: nutritionistId }).data.diets }),
      ]);
    },
    onError: addMutationError,
  });
};

/** Una receta en una comida, sin día */
export type DietMealRecipe = { meal_id: number; recipe_id: number };

/**
 * Crea una dieta con varias recetas y, con `isAssigned`, se la asigna al cliente. `isForAll`: van en la plantilla, que la
 * base de datos copia a quien se le asigne; si no, solo en las filas del cliente. Son varias peticiones: si falla una
 * después de crear la dieta, se borra para no dejarla a medias, y el cliente se queda con la que tenía
 */
export const useCreateDietFromRecipes = ({ mutationKey }: { mutationKey?: MutationKey } = {}) => {
  const nutritionistId = useGetAuthSession().data?.userId;
  const { addMutationError } = useNotification();

  return useMutation({
    mutationKey,
    mutationFn: async ({
      clientId,
      name,
      recipes,
      isForAll,
      isAssigned,
    }: {
      clientId: string;
      name: string;
      recipes: DietMealRecipe[];
      isForAll: boolean;
      isAssigned: boolean;
    }) => {
      const { data: diet, error } = await supabase
        .from("nutri_diets")
        .insert({ name, recipes: isForAll ? recipes : [] })
        .select("id")
        .single();
      if (error) throw error;
      try {
        if (!isForAll) {
          const { error: rowsError } = await supabase
            .from("nutri_diet_recipes")
            .insert(recipes.map((recipe) => ({ ...recipe, diet_id: diet.id, client_id: clientId })));
          if (rowsError) throw rowsError;
        }
        if (isAssigned) await updateClientDiet(clientId, diet.id);
      } catch (cause) {
        await supabase.from("nutri_diets").delete().eq("id", diet.id);
        throw cause;
      }
    },
    onSuccess: (_data, { clientId, isAssigned }) => {
      if (isAssigned) invalidateAssignedDiet(clientId, nutritionistId);
      return Promise.all([
        isAssigned && queryClient.invalidateQueries({ queryKey: queryKeys({ userId: clientId }).user.single }),
        queryClient.invalidateQueries({ queryKey: queryKeys({ userId: nutritionistId }).data.diets }),
      ]);
    },
    onError: addMutationError,
  });
};

export type ClientDietRow = { mealId: number; recipeId: number; revisedAt: string | null };

/**
 * Filas de la dieta del cliente seleccionado, solo (comida, receta, revisada): sin nombres ni fotos. Para lo que
 * solo cuenta o marca (pendientes del boton «Dieta», recetas propias de la dieta en el selector). Vacio sin dieta
 */
export const useFetchClientDietRows = () => {
  const client = useFetchSingleUser().data;
  const dietId = client?.diet_id;
  const clientId = client?.id;

  return useQuery({
    queryKey: queryKeys().data.dietRecipeIds(dietId ?? 0, clientId ?? ""),
    queryFn: async (): Promise<ClientDietRow[]> => {
      const { data, error } = await supabase
        .from("nutri_diet_recipes")
        .select("meal_id, recipe_id, revised_at")
        .eq("diet_id", dietId!)
        .eq("client_id", clientId!);
      if (error) throw error;
      return data.map((row) => ({ mealId: row.meal_id, recipeId: row.recipe_id, revisedAt: row.revised_at }));
    },
    enabled: !!dietId && !!clientId,
  });
};
