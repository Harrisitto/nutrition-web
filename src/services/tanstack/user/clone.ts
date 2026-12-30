import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import { queryKeys } from "../keys";
import { useAppSelector } from "@src/store/store";
import { useNotification } from "@src/store/slices/notification/hook";
import { useLanguageCode } from "@src/hooks/helpers/language";
import type FromDate from "@src/helpers/dates";
import { useInvalidateMeals } from "./meals";

/** Receta que se mantiene al clonar, con su fecha de origen */
export type KeptMeal = { date: string; meal_id: number; is_fixed: boolean };

/** Semana (`isWeek`, la de cada fecha) o día que se clona */
export type CloneRequest = { isWeek: boolean; from: FromDate; to: FromDate[] };

/**
 * Clona una semana o un día en uno o varios destinos con una sola RPC y avisa del resultado. Las comidas de `keep`
 * copian su receta con sus cantidades y quedan con el candado que digan; en las demás la base de datos elige otra,
 * sin candado. Una semana (user_planning_days_clone_weeks) se sustituye entera; un día (user_planning_days_clone_many)
 * solo en sus comidas e ingredientes, no el entreno ni los comentarios. Es una transacción: o se clona en todos los
 * destinos o en ninguno
 */
export const useClonePlanning = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const language = useLanguageCode();
  const queryClient = useQueryClient();
  const invalidateMeals = useInvalidateMeals();
  const { add: addNotification, addMutationError } = useNotification();

  return useMutation({
    mutationFn: async ({ isWeek, from, to, keep }: CloneRequest & { keep: KeptMeal[] }) => {
      if (!userId) throw new Error("User ID is required to clone");
      const { error } = isWeek
        ? await supabase.rpc("user_planning_days_clone_weeks", {
            p_client_id: userId,
            p_from_monday: from.weekRange().start,
            p_to_mondays: [...new Set(to.map((date) => date.weekRange().start))],
            p_keep: keep,
          })
        : await supabase.rpc("user_planning_days_clone_many", {
            p_client_id: userId,
            p_from: from.save(),
            p_to: to.map((date) => date.save()),
            p_keep: keep.map(({ meal_id, is_fixed }) => ({ meal_id, is_fixed })),
          });
      if (error) throw error;
    },
    onSuccess: (_data, { isWeek }) =>
      addNotification({
        type: "success",
        message: `data:dashboardTable.actions.${isWeek ? "cloneSuccess" : "cloneDaySuccess"}`,
      }),
    onError: (error) => {
      console.error("Error cloning:", error);
      addMutationError(error);
    },
    onSettled: (_data, _error, { isWeek, to }) => {
      invalidateMeals();
      if (!isWeek) return;
      // Entrenos, comentarios, eventos y documentos de la semana
      to.forEach((date) => {
        const { start, end } = date.weekRange();
        queryClient.invalidateQueries({
          queryKey: queryKeys({ userId, language }).user.planing(start, end),
        });
      });
    },
  });
};
