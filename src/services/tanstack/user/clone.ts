import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import { queryKeys } from "../keys";
import { useAppSelector } from "@src/store/store";
import { useLanguageCode } from "@src/hooks/helpers/language";
import type FromDate from "@src/helpers/dates";
import { useRefreshClientOrder } from "./profile";
import { invalidateMacros } from "./macros";
import type { KeptMeal } from "./meals";

/**
 * Clona una semana en otra, que se sustituye entera, en una sola transacción. Las comidas de `keep` copian su
 * receta con sus cantidades y quedan con el candado que digan; en las demás la base de datos elige otra, sin
 * candado. Con `keep: null` solo se conservan las fijas
 */
export const useCloneWeek = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const language = useLanguageCode();
  const queryClient = useQueryClient();
  const refreshClientOrder = useRefreshClientOrder();

  const mutation = useMutation({
    mutationFn: async ({
      from,
      to,
      keep,
    }: {
      from: FromDate;
      to: FromDate;
      keep: KeptMeal[] | null;
    }) => {
      if (!userId) throw new Error("User ID is required to clone a week");

      const fromMonday = from.thisMonday();
      const toMonday = to.thisMonday();

      const { error } = await supabase.rpc("user_planning_days_clone_week", {
        p_client_id: userId,
        p_from_monday: fromMonday.save(),
        p_to_monday: toMonday.save(),
        p_keep: keep,
      });
      if (error) throw error;
    },
    onSuccess: (_data, { to }) => {
      const toMonday = to.thisMonday();
      invalidateMacros(userId);
      const toSunday = toMonday.thisSunday();
      // Las comidas reemplazadas pueden haber perdido sus ingredientes adicionales
      queryClient.invalidateQueries({
        queryKey: queryKeys({ userId }).user.mealIngredientsBase,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys({ userId, language }).user.planing(
          toMonday.save(),
          toSunday.save(),
        ),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys({ userId, language }).user.meals(
          toMonday.save(),
          toSunday.save(),
        ),
      });
      refreshClientOrder();
    },
  });

  return mutation;
};
