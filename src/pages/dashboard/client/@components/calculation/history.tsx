import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { planInForce, sortPlans, type EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import {
  hintStyle,
  mutedTagStyle,
  sectionStyle,
  sectionTitleStyle,
  tagStyle,
} from "../../styles";
import { useFormat } from "../format";

const cellStyle = "whitespace-nowrap px-3 py-2 text-right tabular-nums";

/** Pautas guardadas, de más reciente a más antigua, con lo que salía al guardar cada una */
export const History = ({ plans }: { plans: EnergyPlan[] }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const current = planInForce(plans);
  const today = new FromDate().save();

  return (
    <section className={sectionStyle} aria-labelledby="calculation-history">
      <h2 id="calculation-history" className={sectionTitleStyle}>
        {t("data:clientPage.history.title")}
      </h2>
      {plans.length === 0 ? (
        <p className={hintStyle}>{t("data:clientPage.history.empty")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-text-muted">
                {(["from", "goal", "formula"] as const).map((key) => (
                  <th key={key} scope="col" className="px-3 py-1 text-left font-medium">
                    {t(`data:clientPage.history.${key}`)}
                  </th>
                ))}
                {(["weight", "basal", "factor", "adjustment", "base", "protein", "fat"] as const).map(
                  (key) => (
                    <th key={key} scope="col" className="px-3 py-1 text-right font-medium">
                      {t(`data:clientPage.history.${key}`)}
                    </th>
                  ),
                )}
                <th scope="col" className="px-3 py-1 text-left font-medium">
                  {t("data:clientPage.history.reason")}
                </th>
              </tr>
            </thead>
            <tbody>
              {sortPlans(plans).map((plan) => (
                <tr key={plan.id} className="border-t border-nutrition-green/15 text-text-body">
                  <td className="whitespace-nowrap px-3 py-2">
                    <span className="flex items-center gap-2">
                      {format.date(plan.from)}
                      {plan.id === current?.id && (
                        <span className={tagStyle}>{t("data:clientPage.history.inForce")}</span>
                      )}
                      {plan.from > today && (
                        <span className={mutedTagStyle}>{t("data:clientPage.history.scheduled")}</span>
                      )}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    {t(`data:clientPage.energy.goals.${plan.goal}`)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    {t(`data:clientPage.formula.names.${plan.formula}`)}
                  </td>
                  <td className={cellStyle}>
                    {plan.snapshot.weightKg === null ? "–" : format.number(plan.snapshot.weightKg, 1)}
                  </td>
                  <td className={cellStyle}>
                    {format.number(plan.snapshot.formulaKcal + plan.basalOffset)}
                    {plan.basalOffset !== 0 && (
                      <span className={hintStyle}> ({format.signed(plan.basalOffset)})</span>
                    )}
                  </td>
                  <td className={cellStyle}>
                    {plan.activityFactor === null ? "–" : format.number(plan.activityFactor, 2)}
                  </td>
                  <td className={cellStyle}>{format.signed(plan.adjustment ?? 0)}</td>
                  <td className={`${cellStyle} font-semibold text-text-title`}>
                    {format.number(plan.snapshot.baseKcal)}
                  </td>
                  <td className={cellStyle}>
                    {plan.proteinPerKg === null ? "–" : format.number(plan.proteinPerKg, 2)}
                  </td>
                  <td className={cellStyle}>
                    {plan.fatPerKg === null ? "–" : format.number(plan.fatPerKg, 2)}
                  </td>
                  <td className="min-w-40 px-3 py-2">{plan.reason || "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
