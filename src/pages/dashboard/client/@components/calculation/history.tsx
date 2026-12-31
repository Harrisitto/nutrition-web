import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react";
import { deleteButtonStyle } from "@src/components/styles";
import { energyFromBasal, type PerKgRange } from "@src/helpers/energy";
import {
  canDelete,
  hasStarted,
  planInForce,
  sortPlans,
  useDeleteEnergyPlan,
  type EnergyPlan,
} from "@src/services/tanstack/user/energyPlans";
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
 * Pautas guardadas, de más reciente a más antigua, con lo que salía al guardar cada una. Se pueden borrar hasta el día en
 * que empiezan
 */
export const History = ({ plans }: { plans: EnergyPlan[] }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const current = planInForce(plans);
  const deletePlan = useDeleteEnergyPlan();
  const { addMutationError } = useNotification();

  const remove = (plan: EnergyPlan) => {
    const message = t("data:clientPage.history.deleteConfirm", { date: format.date(plan.from) });
    if (window.confirm(message)) deletePlan.mutate(plan.from, { onError: addMutationError });
  };

  const perKg = ({ min, max }: PerKgRange) => (min === null ? "–" : format.range(min, max ?? min, 1));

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
                {(
                  [
                    "weight",
                    "basal",
                    "factor",
                    "correction",
                    "adjustment",
                    "base",
                    "protein",
                    "fat",
                  ] as const
                ).map((key) => (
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
                    {t(`data:clientPage.energy.goals.${plan.goal}`)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    {t(`data:clientPage.formula.names.${plan.formula}`)}
                  </td>
                  <td className={cellStyle}>
                    {plan.weightKg === null ? "–" : format.number(plan.weightKg, 1)}
                  </td>
                  <td className={cellStyle}>{format.number(plan.basalKcal)}</td>
                  <td className={cellStyle}>
                    {plan.activityFactor === null ? "–" : format.number(plan.activityFactor, 2)}
                  </td>
                  <td className={cellStyle}>{format.signed(plan.correctionKcal)}</td>
                  <td className={cellStyle}>{format.signed(plan.adjustment)}</td>
                  <td className={`${cellStyle} font-semibold text-text-title`}>
                    {format.number(energyFromBasal(plan, plan.basalKcal).baseKcal ?? 0)}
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
