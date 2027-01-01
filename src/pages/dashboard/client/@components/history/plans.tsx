import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react";
import { deleteButtonStyle } from "@src/components/styles";
import { goalOf, type PerKgRange } from "@src/helpers/energy";
import { useEnergyAlgorithms } from "@src/services/tanstack/data/energyAlgorithms";
import {
  canDelete,
  hasStarted,
  planInForce,
  sortPlans,
  useDeleteEnergyPlan,
  type EnergyPlan,
} from "@src/services/tanstack/user/energyPlans";
import { useExpenditures } from "@src/services/tanstack/user/macros";
import { useNotification } from "@src/store/slices/notification/hook";
import {
  hintStyle,
  mutedTagStyle,
  sectionStyle,
  sectionTitleStyle,
  tagStyle,
} from "../../styles";
import { useFormat } from "../format";

const cellStyle = "whitespace-nowrap px-3 py-2 text-right tabular-nums";

/**
 * Pautas guardadas, de más reciente a más antigua, con la base del día en que empezó cada una. Se pueden borrar hasta ese
 * día
 */
export const Plans = ({ plans }: { plans: EnergyPlan[] }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const current = planInForce(plans);
  const algorithms = useEnergyAlgorithms().data ?? [];
  const expenditures = useExpenditures(plans.map(({ from }) => from));
  const deletePlan = useDeleteEnergyPlan();
  const { addMutationError } = useNotification();

  const remove = (plan: EnergyPlan) => {
    const message = t("data:clientPage.history.deleteConfirm", { date: format.date(plan.from) });
    if (window.confirm(message)) deletePlan.mutate(plan.from, { onError: addMutationError });
  };

  const baseKcal = ({ from, adjustment }: EnergyPlan) => {
    const expenditure = expenditures.get(from);
    return expenditure === undefined ? "–" : format.number(expenditure + adjustment);
  };
  const perKg = ({ min, max }: PerKgRange) => (min === null ? "–" : format.range(min, max ?? min, 1));

  return (
    <section className={sectionStyle} aria-labelledby="history-plans">
      <h2 id="history-plans" className={sectionTitleStyle}>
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
                {(["correction", "adjustment", "base", "protein", "fat"] as const).map((key) => (
                  <th key={key} scope="col" className="px-3 py-1 text-right font-medium">
                    {t(`data:clientPage.history.${key}`)}
                  </th>
                ))}
                <th scope="col" className="px-3 py-1 text-left font-medium">
                  {t("data:clientPage.history.reason")}
                </th>
                <th />
              </tr>
            </thead>
            <tbody>
              {sortPlans(plans).map((plan) => (
                <tr key={plan.from} className="border-t border-nutrition-green/15 text-text-body">
                  <td className="whitespace-nowrap px-3 py-2">
                    <span className="flex items-center gap-2">
                      {format.date(plan.from)}
                      {plan.from === current?.from && (
                        <span className={tagStyle}>{t("data:clientPage.history.inForce")}</span>
                      )}
                      {!hasStarted(plan) && (
                        <span className={mutedTagStyle}>{t("data:clientPage.history.scheduled")}</span>
                      )}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    {t(`data:clientPage.energy.goals.${goalOf(plan.adjustment)}`)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    {algorithms.find(({ key }) => key === plan.algorithm)?.name}
                  </td>
                  <td className={cellStyle}>{format.signed(plan.correctionKcal)}</td>
                  <td className={cellStyle}>{format.signed(plan.adjustment)}</td>
                  <td className={`${cellStyle} font-semibold text-text-title`}>
                    {baseKcal(plan)}
                  </td>
                  <td className={cellStyle}>{perKg(plan.protein)}</td>
                  <td className={cellStyle}>{perKg(plan.fat)}</td>
                  <td className="min-w-40 px-3 py-2">{plan.reason || "–"}</td>
                  <td className="px-1 text-right">
                    {canDelete(plan) && (
                      <button
                        type="button"
                        className={deleteButtonStyle}
                        disabled={deletePlan.isPending}
                        onClick={() => remove(plan)}
                        aria-label={t("data:clientPage.history.delete")}
                        title={t("data:clientPage.history.delete")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
