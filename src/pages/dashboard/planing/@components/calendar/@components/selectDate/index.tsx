import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useMonthsOfYear } from "@src/hooks/helpers/language";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

interface SelectDateHeaderProps {
  /** Mes y año que se enseñan (los decide el calendario a partir de las semanas a la vista) */
  month: number;
  year: number;
  /** Leyenda de colores, entre el mes y las flechas */
  legend: ReactNode;
  /** Las flechas mueven las semanas a la vista de una en una */
  onShiftWeeks: (weeks: number) => void;
  onSelectYear: (year: number) => void;
}

export const SelectDateHeader = ({ month, year, legend, onShiftWeeks, onSelectYear }: SelectDateHeaderProps) => {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();
  const monthsLabels = useMonthsOfYear();
  const [isYearOpen, setIsYearOpen] = useState(false);

  const yearListRef = useRef<HTMLDivElement>(null);

  const yearsOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = currentYear - 100; y <= currentYear + 10; y++) {
      years.push(y);
    }
    return years;
  }, [currentYear]);

  const handleSelectYear = useCallback(
    (yearNum: number) => {
      onSelectYear(yearNum);
      setIsYearOpen(false);
    },
    [onSelectYear],
  );

  useEffect(() => {
    if (isYearOpen && yearListRef.current) {
      const selectedEl = yearListRef.current.querySelector(
        "[data-selected='true']",
      );
      if (selectedEl) {
        selectedEl.scrollIntoView({ block: "center" });
      }
    }
  }, [isYearOpen]);

  return (
    <div className="flex w-full items-center justify-between gap-2 px-1">
      {/* Texto de Mes + Selector de Año */}
      <div className="flex items-center gap-1.5 text-base font-bold capitalize text-dark-green">
        <span>{monthsLabels[month]}</span>

        <div className="relative">
          <button
            type="button"
            onClick={() => setIsYearOpen((prev) => !prev)}
            className="flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-sm font-semibold text-dark-green transition hover:bg-light-green/20"
          >
            {year}
            <ChevronDown
              className={`h-3.5 w-3.5 text-dark-green/60 transition-transform ${
                isYearOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isYearOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setIsYearOpen(false)}
              />
              <div
                ref={yearListRef}
                className="absolute left-0 z-20 mt-1 max-h-52 w-28 overflow-y-auto rounded-xl border border-nutrition-green/20 bg-white p-1 shadow-lg"
              >
                {yearsOptions.map((option) => {
                  const isSelected = option === year;
                  return (
                    <button
                      key={option}
                      type="button"
                      data-selected={isSelected}
                      onClick={() => handleSelectYear(option)}
                      className={`flex w-full items-center justify-center rounded-lg py-1.5 text-xs transition ${
                        isSelected
                          ? "bg-nutrition-green/20 font-semibold text-dark-green"
                          : "text-dark-green/80 hover:bg-light-green/20"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {legend}

      {/* Flechas: una semana atrás o adelante */}
      <div className="flex items-center gap-1 rounded-xl border border-nutrition-green/20 bg-nutrition-green/5 p-1 backdrop-blur-xs">
        <button
          type="button"
          onClick={() => onShiftWeeks(-1)}
          aria-label={t("data:dashboardTable.calendar.prevWeek")}
          title={t("data:dashboardTable.calendar.prevWeek")}
          className="group relative flex h-7 w-7 items-center justify-center rounded-lg text-dark-green/70 transition-all hover:bg-white hover:text-dark-green hover:shadow-xs active:scale-95"
        >
          <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
        </button>

        <div className="h-3.5 w-px bg-nutrition-green/20" />

        <button
          type="button"
          onClick={() => onShiftWeeks(1)}
          aria-label={t("data:dashboardTable.calendar.nextWeek")}
          title={t("data:dashboardTable.calendar.nextWeek")}
          className="group relative flex h-7 w-7 items-center justify-center rounded-lg text-dark-green/70 transition-all hover:bg-white hover:text-dark-green hover:shadow-xs active:scale-95"
        >
          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
};
