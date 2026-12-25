import FromDate from "@src/helpers/dates";
import { useAppSelector } from "@src/store/store";

/** Rango pedido, como se guarda en la base de datos; lo que no se dé, de la semana del día seleccionado */
export const useWeekRange = (startDate?: FromDate, endDate?: FromDate) => {
  const selectedDay = useAppSelector((state) => state.config.selectedDay);
  const week = new FromDate(selectedDay).weekRange();
  return { start: startDate?.save() ?? week.start, end: endDate?.save() ?? week.end };
};
