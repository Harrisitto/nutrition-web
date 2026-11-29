import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import { useAppSelector } from "@src/store/store";
import FromDate from "@src/helpers/dates";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";

/**
 * Balance energético y macros de cada día entre dos fechas (ambas incluidas), calculados
 * en la base de datos a partir de comidas (+ ingredientes extra), entrenamiento, carreras,
 * BMR y peso. Por defecto, la semana del día seleccionado.
 */
export const useFetchMacrosForDateRange = ({
  startDate,
  endDate,
}: {
  startDate?: FromDate;
  endDate?: FromDate;
} = {}) => {
  const savedDate = useAppSelector((state) => state.config.selectedDay);
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const start = (startDate ?? new FromDate(savedDate).thisMonday()).save();
  const end = (endDate ?? new FromDate(savedDate).thisSunday()).save();

  return useQuery({
    queryKey: queryKeys({ userId }).user.macros(start, end),
    queryFn: async () => {
      if (!userId) throw new Error("User ID is required to calculate macros");
      const { data, error } = await supabase.rpc(
        "user_planning_days_macros",
        { p_client_id: userId, p_start_date: start, p_end_date: end },
      );
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });
};

// user_planning_meals_macros rechaza rangos de más de 60 días (22023 date_range_too_long)
const MEAL_MACROS_MAX_DAYS = 60;

/**
 * Macros de cada comida planificada entre dos fechas ("YYYY-MM-DD", ambas incluidas), calculados en
 * la base de datos: con receta, la suma de sus filas (líneas de la receta y adicionales); sin receta,
 * las del tipo más los adicionales. Los rangos largos se piden en trozos de 60 días en paralelo
 */
export const mealMacrosOptions = ({
  userId,
  start,
  end,
}: {
  userId: string | null;
  start: string;
  end: string;
}) =>
  queryOptions({
    queryKey: queryKeys({ userId }).user.mealMacros(start, end),
    queryFn: async () => {
      if (!userId) throw new Error("User ID is required to calculate macros");
      const chunks: [string, string][] = [];
      for (let from = new FromDate(start); from.save() <= end; from = from.incrementDay(MEAL_MACROS_MAX_DAYS)) {
        const to = from.incrementDay(MEAL_MACROS_MAX_DAYS - 1).save();
        chunks.push([from.save(), to < end ? to : end]);
      }
      const results = await Promise.all(
        chunks.map(([p_start_date, p_end_date]) =>
          supabase.rpc("user_planning_meals_macros", { p_client_id: userId, p_start_date, p_end_date }),
        ),
      );
      const failed = results.find((r) => r.error);
      if (failed?.error) throw failed.error;
      return results.flatMap((r) => r.data ?? []);
    },
    enabled: !!userId,
  });

/** Macros de cada comida (mealMacrosOptions). Por defecto, la semana del día seleccionado */
export const useFetchMealMacrosForDateRange = ({
  startDate,
  endDate,
}: {
  startDate?: FromDate;
  endDate?: FromDate;
} = {}) => {
  const savedDate = useAppSelector((state) => state.config.selectedDay);
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const start = (startDate ?? new FromDate(savedDate).thisMonday()).save();
  const end = (endDate ?? new FromDate(savedDate).thisSunday()).save();

  return useQuery(mealMacrosOptions({ userId, start, end }));
};

/**
 * Hay que llamarlo tras cualquier mutación que cambie lo que suma la RPC: comidas,
 * ingredientes de comidas, kcal/HC de entrenamiento, carreras o mediciones (peso, BMR).
 * Sin userId invalida los de todos los clientes.
 */
export const invalidateMacros = (userId?: string | null) =>
  queryClient.invalidateQueries({
    queryKey: userId
      ? queryKeys({ userId }).user.macrosBase
      : queryKeys().user.macrosBase.slice(0, 2),
  });
