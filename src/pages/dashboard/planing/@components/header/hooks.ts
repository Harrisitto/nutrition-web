import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { ALGORITHMS } from "@src/helpers/energy";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { usePlanLabel } from "@src/pages/dashboard/client/planLabel";
import { basalOptions, useEnergyAlgorithms } from "@src/services/tanstack/data/energyAlgorithms";
import { planInForce, useFetchEnergyPlans } from "@src/services/tanstack/user/energyPlans";
import { useFetchBodyData, useFetchUserWeightForDateRange } from "@src/services/tanstack/user/info";

/** Peso de la semana de hoy, no de la seleccionada en el calendario */
export const useThisWeekWeight = () => {
  const today = new FromDate();
  return useFetchUserWeightForDateRange({ startDate: today.thisMonday(), endDate: today.thisSunday() });
};

type EnergyItem = { key: string; label: string; value: string; hint: string };

/**
 * De dónde sale lo que gasta sin el entreno esta semana, ya escrito y con lo que explica cada dato al pasar el ratón: el
 * basal, con la fórmula de su pauta, y el factor de actividad, o el gasto si es fijo. Detrás, el objetivo de la pauta. Sin
 * pauta, la fórmula es la que usa la base. Ninguno mientras llegan
 */
export const useEnergyItems = (): EnergyItem[] => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  const planLabel = usePlanLabel();
  const plans = useFetchEnergyPlans().data;
  const body = useFetchBodyData().data;
  const algorithms = useEnergyAlgorithms().data;

  const plan = plans && planInForce(plans);
  const algorithm = algorithms?.find(({ key }) => key === (plan?.algorithm ?? ALGORITHMS.default));
  const basal = useQuery(basalOptions(plans && algorithm, body)).data;
  if (!plans || !body || !algorithm) return [];

  const kcal = (value: number) => `${Math.round(value).toLocaleString(language)} ${t("data:macronutrients.kcal")}`;
  const factor = body.activity_factor.toLocaleString(language, { maximumFractionDigits: 2 });
  const source: EnergyItem[] =
    plan?.fixedKcal != null
      ? [
          {
            key: "expenditure",
            label: t("data:dashboardTable.userInfo.expenditure"),
            value: kcal(plan.fixedKcal),
            hint: t("data:dashboardTable.userInfo.expenditureHint"),
          },
        ]
      : [
          {
            key: "basal",
            label: t("data:dashboardTable.userInfo.basal"),
            value: basal == null ? "—" : kcal(basal),
            hint: t("data:dashboardTable.userInfo.basalHint", { formula: algorithm.name }),
          },
          {
            key: "factor",
            label: t("data:dashboardTable.userInfo.activityFactor"),
            value: body.is_default_factor
              ? `${factor} (${t("data:dashboardTable.userInfo.defaultValue")})`
              : factor,
            hint: body.is_default_factor
              ? t("data:dashboardTable.userInfo.activityFactorDefaultHint", { value: factor })
              : t("data:dashboardTable.userInfo.activityFactorHint"),
          },
        ];
  if (!plan) return source;
  return [
    ...source,
    {
      key: "plan",
      label: t("data:dashboardTable.userInfo.plan"),
      value: planLabel(plan),
      hint: t("data:dashboardTable.userInfo.planHint", {
        date: new FromDate(plan.from).toLocaleDateString(language),
      }),
    },
  ];
};
