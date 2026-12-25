import { useEffect, useMemo, useState } from "react";
import { useAppSelector } from "@src/store/store";
import { useTranslation } from "react-i18next";
import { useDaysOfWeek } from "@src/hooks/helpers/language";
import { SelectDateHeader } from "./@components/selectDate";
import { CalendarView } from "./@components/weekRow";
import FromDate from "@src/helpers/dates";

// Semanas a la vista: la anterior a la seleccionada, la seleccionada y las dos siguientes
const RANGE_WEEKS = 4;
const WEEKS_BEFORE = 1;

/** Leyenda de los colores, sin texto: cada punto dice lo que es al pasar el ratón */
const CalendarLegend = () => {
  const { t } = useTranslation();
  const items = [
    { label: "data:dashboardTable.calendar.selectedWeek", mark: "h-2 w-3 rounded-xs bg-nutrition-green/35" },
    { label: "data:dashboardTable.calendar.event", mark: "size-2 rounded-full bg-orange-500" },
    { label: "data:dashboardTable.calendar.planing", mark: "size-2 rounded-full bg-cyan-500" },
    { label: "data:dashboardTable.calendar.training", mark: "size-2 rounded-full bg-violet-500" },
  ];
  return (
    <div className="flex items-center gap-1">
      {items.map(({ label, mark }) => (
        <span
          key={label}
          role="img"
          aria-label={t(label)}
          title={t(label)}
          className="flex size-4 cursor-help items-center justify-center"
        >
          <span className={mark} />
        </span>
      ))}
    </div>
  );
};

export const SelectDateCalendar = () => {
  const selectedDayStr = useAppSelector((state) => state.config.selectedDay);
  const weekdays = useDaysOfWeek();

  const selectedMonday = useMemo(() => new FromDate(selectedDayStr).thisMonday(), [selectedDayStr]);

  // Lunes de la primera fila. Pulsar otra semana de las que se ven no lo mueve, para que el calendario no se desplace
  // bajo el ratón; solo se recoloca si la semana seleccionada cambia y queda fuera
  const [firstMonday, setFirstMonday] = useState(() => selectedMonday.incrementDay(-7 * WEEKS_BEFORE));

  useEffect(() => {
    setFirstMonday((prev) => {
      // Los dos son lunes: la división es exacta
      const offset = prev.daysUntil(selectedMonday) / 7;
      return offset >= 0 && offset < RANGE_WEEKS ? prev : selectedMonday.incrementDay(-7 * WEEKS_BEFORE);
    });
  }, [selectedMonday]);

  const calendarGrid = useMemo(
    () =>
      Array.from({ length: RANGE_WEEKS }, (_, week) => firstMonday.incrementDay(week * 7).weekDays()),
    [firstMonday],
  );

  // El mes y el año de la cabecera son los del jueves de la segunda fila (al entrar, la semana seleccionada)
  const anchor = firstMonday.incrementDay(7 * WEEKS_BEFORE + 3);

  return (
    <div className="mt-3 w-fit max-w-full flex-none rounded-2xl border border-nutrition-green/20 bg-white px-4 py-3 shadow-sm">
      <div className="flex flex-col items-center justify-between px-1">
        <SelectDateHeader
          month={anchor.getMonth()}
          year={anchor.getFullYear()}
          legend={<CalendarLegend />}
          onShiftWeeks={(weeks) => setFirstMonday((prev) => prev.incrementDay(7 * weeks))}
          onSelectYear={(year) =>
            setFirstMonday((prev) => {
              const moved = new FromDate(prev);
              moved.setFullYear(prev.getFullYear() + year - anchor.getFullYear());
              return moved.thisMonday();
            })
          }
        />
        {/* Días de la semana */}
        <div className="mb-1 mt-3 grid grid-cols-7 text-center">
          {weekdays.map((day) => (
            <span key={day} className="w-9 text-xs font-semibold text-dark-green/60">
              {day.slice(0, 3)}
            </span>
          ))}
        </div>
        {/* Grid del Calendario */}
        <CalendarView weeksGrid={calendarGrid} />
      </div>
    </div>
  );
};
