import { useTranslation } from "react-i18next";
import type { EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import { useFormat } from "../format";
import { usePlanLabel } from "../../planLabel";

/** «Perder grasa, −250 kcal desde el 2/11/2026», o «Sin pauta» */
export const PlanName = ({ plan }: { plan: EnergyPlan | undefined }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const planLabel = usePlanLabel();
  return (
    <>
      <span className="font-semibold text-text-title">
        {plan ? planLabel(plan) : t("data:clientPage.measures.weight.noPlan")}
      </span>
      {plan && ` ${t("data:clientPage.measures.weight.since", { date: format.date(plan.from) })}`}
    </>
  );
};
