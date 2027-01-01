import { useMemo } from "react";
import { comparableWeeks, weightAlert, type WeightWeek } from "@src/helpers/weightTracking";
import { nextPlan, planInForce, useFetchEnergyPlans } from "@src/services/tanstack/user/energyPlans";
import { useFetchWeightWeeks, useIsWeightCompared } from "@src/services/tanstack/user/weightWeeks";

const NO_WEEKS: WeightWeek[] = [];

/** Todas las semanas con su peso esperado; ninguna si no se compara el peso */
export const useExpectedWeights = () => {
  const isCompared = useIsWeightCompared();
  const weeks = useFetchWeightWeeks().data;
  return isCompared && weeks ? weeks : NO_WEEKS;
};

/**
 * Semanas de la pauta vigente que se pueden comparar con lo planificado y si toca avisar. null si no se
 * compara el peso
 */
export const useWeightTracking = () => {
  const isCompared = useIsWeightCompared();
  const plans = useFetchEnergyPlans().data;
  const weeks = useExpectedWeights();

  return useMemo(() => {
    if (!isCompared) return null;
    const plan = planInForce(plans ?? []);
    const planWeeks = plan ? comparableWeeks(weeks, plan.from) : [];
    const next = nextPlan(plans ?? []);
    // Con otra corrección ya guardada, que empezará en unos días, el aviso está atendido
    const isHandled = next !== undefined && next.correctionKcal !== plan?.correctionKcal;
    return { weeks: planWeeks, alertKg: isHandled ? null : weightAlert(planWeeks) };
  }, [isCompared, plans, weeks]);
};
