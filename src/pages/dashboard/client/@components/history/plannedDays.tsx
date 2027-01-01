import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Period } from "@src/helpers/period";
import { weeklyWeights } from "@src/helpers/weightTracking";
import type { EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import { useMeasureIds } from "@src/services/tanstack/data/catalogIds";
import { useFetchUserMeasuresForDateRange } from "@src/services/tanstack/user/measures";
import { useFetchPlannedWeeks } from "@src/services/tanstack/user/plannedWeeks";
import { hintStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import { WeekDetail } from "./weekDetail";
import { WeeksCalendar } from "./weeksCalendar";

/** Calendario de lo planificado y, al lado, la semana que se toca. Sin nada planificado no sale */
export const PlannedDays = ({ period, plans }: { period: Period; plans: EnergyPlan[] }) => {
  const { t } = useTranslation();
  const [touched, setTouched] = useState<string | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const { data, isError, isPlaceholderData } = useFetchPlannedWeeks(period);
  const weightId = useMeasureIds().data?.weight;
  const measures = useFetchUserMeasuresForDateRange({
    startDate: period.start.thisMonday(),
    endDate: period.end.thisSunday(),
    keepPrevious: true,
  }).data;

  // Desde la primera semana con algo planificado: antes solo habría filas vacías
  const firstPlanned = (data ?? []).findIndex(({ perKg }) => perKg !== null);
  const weeks = firstPlanned === -1 ? [] : (data ?? []).slice(firstPlanned);
  // Hasta que se toca una, o si la que se tocó ya no está en estas fechas, la última con algo planificado
  const selected =
    weeks.find(({ weekStart }) => weekStart === touched) ??
    weeks.filter(({ perKg }) => perKg !== null).at(-1);
  if (isError || !selected) return null;

  const weights = new Map(
    weeklyWeights(
      (measures ?? []).filter(({ measure_id }) => measure_id === weightId),
    ).map(({ weekStart, weightKg }) => [weekStart, weightKg]),
  );

  const touch = (weekStart: string) => {
    setTouched(weekStart);
    // En pantallas estrechas el detalle queda debajo del calendario. Si ya se ve entero, no se mueve nada
    detailRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  return (
    <section className={sectionStyle} aria-labelledby="history-days">
      <div>
        <h2 id="history-days" className={sectionTitleStyle}>
          {t("data:clientPage.history.days.title")}
        </h2>
        <p className={hintStyle}>{t("data:clientPage.history.days.hint")}</p>
      </div>

      <div
        className={`grid grid-cols-1 items-start gap-6 transition-opacity xl:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] ${
          isPlaceholderData ? "opacity-60" : ""
        }`}
      >
        <WeeksCalendar
          weeks={weeks}
          plans={plans}
          selected={selected.weekStart}
          onSelect={touch}
        />
        <div ref={detailRef} className="scroll-my-4">
          <WeekDetail
            weeks={weeks}
            plans={plans}
            weights={weights}
            selected={selected.weekStart}
            onSelect={setTouched}
          />
        </div>
      </div>
    </section>
  );
};
