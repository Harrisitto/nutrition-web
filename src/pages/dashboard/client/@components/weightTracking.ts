import { useMemo } from "react";
import { comparableWeeks, weightAlert, type WeightWeek } from "@src/helpers/weightTracking";
import { nextPlan, planInForce, useFetchEnergyPlans } from "@src/services/tanstack/user/energyPlans";
import { useFetchWeightWeeks } from "@src/services/tanstack/user/weightWeeks";
import { useAppSelector } from "@src/store/store";

const NO_WEEKS: WeightWeek[] = [];

/** Todas las semanas con su peso esperado; ninguna si el nutricionista ha quitado la comparación en la configuración */
export const useExpectedWeights = () => {
  const isEnabled = useAppSelector((state) => state.config.defaults.compareWeight);
  const weeks = useFetchWeightWeeks().data;
  return isEnabled && weeks ? weeks : NO_WEEKS;
};

/**
 * Semanas de la pauta vigente que se pueden comparar con lo planificado y si toca avisar. null si el nutricionista ha
 * quitado la comparación en la configuración
 */
export const useWeightTracking = () => {
  const isEnabled = useAppSelector((state) => state.config.defaults.compareWeight);
  const plans = useFetchEnergyPlans().data;
  const weeks = useExpectedWeights();

  return useMemo(() => {
    if (!isEnabled) return null;
    const plan = planInForce(plans ?? []);
    const planWeeks = plan ? comparableWeeks(weeks, plan.from) : [];
    const next = nextPlan(plans ?? []);
    // Con otra corrección ya guardada, que empezará en unos días, el aviso está atendido
    const isHandled = next !== undefined && next.correctionKcal !== plan?.correctionKcal;
    return { weeks: planWeeks, alertKg: isHandled ? null : weightAlert(planWeeks) };
  }, [isEnabled, plans, weeks]);
};
