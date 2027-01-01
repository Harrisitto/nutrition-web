import { useWeekRange } from "@src/hooks/helpers/weekRange";
import { queryOptions, useQueries, useQuery } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import { useAppSelector } from "@src/store/store";
import FromDate from "@src/helpers/dates";
import Period from "@src/helpers/period";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";

/**
 * Balance energético y macros de cada día entre dos fechas ("YYYY-MM-DD", ambas incluidas), calculados
 * en la base de datos a partir de comidas (+ ingredientes extra), entrenamiento, carreras,
 * BMR y peso
 */
export const dayMacrosOptions = ({
  userId,
  start,
  end,
}: {
  userId: string | null;
  start: string;
  end: string;
}) =>
  queryOptions({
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

/** Macros de cada día (dayMacrosOptions). Por defecto, la semana del día seleccionado */
export const useFetchMacrosForDateRange = ({
  startDate,
  endDate,
}: {
  startDate?: FromDate;
  endDate?: FromDate;
} = {}) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const { start, end } = useWeekRange(startDate, endDate);

  return useQuery(dayMacrosOptions({ userId, start, end }));
};

/**
 * Lo que gasta el cliente sin el entreno (kcal) cada uno de esos días ("YYYY-MM-DD"), con la pauta que vale ese día o, sin
 * pauta, el de la base. Se pide su semana entera, para que el peso sea el mismo que en la planificación. Un día no está
 * mientras llega
 */
export const useExpenditures = (dates: string[]): Map<string, number> => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const mondays = [...new Set(dates.map((date) => new FromDate(date).weekRange().start))];

  const weeks = useQueries({
    queries: mondays.map((monday) => dayMacrosOptions({ userId, ...new FromDate(monday).weekRange() })),
  });
  return new Map(
    weeks.flatMap(({ data = [] }) =>
      data.map(({ date, bmr_kcal }): [string, number] => [date, Number(bmr_kcal)]),
    ),
  );
};

/** Las RPC de la planificación rechazan rangos más largos (22023 date_range_too_long) */
export const MAX_RANGE_DAYS = 60;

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
      const results = await Promise.all(
        new Period(new FromDate(start), new FromDate(end)).split(MAX_RANGE_DAYS).map((part) =>
          supabase.rpc("user_planning_meals_macros", {
            p_client_id: userId,
            p_start_date: part.start.save(),
            p_end_date: part.end.save(),
          }),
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
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const { start, end } = useWeekRange(startDate, endDate);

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
      : queryKeys().user.macrosAllUsers,
  });
