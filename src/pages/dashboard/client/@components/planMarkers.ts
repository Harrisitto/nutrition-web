import { plansBetween, type EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import { usePlanLabel } from "../planLabel";
import type { TimelineMarker } from "./timelineChart";

/** Una línea en el inicio de cada pauta. La que ya valía al empezar la gráfica va en el borde */
export const usePlanMarkers = (plans: EnergyPlan[], start: string, end: string): TimelineMarker[] => {
  const planLabel = usePlanLabel();
  return plansBetween(plans, start, end).map((plan) => ({
    date: plan.from < start ? start : plan.from,
    label: planLabel(plan),
  }));
};
