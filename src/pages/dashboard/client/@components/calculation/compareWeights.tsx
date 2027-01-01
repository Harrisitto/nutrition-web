import { useState } from "react";
import { useTranslation } from "react-i18next";
import ModalShell from "@src/components/global/ModalShell";
import { primaryButtonStyle } from "@src/components/styles";
import FromDate from "@src/helpers/dates";
import { compareWeeks, WATER_KG, type ComparableWeek } from "@src/helpers/weightTracking";
import { useMeasureIds } from "@src/services/tanstack/data/catalogIds";
import { useFetchUserMeasuresForDateRange } from "@src/services/tanstack/user/measures";
import { hintStyle, inputStyle, secondaryButtonStyle } from "../../styles";
import { useFormat } from "../format";

const WeekSelect = ({
  label,
  weeks,
  value,
  onChange,
  autoFocus,
}: {
  label: string;
  weeks: ComparableWeek[];
  value: string;
  onChange: (weekStart: string) => void;
  autoFocus?: boolean;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-text-body">
      {label}
      <select
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputStyle} w-full`}
      >
        {weeks.map(({ weekStart, weightKg, weighIns }) => (
          <option key={weekStart} value={weekStart}>
            {t("data:clientPage.weights.option", {
              date: format.dayMonth(weekStart),
              kg: format.fixed(weightKg, 2),
              count: weighIns,
            })}
          </option>
        ))}
      </select>
    </label>
  );
};

/** Lo que ha apuntado el cliente en la app entre las dos semanas: una diferencia puede ser que no haya seguido la pauta */
const Compliance = ({ from, to }: { from: string; to: string }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const complianceId = useMeasureIds().data?.compliance;
  const measures = useFetchUserMeasuresForDateRange({
    startDate: new FromDate(from),
    endDate: new FromDate(to).thisSunday(),
  }).data;
  const values = (measures ?? [])
    .filter(({ measure_id }) => measure_id === complianceId)
    .map(({ value }) => Number(value));
  if (values.length === 0) return null;

  return (
    <p className="text-sm text-text-body">
      {t("data:clientPage.weights.compliance", {
        mean: format.number(values.reduce((sum, value) => sum + value, 0) / values.length, 1),
        count: values.length,
      })}
    </p>
  );
};

/** Compara el peso real con el esperado entre dos semanas de la pauta vigente y propone la corrección del gasto */
export const CompareWeights = ({
  weeks,
  previousCorrection,
  onUse,
  onClose,
}: {
  /** De la más antigua a la más reciente; dos como mínimo */
  weeks: ComparableWeek[];
  previousCorrection: number;
  onUse: (kcal: number, reason: string) => void;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const [fromStart, setFromStart] = useState(weeks[0].weekStart);
  const [toStart, setToStart] = useState(weeks[weeks.length - 1].weekStart);
  const from = weeks.find(({ weekStart }) => weekStart === fromStart) ?? weeks[0];
  const to = weeks.find(({ weekStart }) => weekStart === toStart) ?? weeks[weeks.length - 1];
  const comparison = compareWeeks(from, to);

  const verdict = () => {
    if (!comparison) return t("data:clientPage.weights.order");
    if (comparison.correctionKcal === 0) return t("data:clientPage.weights.right");
    if (Math.abs(comparison.gapKg) <= WATER_KG) return t("data:clientPage.weights.water");
    return comparison.correctionKcal < 0
      ? t("data:clientPage.weights.spendsLess")
      : t("data:clientPage.weights.spendsMore");
  };

  const row = (label: string, end: number, change: number) => (
    <tr className="border-t border-nutrition-green/15">
      <th scope="row" className="py-2 text-left font-normal">
        {label}
      </th>
      <td className="py-2 text-right">{format.fixed(from.weightKg, 2)}</td>
      <td className="py-2 text-right">{format.fixed(end, 2)}</td>
      <td className="py-2 text-right font-semibold text-text-title">
        {format.signed(change, 2)} kg
      </td>
    </tr>
  );

  return (
    <ModalShell title={t("data:clientPage.weights.open")} onClose={onClose}>
      <div className="flex flex-col gap-4 text-text-body">
        <p className={hintStyle}>{t("data:clientPage.weights.hint")}</p>
        <div className="flex flex-col gap-4 sm:flex-row">
          <WeekSelect
            label={t("data:clientPage.weights.from")}
            weeks={weeks}
            value={from.weekStart}
            onChange={setFromStart}
            autoFocus
          />
          <WeekSelect
            label={t("data:clientPage.weights.to")}
            weeks={weeks}
            value={to.weekStart}
            onChange={setToStart}
          />
        </div>

        {comparison && (
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-right text-xs text-text-muted">
                <td />
                <th scope="col" className="py-1 font-medium">
                  {format.dayMonth(from.weekStart)}
                </th>
                <th scope="col" className="py-1 font-medium">
                  {format.dayMonth(to.weekStart)}
                </th>
                <th scope="col" className="py-1 font-medium">
                  {t("data:clientPage.weights.days", { count: comparison.days })}
                </th>
              </tr>
            </thead>
            <tbody>
              {row(t("data:clientPage.weights.actual"), to.weightKg, comparison.actualKg)}
              {/* Desde el peso real de la primera semana: lo que se compara es lo que ha cambiado cada uno */}
              {row(
                t("data:clientPage.weights.expected"),
                from.weightKg + comparison.expectedKg,
                comparison.expectedKg,
              )}
              <tr className="border-t border-nutrition-green/30 font-semibold text-text-title">
                <th scope="row" colSpan={3} className="py-2 text-left">
                  {t("data:clientPage.weights.gap")}
                </th>
                <td className="py-2 text-right">{format.signed(comparison.gapKg, 2)} kg</td>
              </tr>
            </tbody>
          </table>
        )}

        <div role="status" className="flex flex-col gap-1">
          <p>{verdict()}</p>
          {comparison && comparison.correctionKcal !== 0 && (
            <>
              <p className="text-2xl font-bold text-text-title">
                {t("data:clientPage.weights.perDay", {
                  kcal: format.signed(comparison.correctionKcal),
                })}
              </p>
              {previousCorrection !== 0 && (
                <p className="text-sm font-semibold text-text-title">
                  {t("data:clientPage.weights.total", {
                    previous: format.signed(previousCorrection),
                    total: format.signed(previousCorrection + comparison.correctionKcal),
                  })}
                </p>
              )}
            </>
          )}
        </div>

        {comparison && (
          <>
            <p className="text-sm">
              {t("data:clientPage.weights.waterEffect", {
                kcal: format.number(comparison.waterKcal),
              })}
            </p>
            <Compliance from={from.weekStart} to={to.weekStart} />
            <p className={hintStyle}>{t("data:clientPage.weights.caution")}</p>
          </>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={secondaryButtonStyle}>
            {t("system:messages.cancel")}
          </button>
          {comparison && comparison.correctionKcal !== 0 && (
            <button
              type="button"
              onClick={() =>
                onUse(
                  comparison.correctionKcal,
                  t("data:clientPage.weights.reason", {
                    from: format.dayMonth(from.weekStart),
                    to: format.dayMonth(to.weekStart),
                  }),
                )
              }
              className={primaryButtonStyle}
            >
              {t("data:clientPage.weights.use", {
                kcal: format.signed(comparison.correctionKcal),
              })}
            </button>
          )}
        </div>
      </div>
    </ModalShell>
  );
};
