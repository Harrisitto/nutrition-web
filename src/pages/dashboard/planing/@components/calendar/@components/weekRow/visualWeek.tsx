import { useCallback, useMemo } from "react";
import { useFetchPlanning } from "@src/services/tanstack/user/planing";
import { setSelectedDay } from "@src/store/slices/config/store";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import DayCell from "./day";
import FromDate from "@src/helpers/dates";
import { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";

interface WeekRowVisualProps {
  days: FromDate[];
  isDragging?: boolean;
  isOver?: boolean;
}

export const WeekRowVisual = ({
  days,
  isDragging,
  isOver,
}: WeekRowVisualProps) => {
  const dispatch = useAppDispatch();
  const selectedDayStr = useAppSelector((state) => state.config.selectedDay);

  const planningQuery = useFetchPlanning({
    forDate: days[0],
  });

  const mealsQuery = useFetchPlaningMealsForDate({
    date: days[0],
  });

  // Mapa de datos de planificación O(1) incluyendo flags y el título del evento
  const planningMap = useMemo(() => {
    const map = new Map<
      string,
      {
        flags: { hasEvent: boolean; hasPlaning: boolean; hasTraining: boolean };
        eventTitle?: string;
      }
    >();

    const mealsMap = mealsQuery.createMap();
    const daysMap = new Map(planningQuery.data?.map((dayData) => [dayData.date, dayData]));

    // Los días de las dos consultas: al poner la primera comida de un día vacío, ese día aún no está en `planningQuery`
    new Set([...daysMap.keys(), ...mealsMap.keys()]).forEach((date) => {
      const dayData = daysMap.get(date);
      map.set(date, {
        flags: {
          hasEvent: !!dayData?.event,
          hasPlaning: !!mealsMap.get(date)?.length,
          hasTraining:
            !!dayData?.training_hc?.length || !!dayData?.training_kcal,
        },
        eventTitle: dayData?.event,
      });
    });

    return map;
    // También con las comidas: suelen llegar después que los días (al cargar o tras clonar una semana) y de
    // ellas sale el punto de planificación
  }, [planningQuery.data, mealsQuery.createMap]);

  // SET DE FECHAS SELECCIONADAS
  const selectedWeekSet = useMemo(() => {
    const selected = selectedDayStr ? new FromDate(selectedDayStr) : new FromDate().incrementDay(7);
    return new Set(selected.weekDays().map((day) => day.save()));
  }, [selectedDayStr]);

  const handleSelectDay = useCallback(
    (day: Date) => {
      dispatch(setSelectedDay(new FromDate(day).save()));
    },
    [dispatch],
  );

  return (
    <div
      className={`flex flex-row items-center justify-between rounded-xl transition-all ${
        isDragging
          ? "opacity-30 border-2 border-dashed border-nutrition-green"
          : ""
      } ${
        isOver
          ? "bg-nutrition-green/30 ring-2 ring-nutrition-green scale-[1.02]"
          : ""
      }`}
    >
      {days.map((day, index) => {
        const dateKey = day.save();
        const isToday = day.isToday();
        const isSelectedWeek = selectedWeekSet.has(dateKey);
        const dayPlanning = planningMap.get(dateKey);

        return (
          <DayCell
            key={dateKey || index}
            day={day}
            isToday={isToday}
            isSelectedWeek={isSelectedWeek}
            isFirstDay={index === 0}
            isLastDay={index === days.length - 1}
            dayFlags={dayPlanning?.flags}
            eventTitle={dayPlanning?.eventTitle}
            onSelect={handleSelectDay}
          />
        );
      })}
    </div>
  );
};
