import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import FromDate from "@src/helpers/dates";
import { useLanguageCode } from "@src/hooks/helpers/language";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";
import { canLeavePage } from "@src/hooks/navigation/unsavedChanges";
import { planAt, type EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import type { PlannedWeek } from "@src/services/tanstack/user/plannedWeeks";
import { setSelectedDay } from "@src/store/slices/config/store";
import { useAppDispatch } from "@src/store/store";
import { hintStyle, secondaryButtonStyle } from "../../styles";
import { useFormat } from "../format";
import { MACROS, macroRange, rounded } from "./macros";
import { PlanName } from "./planName";

const arrowStyle =
  "rounded-lg border border-nutrition-green/30 bg-white p-1.5 text-nutrition-green transition hover:bg-white-green/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nutrition-green/50 disabled:opacity-40";

type FigureProps = {
  label: string;
  value: number | undefined;
  /** El mismo dato, la semana anterior */
  previous: number | undefined;
  decimals: number;
};

const Figure = ({ label, value, previous, decimals }: FigureProps) => {
  const { t } = useTranslation();
  const format = useFormat();
  return (
    <div className="whitespace-nowrap rounded-lg bg-white-green/60 px-2 py-2">
      <dt className={hintStyle}>{label}</dt>
      <dd className="text-lg font-semibold leading-tight text-text-title">
        {value === undefined ? "–" : format.fixed(value, decimals)}
        <span className={`block min-h-4 font-normal ${hintStyle}`}>
          {previous !== undefined &&
            t("data:clientPage.history.days.before", { value: format.fixed(previous, decimals) })}
        </span>
      </dd>
    </div>
  );
};

type WeekDetailProps = {
  /** De la más antigua a la más reciente */
  weeks: PlannedWeek[];
  plans: EnergyPlan[];
  /** Peso medio de cada semana, por su lunes */
  weights: Map<string, number>;
  selected: string;
  onSelect: (weekStart: string) => void;
};

/** La semana marcada en el calendario: medias, peso y los tres macros de cada día */
export const WeekDetail = ({ weeks, plans, weights, selected, onSelect }: WeekDetailProps) => {
  const { t } = useTranslation();
  const format = useFormat();
  const language = useLanguageCode();
  const dispatch = useAppDispatch();
  const { navigateTo } = useAppNavigation();

  const index = weeks.findIndex(({ weekStart }) => weekStart === selected);
  const { days, perKg } = weeks[index];
  const previous = index > 0 ? weeks[index - 1] : undefined;
  const next = weeks.at(index + 1);
  const tops = MACROS.map(({ key }) => macroRange(weeks, key).high);

  const openInPlanning = () => {
    if (!canLeavePage()) return;
    dispatch(setSelectedDay(selected));
    navigateTo(APP_ROUTES.DASHBOARD);
  };

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-nutrition-green/20 bg-white p-4 tabular-nums">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 aria-live="polite" className="font-semibold text-text-title">
            {format.dateRange(selected, days[6].date)}
          </h3>
          <p className={hintStyle}>
            {plans.length > 0 && (
              <>
                <PlanName plan={planAt(plans, selected)} />
                {" · "}
              </>
            )}
            {t("data:clientPage.history.days.planned", {
              planned: days.filter((day) => day.perKg !== null).length,
              total: days.length,
            })}
          </p>
        </div>
        <div className="flex gap-1.5">
          {(
            [
              ["previousWeek", previous, ChevronLeft],
              ["nextWeek", next, ChevronRight],
            ] as const
          ).map(([label, week, Icon]) => (
            <button
              key={label}
              type="button"
              aria-label={t(`data:clientPage.history.days.${label}`)}
              disabled={!week}
              onClick={() => week && onSelect(week.weekStart)}
              className={arrowStyle}
            >
              <Icon size={16} aria-hidden />
            </button>
          ))}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {MACROS.map(({ key, label }) => (
          <Figure
            key={key}
            label={t(`data:clientPage.macros.${label}`)}
            value={perKg?.[key]}
            previous={previous?.perKg?.[key]}
            decimals={1}
          />
        ))}
        <Figure
          label={t("data:clientPage.history.weight")}
          value={weights.get(selected)}
          previous={previous && weights.get(previous.weekStart)}
          decimals={2}
        />
      </dl>

      <table className="w-full table-fixed text-sm text-text-body">
        <thead>
          <tr className="text-left text-xs text-text-muted">
            <th scope="col" className="pb-1 font-medium">
              {t("data:clientPage.history.days.day")}
            </th>
            {MACROS.map(({ key, label }) => (
              <th key={key} scope="col" className="pb-1 font-medium">
                {t(`data:clientPage.macros.${label}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map(({ date, race, perKg: dayPerKg }) => {
            const day = new FromDate(date);
            return (
              <tr key={date} className="h-9 border-t border-nutrition-green/15">
                <th scope="row" className="py-1 pr-2 text-left font-normal">
                  {day.toLocaleDateString(language, { weekday: "short" })} {day.getDate()}
                  {race !== null && (
                    <span
                      title={race}
                      className="block w-fit max-w-full truncate rounded-full border border-dark-green px-2 text-[11px] font-semibold text-dark-green"
                    >
                      {race}
                    </span>
                  )}
                </th>
                {dayPerKg ? (
                  MACROS.map(({ key }, position) => (
                    <td key={key} className="pr-3">
                      <span className="grid grid-cols-[1.75rem_1fr] items-center gap-1.5 font-semibold">
                        {format.fixed(dayPerKg[key], 1)}
                        <span
                          aria-hidden
                          className="h-2 rounded-r bg-nutrition-green/70"
                          style={{ width: `${(100 * rounded(dayPerKg[key])) / tops[position]}%` }}
                        />
                      </span>
                    </td>
                  ))
                ) : (
                  <td colSpan={MACROS.length} className={hintStyle}>
                    {t("data:clientPage.history.days.unplanned")}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      <button type="button" onClick={openInPlanning} className={`${secondaryButtonStyle} self-start`}>
        {t("data:clientPage.history.days.open")}
      </button>
    </div>
  );
};
