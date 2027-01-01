import { useQuery } from "@tanstack/react-query";
import type { WeightWeek } from "@src/helpers/weightTracking";
import { useAppSelector } from "@src/store/store";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";

/**
 * Peso medio y peso esperado de cada semana del cliente. No se pide si el nutricionista ha quitado la comparación en
 * la configuración (`config.defaults.compareWeight`).
 *
 * PROVISIONAL: el peso esperado lo tiene que calcular la base (sale del balance de cada día y de las pautas) y todavía
 * no hay función. Mientras, no hay semanas. Cuando exista, solo cambia el queryFn, y la clave pasa a depender de los
 * macros y de las medidas.
 */
export const useFetchWeightWeeks = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const isEnabled = useAppSelector((state) => state.config.defaults.compareWeight);
  const queryKey = queryKeys({ userId }).user.weightWeeks;

  return useQuery({
    queryKey,
    queryFn: () => queryClient.getQueryData<WeightWeek[]>(queryKey) ?? [],
    enabled: !!userId && isEnabled,
    staleTime: Infinity,
    gcTime: Infinity,
  });
};
