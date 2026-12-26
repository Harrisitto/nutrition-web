import { useMutation, useQuery } from "@tanstack/react-query";
import FromDate from "@src/helpers/dates";
import type { EnergyPlanInput } from "@src/helpers/energy";
import { useAppSelector } from "@src/store/store";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";

/**
 * Pautas de energía de un cliente. Cada una vale desde su fecha hasta la de la siguiente, así que cambiar el
 * cálculo no toca las semanas pasadas.
 *
 * Una pauta no puede empezar antes de hoy y solo se borra mientras no haya empezado: después es parte del
 * historial. Hoy lo cumple la pantalla; cuando haya tabla, lo comprueba también la base.
 *
 * PROVISIONAL: todavía no hay tabla en la base de datos. Se guardan en la caché de TanStack Query y se pierden al
 * recargar la página. Cuando exista la tabla, solo cambian el queryFn y los mutationFn de este archivo.
 */
export type EnergyPlan = EnergyPlanInput & {
  id: number;
  /** "YYYY-MM-DD" */
  from: string;
  reason: string;
  isAthlete: boolean;
  /** Foto de lo que salía al guardar, para leer el historial aunque después cambie el peso */
  snapshot: {
    weightKg: number | null;
    formulaKcal: number;
    baseKcal: number;
  };
};

export const useFetchEnergyPlans = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const queryKey = queryKeys({ userId }).user.energyPlans;

  return useQuery({
    queryKey,
    queryFn: () => queryClient.getQueryData<EnergyPlan[]>(queryKey) ?? [],
    enabled: !!userId,
    staleTime: Infinity,
    gcTime: Infinity,
  });
};

export const useInsertEnergyPlan = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);

  return useMutation({
    mutationFn: async (plan: Omit<EnergyPlan, "id">) => {
      if (!userId) throw new Error("No authenticated user found");
      queryClient.setQueryData<EnergyPlan[]>(
        queryKeys({ userId }).user.energyPlans,
        (plans = []) => [...plans, { ...plan, id: Date.now() }],
      );
    },
  });
};

export const useDeleteEnergyPlan = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);

  return useMutation({
    mutationFn: async (id: EnergyPlan["id"]) => {
      if (!userId) throw new Error("No authenticated user found");
      queryClient.setQueryData<EnergyPlan[]>(queryKeys({ userId }).user.energyPlans, (plans = []) =>
        plans.filter((plan) => plan.id !== id),
      );
    },
  });
};

export const hasStarted = (plan: EnergyPlan, date = new FromDate().save()) => plan.from <= date;

/** De más reciente a más antigua; con la misma fecha, primero la última guardada */
export const sortPlans = (plans: EnergyPlan[]) =>
  [...plans].sort((a, b) => b.from.localeCompare(a.from) || b.id - a.id);

/** La pauta que vale en `date` (por defecto, hoy) */
export const planInForce = (plans: EnergyPlan[], date = new FromDate().save()) =>
  sortPlans(plans).find((plan) => hasStarted(plan, date));
