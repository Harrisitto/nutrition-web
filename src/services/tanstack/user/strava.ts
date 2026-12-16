import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../keys";
import { supabase } from "@src/services/supabase/client";
import FromDate from "@src/helpers/dates";
import { useAppSelector } from "@src/store/store";

// Lo que se tarda en volver a pedir los mismos días del mismo cliente
const PULL_STALE_TIME = 10 * 60 * 1000;

/**
 * Pide a Strava (edge function strava-pull-data) las kcal de entrenamiento del cliente en los días de `dates`
 * que no son futuros y, si llega alguna, refresca su planificación: la función las guarda en
 * training_kcal_calculated. Los errores no se enseñan: la tabla se queda con lo que ya tenía.
 */
export const usePullStravaKcal = (dates: FromDate[]) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const queryClient = useQueryClient();
  const today = new FromDate().save();
  const days = dates.map((date) => date.save()).filter((date) => date <= today);

  useQuery({
    queryKey: queryKeys({ userId }).user.stravaPull(days),
    queryFn: async () => {
      let fetched = false;
      // De uno en uno: Strava limita las peticiones
      for (const date of days) {
        const { data, error } = await supabase.functions.invoke<{ connected?: false }>("strava-pull-data", {
          body: { date, client_id: userId },
        });
        // Sin Strava, limitado (429) o con error, los demás días darían lo mismo
        if (error || data?.connected === false) break;
        fetched = true;
      }
      if (fetched) {
        await queryClient.invalidateQueries({ queryKey: queryKeys({ userId }).user.planingBase });
      }
      // La respuesta no se guarda: los datos se leen de la planificación
      return null;
    },
    enabled: !!userId && days.length > 0,
    staleTime: PULL_STALE_TIME,
    gcTime: PULL_STALE_TIME,
    retry: false,
  });
};
