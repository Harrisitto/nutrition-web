import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { useAppSelector } from "@src/store/store";

/** Esquina de la tabla: a cuántas semanas de la de hoy está la que se ve («+1 semana», «-2 semanas» o «Esta semana») */
const WeekOffset = () => {
  const { t } = useTranslation();
  const weeks = new FromDate(useAppSelector((state) => state.config.selectedDay)).weeksFromToday();
  if (weeks === 0) return t("data:dashboardTable.presetDay.thisWeek");

  return t("data:dashboardTable.presetDay.weekOffset", {
    // El plural sin el signo; el número, con él
    count: Math.abs(weeks),
    offset: weeks > 0 ? `+${weeks}` : weeks,
  });
};

export default WeekOffset;
