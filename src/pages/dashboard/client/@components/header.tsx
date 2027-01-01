import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import type { PerKgRange } from "@src/helpers/energy";
import {
  nextPlan,
  planInForce,
  useFetchEnergyPlans,
  type EnergyPlan,
} from "@src/services/tanstack/user/energyPlans";
import { useExpenditures } from "@src/services/tanstack/user/macros";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";
import { hintStyle } from "../styles";
import { useFormat } from "./format";

/** Nombre del cliente, su pauta vigente y la siguiente si ya está guardada, a la vista en todas las pestañas */
export const ClientHeader = () => {
  const { t } = useTranslation();
  const format = useFormat();
  const client = useFetchSingleUser().data;
  const plans = useFetchEnergyPlans().data;
  const plan = plans && planInForce(plans);
  const next = plans && nextPlan(plans);
  // La vigente, con el gasto de hoy; la siguiente, con el del día en que empieza
  const today = new FromDate().save();
  const expenditures = useExpenditures([...(plan ? [today] : []), ...(next ? [next.from] : [])]);

  const perKg = ({ min, max }: PerKgRange) =>
    min === null ? "–" : `${format.range(min, max ?? min, 1)} g/kg`;
  const baseKcal = ({ adjustment }: EnergyPlan, date: string) => {
    const expenditure = expenditures.get(date);
    return expenditure === undefined ? "–" : format.number(expenditure + adjustment);
  };

  const items = [
    ...(plan
      ? [
          [t("data:clientPage.plan.inForceSince"), format.date(plan.from)],
          [t("data:clientPage.energy.base"), `${baseKcal(plan, today)} kcal`],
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
              kcal: baseKcal(next, next.from),
            }),
          ],
        ]
      : []),
  ];

  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <h1 className="text-2xl font-bold text-text-title">{client?.name}</h1>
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
        // Mientras llegan, o si fallan, no se dice que no hay ninguna
        plans && <p className={hintStyle}>{t("data:clientPage.plan.none")}</p>
      )}
    </header>
  );
};
