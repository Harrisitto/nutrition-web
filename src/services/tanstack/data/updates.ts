import { useMutation, useQuery } from "@tanstack/react-query";
import FromDate from "@src/helpers/dates";
import { supabase } from "../../supabase/client";
import { queryKeys } from "../keys";
import { useGetAuthInfo, useGetAuthSession } from "../auth/get";
import { queryClient } from "../queryClient";
import { useNotification } from "@src/store/slices/notification/hook";

// Novedades de la app publicadas entre dos fechas (ambas incluidas), con sus cambios
export const useFetchUpdatesByDateRange = ({
  startDate,
  endDate,
}: {
  startDate: FromDate;
  endDate: FromDate;
}) => {
  const userId = useGetAuthSession().data?.userId;
  // published_at es timestamptz: de medianoche local del primer dia a la del dia siguiente al ultimo
  const start = new FromDate(startDate.save());
  const afterEnd = new FromDate(endDate.save()).incrementDay(1);

  return useQuery({
    queryKey: queryKeys({ userId }).data.updates(startDate.save(), endDate.save()),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("nutri_updates")
        .select("*, nutri_update_changes(*)")
        .gte("published_at", start.toISOString())
        .lt("published_at", afterEnd.toISOString())
        .order("published_at", { ascending: false });

      if (error) throw error;

      return data;
    },
  });
};

// Novedades que el nutricionista aun no ha visto (sin feedback o con seen = false), con sus cambios
export const useFetchUnseenUpdates = () => {
  const userId = useGetAuthSession().data?.userId;
  const createdAt = useGetAuthInfo().data?.created_at;

  return useQuery({
    queryKey: queryKeys({ userId }).data.unseenUpdates,
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("nutri_updates")
        .select("*, nutri_update_changes(*)")
        .or("seen.is.null,seen.eq.false")
        .order("published_at", { ascending: false });

      if (error) throw error;

      return data;
    },
    // Un nutricionista nuevo no ve en la pantalla las publicadas antes de crear su cuenta (siguen en la lista de novedades)
    select: (updates) =>
      updates.filter(
        ({ published_at }) =>
          !createdAt ||
          !published_at ||
          new Date(published_at).getTime() >= new Date(createdAt).getTime()
      ),
  });
};

// Nota (1-5) y comentario del nutricionista sobre una novedad; guardarlos la marca como vista
export const useSaveUpdateFeedback = () => {
  const userId = useGetAuthSession().data?.userId;
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async ({
      updateId,
      rating,
      comment,
    }: {
      updateId: number;
      rating: number | null;
      comment: string;
    }) => {
      // El UPDATE de la vista crea la fila de feedback si no existe (trigger INSTEAD OF)
      const { error } = await supabase
        .from("nutri_updates")
        .update({ rating, comment, seen: true })
        .eq("update_id", updateId);

      if (error) throw error;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys({ userId }).data.updatesBase }),
    onError: addMutationError,
  });
};

// Marca varias novedades como vistas de una vez, sin tocar su nota ni su comentario (el trigger solo escribe lo que cambia)
export const useMarkUpdateSeen = () => {
  const userId = useGetAuthSession().data?.userId;
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async (updateIds: number[]) => {
      const { error } = await supabase
        .from("nutri_updates")
        .update({ seen: true })
        .in("update_id", updateIds);

      if (error) throw error;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys({ userId }).data.updatesBase }),
    onError: addMutationError,
  });
};
