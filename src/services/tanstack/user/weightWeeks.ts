import { useQuery } from "@tanstack/react-query";
import type { WeightWeek } from "@src/helpers/weightTracking";
import { useAppSelector } from "@src/store/store";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";

/**
 * El peso esperado lo tiene que dar la base de datos y todavía no lo hace. Mientras, no se enseña nada del seguimiento del
 * peso ni su opción en Configuración. Con true vuelve todo
 */
export const IS_WEIGHT_TRACKING_READY: boolean = false;

/** Si se compara el peso real con el esperado: el nutricionista lo puede quitar en la configuración */
export const useIsWeightCompared = () =>
  useAppSelector((state) => state.config.defaults.compareWeight) && IS_WEIGHT_TRACKING_READY;

/**
 * Peso medio y peso esperado de cada semana del cliente. No se pide si no se compara.
 *
 * PROVISIONAL: el peso esperado lo tiene que calcular la base (sale del balance de cada día y de las pautas) y todavía
 * no hay función. Mientras, no hay semanas. Cuando exista, solo cambia el queryFn, y la clave pasa a depender de los
 * macros y de las medidas.
 */
export const useFetchWeightWeeks = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const isCompared = useIsWeightCompared();
  const queryKey = queryKeys({ userId }).user.weightWeeks;

  return useQuery({
    queryKey,
    queryFn: () => queryClient.getQueryData<WeightWeek[]>(queryKey) ?? [],
    enabled: !!userId && isCompared,
    staleTime: Infinity,
    gcTime: Infinity,
  });
};
