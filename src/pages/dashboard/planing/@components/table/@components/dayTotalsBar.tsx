import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp } from "lucide-react";
import type FromDate from "@src/helpers/dates";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import { setDayTotalsCollapsed } from "@src/store/slices/config/store";
import useDayTotals, { type DayTotals } from "../hooks/dayTotals";

interface BarLayout {
  /** Ancho de la tabla, también la parte oculta por el scroll horizontal */
  width: number;
  /** Ancho de cada columna: la de etiquetas y las de los días */
  columns: number[];
}

// Columnas medidas en la primera fila con celdas (las cabeceras de sección ocupan todo el ancho)
const measure = (table: HTMLTableElement | null): BarLayout | null => {
  const cells = table?.querySelector("tr[data-row-key]")?.children;
  if (!table || !cells?.length) return null;
  return {
    width: table.getBoundingClientRect().width,
    columns: Array.from(cells, (cell) => cell.getBoundingClientRect().width),
  };
};

const sameLayout = (a: BarLayout | null, b: BarLayout | null) =>
  a === b ||
  (!!a &&
    !!b &&
    Math.abs(a.width - b.width) < 0.5 &&
    a.columns.length === b.columns.length &&
    a.columns.every((width, i) => Math.abs(width - b.columns[i]) < 0.5));

// Una letra por macro, para que los tres quepan en una línea en la columna de un día; el nombre, al pasar el ratón
const MACROS = [
  { key: "hc", letter: "data:dashboardTable.dayTotals.carbs", name: "data:macronutrients.carbs", color: "text-amber-300" },
  { key: "prot", letter: "data:dashboardTable.dayTotals.protein", name: "data:macronutrients.protein", color: "text-rose-300" },
  { key: "fat", letter: "data:dashboardTable.dayTotals.fat", name: "data:macronutrients.fats", color: "text-yellow-200" },
] as const;

interface TotalsCellProps {
  totals: DayTotals | null;
  /** Encima de las cifras: el rótulo de la columna de la media */
  caption?: ReactNode;
}

// Cifras de los días un punto más grandes que el rótulo, con interlineado justo para no hacer más alta la barra
const TotalsCell = ({ totals, caption }: TotalsCellProps) => {
  const { t } = useTranslation();
  if (!totals) {
    return (
      <div className="flex min-w-0 flex-1 flex-col px-2">
        {caption}
        <span className="text-xs text-white-green/40">{t("data:dashboardTable.dayTotals.empty")}</span>
      </div>
    );
  }
  const balance = Math.round(totals.balance);
  const perKg = t("data:dashboardTable.dayTotals.perKg");

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden px-2">
      {caption}
      {/* En una columna estrecha el balance baja a otra línea en vez de pisar el día de al lado */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-1">
        <span className="whitespace-nowrap leading-5">
          <strong className="text-base leading-5 tabular-nums">{Math.round(totals.kcal)}</strong>{" "}
          <span className="text-[10px] uppercase text-white-green/60">{t("data:macronutrients.kcal")}</span>
        </span>
        {/* Balance en color neutro: si un déficit está bien o mal depende del objetivo del deportista */}
        <span
          title={t("data:dashboardTable.dayTotals.balanceHint")}
          className="flex cursor-help items-center gap-0.5 text-sm font-semibold leading-5 tabular-nums text-white-green/90"
        >
          {balance > 0 && <ArrowUp className="size-3.5" aria-hidden />}
          {balance < 0 && <ArrowDown className="size-3.5" aria-hidden />}
          {Math.abs(balance)}
        </span>
      </div>
      {/* Los g/kg no se escriben: salen al pasar el ratón */}
      <div className="flex flex-wrap items-baseline gap-x-1.5 text-xs leading-4 tabular-nums">
        {MACROS.map(({ key, letter, name, color }) => (
          <span key={key} title={`${t(name)} (${perKg})`} className="whitespace-nowrap">
            <span className={`font-semibold ${color}`}>{t(letter)}</span> {totals[key].toFixed(1)}
          </span>
        ))}
      </div>
    </div>
  );
};

interface DayTotalsBarProps {
  dayDates: FromDate[];
  /** Contenedor con el scroll horizontal de la tabla: la barra lo sigue */
  scrollRef: RefObject<HTMLDivElement | null>;
  tableRef: RefObject<HTMLTableElement | null>;
}

/**
 * Barra pegada al borde de abajo de la pantalla mientras se ve la tabla, con las kcal ingeridas, el balance y los
 * g/kg de cada día, y su media. Va fuera del contenedor con scroll horizontal (dentro, `sticky` se pegaría a él y
 * no a la pantalla): copia el ancho de las columnas de la tabla y sigue su scroll. Plegada queda solo un botón.
 */
const DayTotalsBar = ({ dayDates, scrollRef, tableRef }: DayTotalsBarProps) => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const isVisible = useAppSelector((state) => state.config.showRowsInTable.dayTotals);
  const isCollapsed = useAppSelector((state) => state.config.dayTotalsCollapsed);
  const { days, average } = useDayTotals(dayDates);
  const barRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<BarLayout | null>(null);

  // Las columnas cambian con las filas (la de etiquetas mide lo que la más larga) y con el ancho de la ventana
  useLayoutEffect(() => {
    const next = measure(tableRef.current);
    setLayout((prev) => (sameLayout(prev, next) ? prev : next));
  });

  useEffect(() => {
    const table = tableRef.current;
    if (!table) return;
    const observer = new ResizeObserver(() => {
      const next = measure(table);
      setLayout((prev) => (sameLayout(prev, next) ? prev : next));
    });
    observer.observe(table);
    return () => observer.disconnect();
  }, [tableRef]);

  // Mismo desplazamiento horizontal que la tabla, también al desplegarla
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const sync = () => {
      if (barRef.current) barRef.current.scrollLeft = scroller.scrollLeft;
    };
    sync();
    scroller.addEventListener("scroll", sync, { passive: true });
    return () => scroller.removeEventListener("scroll", sync);
  }, [scrollRef, layout, isVisible, isCollapsed]);

  if (!isVisible || !layout) return null;

  if (isCollapsed) {
    return (
      <div className="sticky bottom-2 z-20 mt-2 flex">
        <button
          type="button"
          onClick={() => dispatch(setDayTotalsCollapsed(false))}
          aria-expanded={false}
          className="flex items-center gap-1.5 rounded-full bg-dark-green px-3 py-1.5 text-xs font-semibold text-white-green shadow-lg transition-colors hover:bg-fade-dark-green"
        >
          <ChevronUp className="size-3.5" aria-hidden />
          {t("data:dashboardTable.dayTotals.label")}
        </button>
      </div>
    );
  }

  return (
    <div className="sticky bottom-2 z-20 mt-2">
      <div
        ref={barRef}
        role="region"
        aria-label={t("data:dashboardTable.dayTotals.label")}
        className="overflow-hidden rounded-2xl bg-dark-green py-1.5 text-white-green shadow-lg"
      >
        <div
          className="grid items-center"
          style={{
            width: layout.width,
            gridTemplateColumns: layout.columns.map((width) => `${width}px`).join(" "),
          }}
        >
          {/* Fija a la izquierda, como la columna de etiquetas de la tabla */}
          <div className="sticky left-0 z-10 flex h-full items-center gap-1 bg-dark-green pl-1.5">
            <button
              type="button"
              onClick={() => dispatch(setDayTotalsCollapsed(true))}
              aria-expanded
              aria-label={t("data:dashboardTable.dayTotals.collapse")}
              title={t("data:dashboardTable.dayTotals.collapse")}
              className="shrink-0 rounded p-1 text-white-green/70 transition-colors hover:bg-white-green/10 hover:text-white-green"
            >
              <ChevronDown className="size-4" aria-hidden />
            </button>
            <TotalsCell
              totals={average}
              caption={
                <span
                  title={t("data:dashboardTable.dayTotals.averageHint")}
                  className="cursor-help self-start text-[9px] font-semibold uppercase leading-3 tracking-wide text-white-green/60"
                >
                  {t("data:dashboardTable.dayTotals.average")}
                </span>
              }
            />
          </div>
          {dayDates.map((date, i) => (
            <div key={date.save()} className="flex h-full items-center border-l border-white-green/10">
              <TotalsCell totals={days[i] ?? null} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DayTotalsBar;
