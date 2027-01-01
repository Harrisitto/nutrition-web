import { useWeekRange } from "@src/hooks/helpers/weekRange";
import { supabase } from "@src/services/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../keys";
import { useAppSelector } from "@src/store/store";
import FromDate from "@src/helpers/dates";

/**
 * Los datos del cliente de esta semana con los que la base calcula lo que gasta: peso, altura, edad, sexo, % de grasa y
 * factor de actividad. Lo que no tiene registrado viene con un valor por defecto; el % de grasa, vacío
 */
export const useFetchBodyData = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const { start, end } = new FromDate().weekRange();

  return useQuery({
    queryKey: queryKeys({ userId }).user.bodyData(start, end),
    queryFn: async () => {
      if (!userId) throw new Error("No authenticated user found");
      const { data, error } = await supabase
        .rpc("shared_body_data", {
          p_client_id: userId,
          p_start_date: start,
          p_end_date: end,
        })
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });
};

export type BodyRow = NonNullable<ReturnType<typeof useFetchBodyData>["data"]>;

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
