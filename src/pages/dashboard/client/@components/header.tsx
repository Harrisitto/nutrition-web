import { useTranslation } from "react-i18next";
import { planInForce, useFetchEnergyPlans } from "@src/services/tanstack/user/energyPlans";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";
import { hintStyle } from "../styles";
import { useFormat } from "./format";

/** Nombre del cliente y su pauta vigente, a la vista en las tres pestañas */
export const ClientHeader = () => {
  const { t } = useTranslation();
  const format = useFormat();
  const client = useFetchSingleUser().data;
  const plan = planInForce(useFetchEnergyPlans().data ?? []);

  const perKg = (value: number | null) =>
    value === null ? "–" : `${format.number(value, 2)} g/kg`;

  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <h1 className="text-2xl font-bold text-text-title">{client?.name}</h1>
      {plan ? (
        <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {[
            [t("data:clientPage.plan.inForceSince"), format.date(plan.from)],
            [t("data:clientPage.energy.base"), `${format.number(plan.snapshot.baseKcal)} kcal`],
            [t("data:clientPage.macros.protein"), perKg(plan.proteinPerKg)],
            [t("data:clientPage.macros.fat"), perKg(plan.fatPerKg)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className={hintStyle}>{label}</dt>
              <dd className="font-semibold text-text-title">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className={hintStyle}>{t("data:clientPage.plan.none")}</p>
      )}
    </header>
  );
};
