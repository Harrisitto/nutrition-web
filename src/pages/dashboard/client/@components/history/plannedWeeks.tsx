import { useTranslation } from "react-i18next";
import { AnimationLoading } from "@src/components/global/Animations";
import FromDate from "@src/helpers/dates";
import type { Period } from "@src/helpers/period";
import { weeklyWeights } from "@src/helpers/weightTracking";
import type { EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import {
  MEASURE_IDS,
  useFetchUserMeasuresForDateRange,
} from "@src/services/tanstack/user/measures";
import { useFetchPlannedWeeks, type PlannedWeek } from "@src/services/tanstack/user/plannedWeeks";
import { hintStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import { useFormat } from "../format";
import { usePlanMarkers } from "../planMarkers";
import { TimelineChart } from "../timelineChart";

const cellStyle = "whitespace-nowrap px-3 py-2 text-right tabular-nums";

const MACROS = [
  { key: "hc", label: "carbs" },
  { key: "prot", label: "protein" },
  { key: "fat", label: "fat" },
] as const;

type FilledWeek = PlannedWeek & { perKg: NonNullable<PlannedWeek["perKg"]> };

const WeekTable = ({ weeks, period }: { weeks: PlannedWeek[]; period: Period }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const measures = useFetchUserMeasuresForDateRange({
    startDate: period.start.thisMonday(),
    endDate: period.end.thisSunday(),
    keepPrevious: true,
  }).data;
  const weights = new Map(
    weeklyWeights((measures ?? []).filter(({ measure_id }) => measure_id === MEASURE_IDS.weight)).map(
      (week) => [week.weekStart, week],
    ),
  );

  return (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full text-sm text-text-body">
        <thead>
          <tr className="text-xs text-text-muted">
            <th scope="col" className="px-3 py-1 text-left font-medium">
              {t("data:clientPage.history.weeks.week")}
            </th>
            {(["days", "hc", "prot", "fat", "weight", "weighIns"] as const).map((key) => (
              <th key={key} scope="col" className="px-3 py-1 text-right font-medium">
                {t(`data:clientPage.history.weeks.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...weeks].reverse().map(({ weekStart, plannedDays, perKg }) => {
            const weight = weights.get(weekStart);
            return (
              <tr key={weekStart} className="border-t border-nutrition-green/15">
                <th scope="row" className="whitespace-nowrap px-3 py-2 text-left font-normal">
                  {format.date(weekStart)}
                </th>
                <td className={cellStyle}>
                  {t("data:clientPage.history.weeks.daysOf", { count: plannedDays })}
                </td>
                {MACROS.map(({ key }) => (
                  <td key={key} className={`${cellStyle} font-semibold text-text-title`}>
                    {perKg ? format.fixed(perKg[key], 1) : "–"}
                  </td>
                ))}
                <td className={cellStyle}>{weight ? format.fixed(weight.weightKg, 2) : "–"}</td>
                <td className={cellStyle}>{weight?.weighIns ?? 0}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

/** Media diaria en g/kg de lo planificado cada semana: en gráficas y, plegado, semana a semana */
export const PlannedWeeks = ({ period, plans }: { period: Period; plans: EnergyPlan[] }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const { data: weeks, isError, isPlaceholderData } = useFetchPlannedWeeks(period);
  const start = period.start.thisMonday().save();
  const lastWeek = period.end.thisMonday().save();
  const markers = usePlanMarkers(plans, start, new FromDate(lastWeek).thisSunday().save());
  const filled = (weeks ?? []).filter((week): week is FilledWeek => week.perKg !== null);

  const content = () => {
    if (isError)
      return (
        <p className="text-sm text-red-700" role="alert">
          {t("data:clientPage.loadError")}
        </p>
      );
    if (!weeks)
      return (
        <div className="flex w-full justify-center py-10">
          <AnimationLoading size={80} />
        </div>
      );
    if (filled.length === 0)
      return <p className="text-sm text-text-muted">{t("data:clientPage.history.weeks.empty")}</p>;
    return (
      <div className={`transition-opacity ${isPlaceholderData ? "opacity-60" : ""}`}>
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
          {MACROS.map(({ key, label }) => {
            const name = t(`data:clientPage.macros.${label}`);
            const perKg = (value: number) => `${format.fixed(value, 1)} g/kg`;
            return (
              <div key={key} className="min-w-0">
                <h3 className="mb-1 text-sm font-semibold text-text-title">{name}</h3>
                <TimelineChart
                  title={name}
                  start={start}
                  end={lastWeek}
                  series={[
                    {
                      key,
                      label: name,
                      points: filled.map((week) => ({
                        date: week.weekStart,
                        value: week.perKg[key],
                      })),
                      endLabel: perKg(filled[filled.length - 1].perKg[key]),
                    },
                  ]}
                  markers={markers}
                  formatValue={perKg}
                  formatDate={(date) =>
                    t("data:clientPage.period.week", { date: format.date(date) })
                  }
                />
              </div>
            );
          })}
        </div>
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-semibold text-nutrition-green">
            {t("data:clientPage.history.weeks.open")}
          </summary>
          <WeekTable weeks={weeks} period={period} />
        </details>
      </div>
    );
  };

  return (
    <section className={sectionStyle} aria-labelledby="history-weeks">
      <div>
        <h2 id="history-weeks" className={sectionTitleStyle}>
          {t("data:clientPage.history.weeks.title")}
        </h2>
        <p className={hintStyle}>{t("data:clientPage.history.weeks.hint")}</p>
      </div>
      {content()}
    </section>
  );
};
