import { useTranslation } from "react-i18next";
import { History } from "lucide-react";
import { primaryButtonStyle } from "@src/components/styles";
import { energyFromBasal, type PerKgRange } from "@src/helpers/energy";
import {
  nextPlan,
  planInForce,
  useFetchEnergyPlans,
  type EnergyPlan,
} from "@src/services/tanstack/user/energyPlans";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";
import { hintStyle, secondaryButtonStyle } from "../styles";
import { useFormat } from "./format";

/** Nombre del cliente, su pauta vigente, la siguiente si ya está guardada y el Historial, a la vista en todas las pestañas */
export const ClientHeader = ({
  isHistoryOpen,
  onToggleHistory,
}: {
  isHistoryOpen: boolean;
  onToggleHistory: () => void;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const client = useFetchSingleUser().data;
  const plans = useFetchEnergyPlans().data ?? [];
  const plan = planInForce(plans);
  const next = nextPlan(plans);

  const perKg = ({ min, max }: PerKgRange) =>
    min === null ? "–" : `${format.range(min, max ?? min, 1)} g/kg`;
  const baseKcal = (of: EnergyPlan) => format.number(energyFromBasal(of, of.basalKcal).baseKcal ?? 0);

  const items = [
    ...(plan
      ? [
          [t("data:clientPage.plan.inForceSince"), format.date(plan.from)],
          [t("data:clientPage.energy.base"), `${baseKcal(plan)} kcal`],
          [t("data:clientPage.macros.protein"), perKg(plan.protein)],
          [t("data:clientPage.macros.fat"), perKg(plan.fat)],
        ]
      : []),
    ...(next
      ? [
          [
            t("data:clientPage.plan.next"),
            t("data:clientPage.plan.nextValue", {
              date: format.date(next.from),
              kcal: baseKcal(next),
            }),
          ],
        ]
      : []),
  ];

  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <h1 className="text-2xl font-bold text-text-title">{client?.name}</h1>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        {items.length > 0 ? (
          <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {items.map(([label, value]) => (
              <div key={label}>
                <dt className={hintStyle}>{label}</dt>
                <dd className="font-semibold text-text-title">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className={hintStyle}>{t("data:clientPage.plan.none")}</p>
        )}
        <button
          type="button"
          aria-pressed={isHistoryOpen}
          onClick={onToggleHistory}
          className={isHistoryOpen ? primaryButtonStyle : secondaryButtonStyle}
        >
          <History className="h-4 w-4" />
          {t(`data:clientPage.history.${isHistoryOpen ? "close" : "open"}`)}
        </button>
      </div>
    </header>
  );
};
