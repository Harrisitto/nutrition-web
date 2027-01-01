import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { ALGORITHMS, goalOf } from "@src/helpers/energy";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { basalOptions, useEnergyAlgorithms } from "@src/services/tanstack/data/energyAlgorithms";
import { planInForce, useFetchEnergyPlans } from "@src/services/tanstack/user/energyPlans";
import { useFetchBodyData, useFetchUserWeightForDateRange } from "@src/services/tanstack/user/info";
import { useExpenditures } from "@src/services/tanstack/user/macros";

/** Peso de la semana de hoy, no de la seleccionada en el calendario */
export const useThisWeekWeight = () => {
  const today = new FromDate();
  return useFetchUserWeightForDateRange({ startDate: today.thisMonday(), endDate: today.thisSunday() });
};

type EnergyItem = {
  key: string;
  label: string;
  value: string;
  hint: string;
  /** De dónde sale la base del día: solo se ve al desplegar los datos */
  isDetail?: boolean;
};

/**
 * Lo que le toca comer hoy sin contar el entreno (la base del día) y el objetivo de su pauta, ya escrito y con lo que explica
 * cada dato al pasar el ratón. Como detalle, de dónde sale: el basal, con la fórmula de su pauta, y el factor de actividad, o el
 * gasto si es fijo. El factor por defecto no es un detalle: avisa de que la base puede no ser la suya. Sin pauta, la fórmula
 * es la que usa la base de datos. Ninguno mientras llegan
 */
export const useEnergyItems = (): EnergyItem[] => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  const plans = useFetchEnergyPlans().data;
  const body = useFetchBodyData().data;
  const algorithms = useEnergyAlgorithms().data;
  const today = new FromDate().save();
  const expenditure = useExpenditures([today]).get(today);

  const plan = plans && planInForce(plans);
  const algorithm = algorithms?.find(({ key }) => key === (plan?.algorithm ?? ALGORITHMS.default));
  const basal = useQuery(basalOptions(plans && algorithm, body)).data;
  if (!plans || !body || !algorithm) return [];

  const number = (value: number) => Math.round(value).toLocaleString(language);
  const kcal = (value: number) => `${number(value)} ${t("data:macronutrients.kcal")}`;
  const factor = body.activity_factor.toLocaleString(language, { maximumFractionDigits: 2 });
  const source: EnergyItem[] =
    plan?.fixedKcal != null
      ? [
          {
            key: "expenditure",
            label: t("data:dashboardTable.userInfo.expenditure"),
            value: kcal(plan.fixedKcal),
            hint: t("data:dashboardTable.userInfo.expenditureHint"),
            isDetail: true,
          },
        ]
      : [
          {
            key: "basal",
            label: t("data:dashboardTable.userInfo.basal"),
            value: basal == null ? "—" : kcal(basal),
            hint: t("data:dashboardTable.userInfo.basalHint", { formula: algorithm.name }),
            isDetail: true,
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
            isDetail: !body.is_default_factor,
          },
        ];
  const adjustment = plan?.adjustment ?? 0;
  // Con la cuenta al lado: si no, no se sabe si el ajuste ya está dentro
  const baseValue = (spent: number) =>
    adjustment === 0
      ? kcal(spent)
      : `${kcal(spent + adjustment)} (${number(spent)} ${adjustment < 0 ? "−" : "+"} ${number(Math.abs(adjustment))})`;
  const base: EnergyItem = {
    key: "base",
    label: t("data:clientPage.energy.base"),
    value: expenditure === undefined ? "—" : baseValue(expenditure),
    hint: t(`data:dashboardTable.userInfo.${plan ? "baseHint" : "baseNoPlanHint"}`),
  };
  if (!plan) return [...source, base];
  return [
    ...source,
    base,
    {
      key: "plan",
      label: t("data:dashboardTable.userInfo.plan"),
      value: t(`data:clientPage.energy.goals.${goalOf(adjustment)}`),
      hint: t("data:dashboardTable.userInfo.planHint", {
        date: new FromDate(plan.from).toLocaleDateString(language),
      }),
    },
  ];
};
