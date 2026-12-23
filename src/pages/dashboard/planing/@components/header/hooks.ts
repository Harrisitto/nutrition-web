import FromDate from "@src/helpers/dates";
import { useFetchUserWeightForDateRange } from "@src/services/tanstack/user/info";

/** Peso de la semana actual (la de hoy, no la seleccionada en el calendario) */
export const useThisWeekWeight = () => {
  const date = new FromDate();
  return useFetchUserWeightForDateRange({
    startDate: date.thisMonday(),
    endDate: date.thisSunday(),
  });
};
