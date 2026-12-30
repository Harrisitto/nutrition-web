import { useMutation, useQuery, type MutationKey } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import { useNotification } from "@src/store/slices/notification/hook";
import { useGetAuthSession } from "../auth/get";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";
import { invalidateDietDependentSelectors } from "../data/diets";
import { useFetchSingleUser } from "./profile";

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
    mutationFn: async ({ clientId, dietId }: { clientId: string; dietId: number | null }) => {
      const { error } = await supabase.from("nutri_clients").update({ diet_id: dietId }).eq("id", clientId);
      if (error) throw error;
    },
    onSuccess: (_data, { clientId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys({ userId: clientId }).user.single });
      queryClient.invalidateQueries({ queryKey: queryKeys({ userId: nutritionistId }).user.fromNutritionist });
      // Las filas copiadas de la plantilla
      queryClient.invalidateQueries({ queryKey: queryKeys().data.dietRecipesBase });
      invalidateDietDependentSelectors(clientId);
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
