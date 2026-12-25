import { supabase } from "@src/services/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";
import { activityFactorIdOptions } from "../data/catalogIds";
import { useAppSelector } from "@src/store/store";
import FromDate from "@src/helpers/dates";
import {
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
  const week = new FromDate(selectedDate).weekRange();
  const start = startDate?.save() ?? week.start;
  const end = endDate?.save() ?? week.end;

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

/** Registros del factor de actividad del cliente seleccionado, de cualquier fecha */
const useFetchActivityFactorRecords = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);

  return useQuery({
    queryKey: queryKeys({ userId }).user.activityFactorRecords,
    queryFn: async () => {
      if (!userId) throw new Error("No authenticated user found");
      const measureId = await queryClient.ensureQueryData(activityFactorIdOptions);
      const { data, error } = await supabase
        .from("user_measurements")
        .select("date, value")
        .eq("client_id", userId)
        .eq("measure_id", measureId);
      if (error) throw error;

      const records = data.filter(
        (record): record is DatedValue => record.date != null && record.value != null,
      );
      return { records };
    },
    enabled: !!userId,
  });
};

/**
 * El metabolismo basal sin el factor y el factor de actividad de un rango. get_bmr devuelve su producto; el factor
 * se resuelve como ella con los registros de la medición, y el basal es el cociente. Sin `data` hasta tener las dos
 */
export const useFetchBmrBreakdown = (range: { startDate: FromDate; endDate: FromDate }) => {
  const { data: bmr } = useFetchBmr(range);
  const { data: activity } = useFetchActivityFactorRecords();
  if (bmr === undefined || !activity) return { data: undefined };

  const factor = measureValueForRange(
    activity.records,
    range.startDate.save(),
    range.endDate.save(),
    DEFAULT_ACTIVITY_FACTOR,
  );
  return {
    data: {
      basal: factor > 0 ? bmr / factor : null,
      factor,
      /** Sin ningún registro del factor: la base usa el valor por defecto */
      isDefaultFactor: activity.records.length === 0,
    },
  };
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
  const week = new FromDate(savedDate).weekRange();
  const start = startDate?.save() ?? week.start;
  const end = endDate?.save() ?? week.end;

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
