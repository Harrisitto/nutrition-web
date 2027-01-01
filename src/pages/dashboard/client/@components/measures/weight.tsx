import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { summarizeWeights, weeklyWeights, type WeightWeek } from "@src/helpers/weightTracking";
import { planAt, planUntil, type EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import { hintStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import { useFormat } from "../format";
import { usePlanLabel } from "../../planLabel";
import { TimelineChart, type TimelineMarker, type TimelineSeries } from "../timelineChart";
import { useExpectedWeights } from "../weightTracking";

const cellStyle = "whitespace-nowrap px-3 py-2 text-right tabular-nums";

type WeighIn = { date: string; value: number };

/** El esperado empieza de nuevo con cada pauta: una línea por pauta, para que no se unan */
const expectedByPlan = (weeks: WeightWeek[], plans: EnergyPlan[]) => {
  const byPlan = new Map<string, { date: string; value: number }[]>();
  weeks.forEach(({ weekStart, expectedKg }) => {
    if (expectedKg === null) return;
    const from = planAt(plans, weekStart)?.from ?? "";
    byPlan.set(from, [...(byPlan.get(from) ?? []), { date: weekStart, value: expectedKg }]);
  });
  return [...byPlan];
};

const Legend = () => {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-text-body">
      {(["actual", "expected"] as const).map((key) => (
        <li key={key} className="flex items-center gap-2">
          <span
            aria-hidden
            className={`w-7 border-t-2 ${key === "actual" ? "border-nutrition-green" : "border-dashed border-text-muted"}`}
          />
          {t(`data:clientPage.measures.weight.legend.${key}`)}
        </li>
      ))}
    </ul>
  );
};

/** Cómo ha ido el peso con cada pauta, de la más reciente a la más antigua */
const PlanSummary = ({
  weighIns,
  plans,
  shownPlans,
  start,
  end,
}: {
  weighIns: WeighIn[];
  plans: EnergyPlan[];
  shownPlans: EnergyPlan[];
  start: string;
  end: string;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const planLabel = usePlanLabel();
  const weights = weeklyWeights(weighIns);
  const kg = (value: number | null) => (value === null ? "–" : `${format.fixed(value, 2)} kg`);

  const tomorrow = new FromDate().incrementDay(1).save();
  const afterEnd = new FromDate(end).incrementDay(1).save();
  const beforePlans = {
    from: start,
    label: t("data:clientPage.measures.weight.noPlan"),
    summary: summarizeWeights(
      weights,
      start,
      [shownPlans[0]?.from ?? tomorrow, afterEnd, tomorrow].sort()[0],
    ),
  };
  const rows = [
    ...(beforePlans.summary.weeksWithWeight > 0 && start < (shownPlans[0]?.from ?? tomorrow)
      ? [beforePlans]
      : []),
    ...shownPlans.map((plan) => ({
      from: plan.from,
      label: planLabel(plan),
      summary: summarizeWeights(weights, plan.from, planUntil(plans, plan)),
    })),
  ].reverse();
  if (rows.length === 0) return null;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-text-body">
        <thead>
          <tr className="text-xs text-text-muted">
            <th scope="col" className="px-3 py-1 text-left font-medium">
              {t("data:clientPage.measures.weight.plan")}
            </th>
            {(["first", "last", "change", "rate", "weeks"] as const).map((key) => (
              <th key={key} scope="col" className="px-3 py-1 text-right font-medium">
                {t(`data:clientPage.measures.weight.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ from, label, summary: { firstKg, lastKg, perWeekKg, ...summary } }) => (
            <tr key={from} className="border-t border-nutrition-green/15">
              <th scope="row" className="whitespace-nowrap px-3 py-2 text-left font-normal">
                {label}{" "}
                <span className={hintStyle}>
                  {t("data:clientPage.measures.weight.since", { date: format.date(from) })}
                </span>
              </th>
              <td className={cellStyle}>{kg(firstKg)}</td>
              <td className={cellStyle}>{kg(lastKg)}</td>
              <td className={`${cellStyle} font-semibold text-text-title`}>
                {firstKg === null || lastKg === null || summary.weeksWithWeight < 2
                  ? "–"
                  : `${format.signed(lastKg - firstKg, 2)} kg`}
              </td>
              <td className={cellStyle}>
                {perWeekKg === null
                  ? "–"
                  : t("data:clientPage.measures.weight.perWeek", {
                      kg: format.signed(perWeekKg, 2),
                    })}
              </td>
              <td className={cellStyle}>
                {t("data:clientPage.measures.weight.weeksOf", {
                  count: summary.weeksWithWeight,
                  total: summary.weeks,
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/** Peso medio de cada semana y el que tocaba con lo planificado, con el resumen de cada pauta */
export const Weight = ({
  weighIns,
  plans,
  shownPlans,
  start,
  end,
  markers,
}: {
  /** También los de fuera de las fechas elegidas, para el resumen */
  weighIns: WeighIn[];
  plans: EnergyPlan[];
  shownPlans: EnergyPlan[];
  start: string;
  end: string;
  markers: TimelineMarker[];
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const isShown = ({ weekStart }: { weekStart: string }) => weekStart >= start && weekStart <= end;
  const actual = weeklyWeights(weighIns).filter(isShown);
  const expected = expectedByPlan(useExpectedWeights().filter(isShown), plans);
  const lastKg = actual.at(-1)?.weightKg;

  const series: TimelineSeries[] = [
    {
      key: "actual",
      label: t("data:clientPage.measures.weight.legend.actual"),
      points: actual.map(({ weekStart, weightKg }) => ({ date: weekStart, value: weightKg })),
      endLabel: lastKg === undefined ? undefined : `${format.fixed(lastKg, 2)} kg`,
    },
    ...expected.map(([from, points], index) => ({
      key: `expected-${from}`,
      label: t("data:clientPage.measures.weight.legend.expected"),
      points,
      isExpected: true,
      endLabel:
        index === expected.length - 1
          ? t("data:clientPage.measures.weight.expectedEnd", {
              kg: format.fixed(points[points.length - 1].value, 1),
            })
          : undefined,
    })),
  ];
  const lastWeek = new FromDate(end).thisMonday().save();

  return (
    <section className={sectionStyle} aria-labelledby="measures-weight">
      <div>
        <h2 id="measures-weight" className={sectionTitleStyle}>
          {t("data:clientPage.measures.weight.title")}
        </h2>
        <p className={hintStyle}>
          {t("data:clientPage.measures.weight.hint")}
          {expected.length > 0 && ` ${t("data:clientPage.measures.weight.expectedHint")}`}
        </p>
      </div>
      {actual.length === 0 ? (
        <p className="text-sm text-text-muted">{t("data:clientPage.measures.weight.empty")}</p>
      ) : (
        <>
          {expected.length > 0 && <Legend />}
          <TimelineChart
            title={t("data:clientPage.measures.weight.title")}
            start={start}
            end={lastWeek}
            series={series}
            markers={markers.filter(({ date }) => date <= lastWeek)}
            size="large"
            formatValue={(value) => `${format.fixed(value, 2)} kg`}
            formatDate={(date) => t("data:clientPage.period.week", { date: format.date(date) })}
          />
        </>
      )}
      <PlanSummary
        weighIns={weighIns}
        plans={plans}
        shownPlans={shownPlans}
        start={start}
        end={end}
      />
    </section>
  );
};
