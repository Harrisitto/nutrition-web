import { supabase } from "@src/services/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../keys";
import { useAppSelector } from "@src/store/store";
import FromDate from "@src/helpers/dates";
import {
  ACTIVITY_FACTOR_MEASURE_ID,
  DEFAULT_ACTIVITY_FACTOR,
  measureValueForRange,
  type DatedValue,
} from "@src/helpers/measures";

export const useFetchBmr = ({
  startDate,
  endDate,
}: {
  startDate?: FromDate;
  endDate?: FromDate;
} = {}) => {
  const selectedDate = useAppSelector((state) => state.config.selectedDay);
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const start = startDate
    ? startDate.save()
    : new FromDate(selectedDate).thisMonday().save();
  const end = endDate
    ? endDate.save()
    : new FromDate(selectedDate).thisSunday().save();

  const query = useQuery({
    queryKey: queryKeys({
      userId,
    }).user.basalMetabolicRate(new FromDate(start), new FromDate(end)),
    queryFn: async () => {
      if (!userId) throw new Error("No authenticated user found");
      const { data, error } = await supabase.rpc("get_bmr", {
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

/**
 * El metabolismo basal sin el factor y el factor de actividad de un rango. get_bmr devuelve su producto; el factor
 * se resuelve como ella con los registros de la medición, y el basal es el cociente. Van en una sola consulta para
 * que las dos cifras salgan siempre del mismo momento.
 */
export const useFetchBmrBreakdown = ({
  startDate,
  endDate,
}: {
  startDate: FromDate;
  endDate: FromDate;
}) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const start = startDate.save();
  const end = endDate.save();

  return useQuery({
    queryKey: queryKeys({ userId }).user.bmrBreakdown(startDate, endDate),
    queryFn: async () => {
      if (!userId) throw new Error("No authenticated user found");
      const [bmr, factors] = await Promise.all([
        supabase.rpc("get_bmr", { user_uuid: userId, start_date: start, end_date: end }),
        supabase
          .from("user_measurements")
          .select("date, value")
          .eq("client_id", userId)
          .eq("measure_id", ACTIVITY_FACTOR_MEASURE_ID),
      ]);
      if (bmr.error) throw bmr.error;
      if (factors.error) throw factors.error;

      const records = factors.data.filter(
        (record): record is DatedValue => record.date != null && record.value != null,
      );
      const factor = measureValueForRange(records, start, end, DEFAULT_ACTIVITY_FACTOR);
      return {
        basal: factor > 0 ? bmr.data / factor : null,
        factor,
        /** Sin ningún registro del factor: la base usa el valor por defecto */
        isDefaultFactor: records.length === 0,
      };
    },
    enabled: !!userId,
  });
};

export const useFetchUserWeightForDateRange = ({
  startDate,
  endDate,
}: {
  startDate?: FromDate;
  endDate?: FromDate;
} = {}) => {
  const savedDate = useAppSelector((state) => state.config.selectedDay);
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const start = startDate
    ? startDate.save()
    : new FromDate(savedDate).thisMonday().save();
  const end = endDate
    ? endDate.save()
    : new FromDate(savedDate).thisSunday().save();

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
