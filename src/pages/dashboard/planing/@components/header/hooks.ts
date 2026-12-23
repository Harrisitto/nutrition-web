import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { useFetchBmrBreakdown, useFetchUserWeightForDateRange } from "@src/services/tanstack/user/info";

/** Peso de la semana actual (la de hoy, no la seleccionada en el calendario) */
export const useThisWeekWeight = () => {
  const date = new FromDate();
  return useFetchUserWeightForDateRange({
    startDate: date.thisMonday(),
    endDate: date.thisSunday(),
  });
};

/** Basal sin el factor y factor de actividad de la semana actual, la misma que el peso */
export const useThisWeekBasal = () => {
  const date = new FromDate();
  return useFetchBmrBreakdown({
    startDate: date.thisMonday(),
    endDate: date.thisSunday(),
  });
};

/** El basal y el factor de la semana actual ya escritos, con lo que explica cada uno al pasar el ratón */
export const useBasalTexts = () => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  const data = useThisWeekBasal().data;
  if (!data) return null;

  const factor = data.factor.toLocaleString(language, { maximumFractionDigits: 2 });
  return {
    basal:
      data.basal === null
        ? "—"
        : `${Math.round(data.basal).toLocaleString(language)} ${t("data:macronutrients.kcal")}`,
    basalHint: t("data:dashboardTable.userInfo.basalHint"),
    factor: data.isDefaultFactor ? `${factor} (${t("data:dashboardTable.userInfo.defaultValue")})` : factor,
    factorHint: data.isDefaultFactor
      ? t("data:dashboardTable.userInfo.activityFactorDefaultHint", { value: factor })
      : t("data:dashboardTable.userInfo.activityFactorHint"),
  };
};
