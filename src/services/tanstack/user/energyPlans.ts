import { useMutation, useQuery } from "@tanstack/react-query";
import FromDate from "@src/helpers/dates";
import { ALGORITHMS, type EnergyPlanInput } from "@src/helpers/energy";
import { useAppSelector } from "@src/store/store";
import { supabase } from "@src/services/supabase/client";
import { isUniqueViolation } from "@src/services/supabase/errors";
import { energyAlgorithmsOptions } from "../data/energyAlgorithms";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";
import { invalidateMacros } from "./macros";

/**
 * Pautas de energía de un cliente (user_energy_plans). Cada una vale desde su fecha hasta la de la siguiente, así que
 * cambiar el cálculo no toca las semanas pasadas. Solo se guarda lo que decide el nutricionista: el basal, el gasto y
 * los gramos se calculan.
 *
 * Hay una por fecha: guardar otra con la misma la sustituye. No puede empezar antes de hoy y se cambia o se borra hasta
 * el día en que empieza, incluido; después es parte del historial. Eso lo cumple la pantalla: la base no lo comprueba.
 */
export type EnergyPlan = EnergyPlanInput & {
  /** "YYYY-MM-DD". Identifica la pauta */
  from: string;
  reason: string;
};

export const useFetchEnergyPlans = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);

  return useQuery({
    queryKey: queryKeys({ userId }).user.energyPlans,
    queryFn: async (): Promise<EnergyPlan[]> => {
      if (!userId) throw new Error("No authenticated user found");
      const [algorithms, { data, error }] = await Promise.all([
        queryClient.ensureQueryData(energyAlgorithmsOptions),
        supabase
          .from("user_energy_plans")
          .select(
            "start_date, algorithm_id, expenditure_adjustment_kcal, target_kcal_balance, target_prot_per_kg, max_prot_per_kg, target_fat_per_kg, max_fat_per_kg, comment",
          )
          .eq("client_id", userId),
      ]);
      if (error) throw error;
      const keys = new Map(algorithms.map(({ id, key }) => [id, key]));

      return data.map((row) => {
        const algorithm = keys.get(row.algorithm_id);
        if (!algorithm) throw new Error(`Unknown energy algorithm: ${row.algorithm_id}`);
        // La base suma lo mismo al gasto en los dos casos: con el fijo, que parte de cero, es el gasto entero
        const isFixed = algorithm === ALGORITHMS.fixed;
        return {
          from: row.start_date,
          algorithm,
          fixedKcal: isFixed ? row.expenditure_adjustment_kcal : null,
          correctionKcal: isFixed ? 0 : row.expenditure_adjustment_kcal,
          adjustment: row.target_kcal_balance,
          protein: { min: row.target_prot_per_kg, max: row.max_prot_per_kg },
          fat: { min: row.target_fat_per_kg, max: row.max_fat_per_kg },
          reason: row.comment,
        };
      });
    },
    enabled: !!userId,
  });
};

/** Lo planificado no cambia, pero su balance sí: el gasto de cada día sale de la pauta */
const refreshPlans = (userId: string | null) => {
  invalidateMacros(userId);
  return queryClient.invalidateQueries({ queryKey: queryKeys({ userId }).user.energyPlans });
};

export const useSaveEnergyPlan = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);

  return useMutation({
    mutationFn: async ({ from, ...plan }: EnergyPlan) => {
      if (!userId) throw new Error("No authenticated user found");
      const algorithms = await queryClient.ensureQueryData(energyAlgorithmsOptions);
      const algorithm = algorithms.find(({ key }) => key === plan.algorithm);
      if (!algorithm) throw new Error(`Unknown energy algorithm: ${plan.algorithm}`);

      const values = {
        algorithm_id: algorithm.id,
        expenditure_adjustment_kcal: plan.fixedKcal ?? plan.correctionKcal,
        target_kcal_balance: plan.adjustment,
        target_prot_per_kg: plan.protein.min,
        max_prot_per_kg: plan.protein.max,
        target_fat_per_kg: plan.fat.min,
        max_fat_per_kg: plan.fat.max,
        comment: plan.reason,
      };
      const { error } = await supabase
        .from("user_energy_plans")
        .insert({ client_id: userId, start_date: from, ...values });
      if (!error) return;
      // Ya hay una ese día: la vista no admite upsert
      if (!isUniqueViolation(error)) throw error;
      const { error: updateError } = await supabase
        .from("user_energy_plans")
        .update(values)
        .eq("client_id", userId)
        .eq("start_date", from)
        .select("start_date")
        .single();
      if (updateError) throw updateError;
    },
    onSuccess: () => refreshPlans(userId),
  });
};

export const useDeleteEnergyPlan = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);

  return useMutation({
    mutationFn: async (from: EnergyPlan["from"]) => {
      if (!userId) throw new Error("No authenticated user found");
      const { error } = await supabase
        .from("user_energy_plans")
        .delete()
        .eq("client_id", userId)
        .eq("start_date", from);
      if (error) throw error;
    },
    onSuccess: () => refreshPlans(userId),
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
