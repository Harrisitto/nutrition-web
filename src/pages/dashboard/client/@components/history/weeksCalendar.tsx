import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { planAt, type EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import type { PlannedDay, PlannedWeek } from "@src/services/tanstack/user/plannedWeeks";
import { chipStyle, hintStyle } from "../../styles";
import { useFormat } from "../format";
import { MACROS, macroRange, rounded, type MacroKey } from "./macros";
import { PlanName } from "./planName";

// Los siete días y la media
const gridStyle = "grid grid-cols-[repeat(7,minmax(0,1fr))_3rem] items-center gap-1 px-1.5 text-center";
const unplannedStyle = "border border-dashed border-nutrition-green/30 bg-white text-text-muted";
const raceStyle = "ring-2 ring-inset ring-dark-green";

/** De casi blanco a verde medio: el número oscuro se lee encima en toda la escala */
const shade = (position: number) => `color-mix(in srgb, #9db36b ${position * 100}%, #f1f4ea)`;

/** Una semana entre dos meses es del que tiene más días, que es el de su jueves */
const monthDate = ({ weekStart }: PlannedWeek) => new FromDate(weekStart).incrementDay(3);

/** De la más reciente a la más antigua. La pauta y el mes solo se escriben cuando cambian */
const toRows = (weeks: PlannedWeek[], plans: EnergyPlan[]) =>
  [...weeks].reverse().map((week, index, all) => {
    const newer = index === 0 ? null : all[index - 1];
    const plan = planAt(plans, week.weekStart);
    return {
      week,
      plan,
      showPlan: plans.length > 0 && (!newer || planAt(plans, newer.weekStart)?.from !== plan?.from),
      showMonth: !newer || monthDate(newer).saveMonth() !== monthDate(week).saveMonth(),
    };
  });

const Legend = ({ low, high, hasRaces }: { low: number; high: number; hasRaces: boolean }) => {
  const { t } = useTranslation();
  const format = useFormat();
  return (
    <ul className={`flex flex-wrap items-center gap-x-5 gap-y-1 ${hintStyle}`}>
      <li className="flex items-center gap-2">
        {format.fixed(low, 1)}
        <span
          aria-hidden
          className="h-3 w-24 rounded-sm"
          style={{ background: `linear-gradient(90deg, ${shade(0)}, ${shade(1)})` }}
        />
        {format.fixed(high, 1)} g/kg
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className={`h-3.5 w-5 rounded-sm ${unplannedStyle}`} />
        {t("data:clientPage.history.days.unplanned")}
      </li>
      {hasRaces && (
        <li className="flex items-center gap-2">
          <span aria-hidden className={`h-3.5 w-5 rounded-sm ${raceStyle}`} />
          {t("data:clientPage.history.days.race")}
        </li>
      )}
    </ul>
  );
};

type WeeksCalendarProps = {
  /** De la más antigua a la más reciente, con algún día planificado */
  weeks: PlannedWeek[];
  plans: EnergyPlan[];
  /** Lunes de la semana marcada */
  selected: string;
  onSelect: (weekStart: string) => void;
};

/** Un macro cada día, el que se elige arriba. Cada semana es un botón que la marca */
export const WeeksCalendar = ({ weeks, plans, selected, onSelect }: WeeksCalendarProps) => {
  const { t } = useTranslation();
  const format = useFormat();
  const language = useLanguageCode();
  const [macro, setMacro] = useState<MacroKey>("hc");
  const boxRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLDivElement>(null);

  // Con las flechas del detalle se puede llegar a una semana que no se ve. Se mueve solo este cuadro, no la página, y la
  // semana sale con la pauta y el mes que lleve encima
  useEffect(() => {
    const [box, header, row] = [boxRef.current, headerRef.current, selectedRef.current];
    if (!box || !header || !row) return;
    const above = row.offsetTop - header.offsetHeight - box.scrollTop;
    const below = row.offsetTop + row.offsetHeight - box.clientHeight - box.scrollTop;
    if (above < 0) box.scrollTop += above;
    else if (below > 0) box.scrollTop += below;
  }, [selected]);

  const { low, high } = macroRange(weeks, macro);
  const macroName = t(`data:clientPage.macros.${MACROS.find(({ key }) => key === macro)!.label}`);

  const dayCell = ({ date, race, perKg }: PlannedDay) => {
    const day = new FromDate(date);
    const position = perKg && high > low ? (rounded(perKg[macro]) - low) / (high - low) : 0;
    return (
      <span
        key={date}
        className={`flex h-11 flex-col rounded-md px-0.5 pt-0.5 sm:px-1 text-sm ${race === null ? "" : raceStyle} ${
          perKg ? "font-semibold text-text-body" : unplannedStyle
        }`}
        style={perKg ? { backgroundColor: shade(position) } : undefined}
      >
        <span className="self-start whitespace-nowrap text-[10px] font-medium leading-4 text-text-muted">
          {day.getDate() === 1
            ? day.toLocaleDateString(language, { day: "numeric", month: "short" })
            : day.getDate()}
        </span>
        {perKg ? format.fixed(perKg[macro], 1) : "–"}
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-xl border border-nutrition-green/20 bg-white px-1 pb-1">
        <div
          role="group"
          aria-label={t("data:clientPage.history.days.choose")}
          className="flex flex-wrap gap-2 px-1.5 pb-1 pt-3"
        >
          {MACROS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={macro === key}
              onClick={() => setMacro(key)}
              className={chipStyle(macro === key)}
            >
              {t(`data:clientPage.macros.${label}`)}
            </button>
          ))}
        </div>
        <div
          ref={boxRef}
          className="relative max-h-96 overflow-y-auto pb-1 tabular-nums xl:max-h-[36rem]"
        >
          <div
            ref={headerRef}
            aria-hidden
            className={`${gridStyle} sticky top-0 z-10 bg-white py-2 text-xs text-text-muted`}
          >
            {weeks[0].days.map(({ date }) => (
              <span key={date}>
                {new FromDate(date).toLocaleDateString(language, { weekday: "narrow" })}
              </span>
            ))}
            <span>{t("data:clientPage.history.days.mean")}</span>
          </div>

          {toRows(weeks, plans).map(({ week, plan, showPlan, showMonth }) => {
            const { weekStart, days, perKg } = week;
            const isSelected = weekStart === selected;
            const mean = perKg ? format.fixed(perKg[macro], 1) : "–";
            return (
              <div key={weekStart} ref={isSelected ? selectedRef : undefined}>
                {showPlan && (
                  <p className="mx-1.5 mt-2 border-t-2 border-nutrition-green pt-1.5 text-xs text-text-muted">
                    <PlanName plan={plan} />
                  </p>
                )}
                {showMonth && (
                  <p className="mx-1.5 pb-1 pt-2 text-sm font-semibold text-text-title first-letter:uppercase">
                    {monthDate(week).toLocaleDateString(language, { month: "long", year: "numeric" })}
                  </p>
                )}
                <button
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${format.dateRange(weekStart, days[6].date)}: ${
                    perKg ? `${macroName} ${mean} g/kg` : t("data:clientPage.history.days.unplanned")
                  }`}
                  onClick={() => onSelect(weekStart)}
                  className={`${gridStyle} w-full rounded-lg py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-nutrition-green ${
                    isSelected ? "bg-nutrition-green text-white" : "text-text-title hover:bg-white-green"
                  }`}
                >
                  {days.map(dayCell)}
                  <span className="text-sm font-semibold">{mean}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <Legend
        low={low}
        high={high}
        hasRaces={weeks.some(({ days }) => days.some(({ race }) => race !== null))}
      />
    </div>
  );
};
