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
 * Hay una por fecha: guardar otra con la misma la sustituye. No puede empezar antes de hoy y se cambia o se borra hasta
 * el día en que empieza, incluido; después es parte del historial. Hoy lo cumple la pantalla; cuando haya tabla, lo
 * comprueba también la base.
 *
 * PROVISIONAL: todavía no hay tabla en la base de datos. Se guardan en la caché de TanStack Query y se pierden al
 * recargar la página. Cuando exista la tabla, solo cambian el queryFn y los mutationFn de este archivo.
 */
export type EnergyPlan = Omit<EnergyPlanInput, "adjustment"> & {
  /** "YYYY-MM-DD". Identifica la pauta */
  from: string;
  /** Siempre con su número: si algún día cambia el sugerido, la pauta no se mueve */
  adjustment: number;
  reason: string;
  isAthlete: boolean;
  /** Lo que había al guardar, para leer el historial aunque después cambie el peso */
  weightKg: number | null;
  basalKcal: number;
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

export const useSaveEnergyPlan = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);

  return useMutation({
    mutationFn: async (plan: EnergyPlan) => {
      if (!userId) throw new Error("No authenticated user found");
      queryClient.setQueryData<EnergyPlan[]>(queryKeys({ userId }).user.energyPlans, (plans = []) => [
        ...plans.filter(({ from }) => from !== plan.from),
        plan,
      ]);
    },
  });
};

export const useDeleteEnergyPlan = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);

  return useMutation({
    mutationFn: async (from: EnergyPlan["from"]) => {
      if (!userId) throw new Error("No authenticated user found");
      queryClient.setQueryData<EnergyPlan[]>(queryKeys({ userId }).user.energyPlans, (plans = []) =>
        plans.filter((plan) => plan.from !== from),
      );
    },
  });
};

const today = () => new FromDate().save();

export const hasStarted = (plan: EnergyPlan) => plan.from <= today();

/** Hasta el día en que empieza, incluido */
export const canDelete = (plan: EnergyPlan) => plan.from >= today();

/** De más reciente a más antigua */
export const sortPlans = (plans: EnergyPlan[]) =>
  [...plans].sort((a, b) => b.from.localeCompare(a.from));

/** La pauta que vale un día ("YYYY-MM-DD") */
export const planAt = (plans: EnergyPlan[], date: string) =>
  sortPlans(plans).find(({ from }) => from <= date);

/** La pauta que vale hoy */
export const planInForce = (plans: EnergyPlan[]) => planAt(plans, today());

/** Las que valen algún día entre las dos fechas, incluidas, de la más antigua a la más reciente */
export const plansBetween = (plans: EnergyPlan[], start: string, end: string) => {
  const first = planAt(plans, start)?.from ?? start;
  return sortPlans(plans)
    .filter(({ from }) => from >= first && from <= end)
    .reverse();
};

/** Hasta cuándo vale, sin incluir ese día: el inicio de la siguiente, o mañana si sigue vigente */
export const planUntil = (plans: EnergyPlan[], plan: EnergyPlan) => {
  const tomorrow = new FromDate().incrementDay(1).save();
  const next = sortPlans(plans)
    .filter(({ from }) => from > plan.from)
    .at(-1);
  return next && next.from < tomorrow ? next.from : tomorrow;
};

/** La próxima que va a empezar */
export const nextPlan = (plans: EnergyPlan[]) =>
  sortPlans(plans)
    .filter((plan) => !hasStarted(plan))
    .at(-1);
