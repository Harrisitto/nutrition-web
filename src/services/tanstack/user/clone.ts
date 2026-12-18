import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import { queryKeys } from "../keys";
import { useAppSelector } from "@src/store/store";
import { useLanguageCode } from "@src/hooks/helpers/language";
import FromDate from "@src/helpers/dates";
import { useRefreshClientOrder } from "./profile";
import { invalidateMacros } from "./macros";
import { setMealRecipes, type MealRecipeToSet } from "./meals";

/** El mismo día de la semana en la semana de `monday` */
const sameWeekday = (date: string, monday: FromDate) =>
  monday.incrementDay((new FromDate(date).getDay() + 6) % 7).save();

/**
 * Clona una semana en otra, que se sustituye entera. La base de datos solo conserva las recetas fijas y vuelve
 * a elegir las demás: las de `keep` (con su fecha de origen) se ponen otra vez después, en otra llamada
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
      keep = [],
    }: {
      from: FromDate;
      to: FromDate;
      keep?: MealRecipeToSet[];
    }) => {
      if (!userId) throw new Error("User ID is required to clone a week");

      const fromMonday = from.thisMonday();
      const toMonday = to.thisMonday();

      const { error } = await supabase.rpc("user_planning_days_clone_week", {
        p_client_id: userId,
        p_from_monday: fromMonday.save(),
        p_to_monday: toMonday.save(),
      });
      if (error) throw error;
      await setMealRecipes(
        userId,
        keep.map((meal) => ({ ...meal, date: sameWeekday(meal.date, toMonday) })),
      );
    },
    // onSettled: si falla al poner las recetas, la semana ya se ha clonado
    onSettled: (_data, _error, { to }) => {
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
