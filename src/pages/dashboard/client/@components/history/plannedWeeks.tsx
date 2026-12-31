import { useTranslation } from "react-i18next";
import { AnimationLoading } from "@src/components/global/Animations";
import FromDate from "@src/helpers/dates";
import type { Period } from "@src/helpers/period";
import type { EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import { useFetchPlannedWeeks, type PlannedWeek } from "@src/services/tanstack/user/plannedWeeks";
import { hintStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import { useFormat } from "../format";
import { usePlanMarkers } from "../planMarkers";
import { TimelineChart } from "../timelineChart";
import { MACROS } from "./macros";

type FilledWeek = PlannedWeek & { perKg: NonNullable<PlannedWeek["perKg"]> };

/** Media diaria en g/kg de lo planificado cada semana, una gráfica por macro */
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
