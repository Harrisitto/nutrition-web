import { useMemo } from "react";
import { comparableWeeks, weightAlert } from "@src/helpers/weightTracking";
import { nextPlan, planInForce, useFetchEnergyPlans } from "@src/services/tanstack/user/energyPlans";
import { useFetchWeightWeeks } from "@src/services/tanstack/user/weightWeeks";
import { useAppSelector } from "@src/store/store";

/**
 * Semanas de la pauta vigente que se pueden comparar con lo planificado y si toca avisar. null si el nutricionista ha
 * quitado la comparación en la configuración
 */
export const useWeightTracking = () => {
  const isEnabled = useAppSelector((state) => state.config.defaults.compareWeight);
  const plans = useFetchEnergyPlans().data;
  const weeks = useFetchWeightWeeks().data;

  return useMemo(() => {
    if (!isEnabled) return null;
    const plan = planInForce(plans ?? []);
    const planWeeks = plan ? comparableWeeks(weeks ?? [], plan.from) : [];
    const next = nextPlan(plans ?? []);
    // Con otra corrección ya guardada, que empezará en unos días, el aviso está atendido
    const isHandled = next !== undefined && next.correctionKcal !== plan?.correctionKcal;
    return { weeks: planWeeks, alertKg: isHandled ? null : weightAlert(planWeeks) };
  }, [isEnabled, plans, weeks]);
};
