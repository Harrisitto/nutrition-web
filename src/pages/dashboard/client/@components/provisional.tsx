import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { useFetchBmr } from "@src/services/tanstack/user/info";
import { useFormat } from "./format";

/** PROVISIONAL, mientras la pauta no se guarde en la base de datos ni la use la planificación */
export const ProvisionalNotice = () => {
  const { t } = useTranslation();
  const format = useFormat();
  const today = new FromDate();
  const current = useFetchBmr({ startDate: today.thisMonday(), endDate: today.thisSunday() }).data;

  return (
    <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900">
      {t("data:clientPage.provisional")}
      {current != null &&
        ` ${t("data:clientPage.provisionalCurrent", { kcal: format.number(current) })}`}
    </p>
  );
};
