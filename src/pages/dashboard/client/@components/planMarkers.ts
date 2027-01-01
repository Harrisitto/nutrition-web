import { useTranslation } from "react-i18next";
import { plansBetween, type EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import { useFormat } from "./format";
import type { TimelineMarker } from "./timelineChart";

/** «Perder grasa, −250 kcal» */
export const usePlanLabel = () => {
  const { t } = useTranslation();
  const format = useFormat();
  return ({ goal, adjustment }: EnergyPlan) => {
    const name = t(`data:clientPage.energy.goals.${goal}`);
    return adjustment === 0
      ? name
      : t("data:clientPage.plan.label", { goal: name, kcal: format.signed(adjustment) });
  };
};

/** Una línea en el inicio de cada pauta. La que ya valía al empezar la gráfica va en el borde */
export const usePlanMarkers = (plans: EnergyPlan[], start: string, end: string): TimelineMarker[] => {
  const planLabel = usePlanLabel();
  return plansBetween(plans, start, end).map((plan) => ({
    date: plan.from < start ? start : plan.from,
    label: planLabel(plan),
  }));
};
