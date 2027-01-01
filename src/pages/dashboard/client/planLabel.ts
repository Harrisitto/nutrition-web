import { useTranslation } from "react-i18next";
import { goalOf } from "@src/helpers/energy";
import type { EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import { useFormat } from "./@components/format";

/** «Perder grasa, −250 kcal» */
export const usePlanLabel = () => {
  const { t } = useTranslation();
  const format = useFormat();
  return ({ adjustment }: Pick<EnergyPlan, "adjustment">) => {
    const goal = t(`data:clientPage.energy.goals.${goalOf(adjustment)}`);
    return adjustment === 0
      ? goal
      : t("data:clientPage.plan.label", { goal, kcal: format.signed(adjustment) });
  };
};
