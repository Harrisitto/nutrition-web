import { useWeekRange } from "@src/hooks/helpers/weekRange";
import { supabase } from "@src/services/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../keys";
import { useAppSelector } from "@src/store/store";
import FromDate from "@src/helpers/dates";

type BmrRow = { basal: number | null; activity_factor: number; is_default_factor: boolean };

/** El basal sin el factor y el factor de actividad de un rango (por defecto, la semana seleccionada) */
const useBmrQuery = <T,>(
  { startDate, endDate }: { startDate?: FromDate; endDate?: FromDate },
  select: (row: BmrRow) => T,
) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const { start, end } = useWeekRange(startDate, endDate);

  return useQuery({
    queryKey: queryKeys({
      userId,
    }).user.basalMetabolicRate(new FromDate(start), new FromDate(end)),
    queryFn: async (): Promise<BmrRow> => {
      if (!userId) throw new Error("No authenticated user found");
      const { data, error } = await supabase
        .rpc("user_measurements_bmr", {
          p_client_id: userId,
          p_start_date: start,
          p_end_date: end,
        })
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
    select,
  });
};

/** Lo que gasta sin el entreno: basal por factor de actividad, como get_bmr en la base */
const withFactor = ({ basal, activity_factor }: BmrRow) =>
  basal === null ? null : basal * activity_factor;

const toBreakdown = ({ basal, activity_factor, is_default_factor }: BmrRow) => ({
  basal,
  factor: activity_factor,
  /** Sin ningún registro del factor: la base usa el valor por defecto */
  isDefaultFactor: is_default_factor,
});

export const useFetchBmr = (range: { startDate?: FromDate; endDate?: FromDate } = {}) =>
  useBmrQuery(range, withFactor);

export const useFetchBmrBreakdown = (range: { startDate: FromDate; endDate: FromDate }) =>
  useBmrQuery(range, toBreakdown);

export const useFetchUserWeightForDateRange = ({
  startDate,
  endDate,
}: {
  startDate?: FromDate;
  endDate?: FromDate;
} = {}) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const { start, end } = useWeekRange(startDate, endDate);

  const query = useQuery({
    queryKey: queryKeys({
      userId,
    }).user.weightForDateRange(new FromDate(start), new FromDate(end)),
    queryFn: async () => {
      if (!userId) throw new Error("No authenticated user found");
      const { data, error } = await supabase.rpc("get_weight", {
        user_uuid: userId,
        start_date: start,
        end_date: end,
      });
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });
  return query;
};
