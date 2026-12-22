import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp } from "lucide-react";
import FromDate from "@src/helpers/dates";
import { useAppSelector } from "@src/store/store";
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
  caption: string;
  captionHint?: string;
  isToday?: boolean;
  totals: DayTotals | null;
  /** g/kg al final de los macros: solo en la columna de la media, para no repetirlo en cada día */
  showUnit?: boolean;
}

const TotalsCell = ({ caption, captionHint, isToday = false, totals, showUnit = false }: TotalsCellProps) => {
  const { t } = useTranslation();
  const balance = totals ? Math.round(totals.balance) : 0;

  return (
    <div className="flex h-full min-w-0 flex-col gap-0.5 overflow-hidden px-2">
      <span
        title={captionHint}
        className={`self-start rounded text-[10px] font-semibold uppercase tracking-wide ${
          isToday ? "bg-white-green px-1 text-nutrition-green" : "text-white-green/60"
        } ${captionHint ? "cursor-help" : ""}`}
      >
        {caption}
      </span>
      {totals ? (
        <>
          {/* En una columna estrecha el balance baja a otra línea en vez de pisar el día de al lado */}
          <div className="flex flex-wrap items-baseline justify-between gap-x-1">
            <span className="whitespace-nowrap">
              <strong className="text-base tabular-nums">{Math.round(totals.kcal)}</strong>{" "}
              <span className="text-[10px] uppercase text-white-green/60">{t("data:macronutrients.kcal")}</span>
            </span>
            {/* Balance en color neutro: si un déficit está bien o mal depende del objetivo del deportista */}
            <span
              title={t("data:dashboardTable.dayTotals.balanceHint")}
              className="flex cursor-help items-center gap-0.5 text-sm font-semibold tabular-nums text-white-green/90"
            >
              {balance > 0 && <ArrowUp className="size-3.5" aria-hidden />}
              {balance < 0 && <ArrowDown className="size-3.5" aria-hidden />}
              {Math.abs(balance)}
            </span>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-2 text-xs tabular-nums">
            {MACROS.map(({ key, letter, name, color }) => (
              <span key={key} title={t(name)} className="whitespace-nowrap">
                <span className={`font-semibold ${color}`}>{t(letter)}</span> {totals[key].toFixed(1)}
              </span>
            ))}
            {showUnit && (
              <span className="text-[10px] text-white-green/50">{t("data:dashboardTable.dayTotals.perKg")}</span>
            )}
          </div>
        </>
      ) : (
        <span className="text-[11px] text-white-green/40">{t("data:dashboardTable.dayTotals.empty")}</span>
      )}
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
 * no a la pantalla): copia el ancho de las columnas de la tabla y sigue su scroll.
 */
const DayTotalsBar = ({ dayDates, scrollRef, tableRef }: DayTotalsBarProps) => {
  const { t, i18n } = useTranslation();
  const isVisible = useAppSelector((state) => state.config.showRowsInTable.dayTotals);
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

  // Mismo desplazamiento horizontal que la tabla
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const sync = () => {
      if (barRef.current) barRef.current.scrollLeft = scroller.scrollLeft;
    };
    sync();
    scroller.addEventListener("scroll", sync, { passive: true });
    return () => scroller.removeEventListener("scroll", sync);
  }, [scrollRef, layout, isVisible]);

  if (!isVisible || !layout) return null;

  const today = new FromDate().save();

  return (
    <div className="sticky bottom-2 z-20 mt-2">
      <div
        ref={barRef}
        role="region"
        aria-label={t("data:dashboardTable.dayTotals.label")}
        className="overflow-hidden rounded-2xl bg-dark-green py-2 text-white-green shadow-lg"
      >
        <div
          className="grid"
          style={{
            width: layout.width,
            gridTemplateColumns: layout.columns.map((width) => `${width}px`).join(" "),
          }}
        >
          {/* Fija a la izquierda, como la columna de etiquetas de la tabla */}
          <div className="sticky left-0 z-10 bg-dark-green">
            <TotalsCell
              caption={t("data:dashboardTable.dayTotals.average")}
              captionHint={t("data:dashboardTable.dayTotals.averageHint")}
              totals={average}
              showUnit
            />
          </div>
          {dayDates.map((date, i) => (
            <div key={date.save()} className="border-l border-white-green/10">
              <TotalsCell
                caption={date.toLocaleDateString(i18n.language, { weekday: "short", day: "numeric" })}
                isToday={date.save() === today}
                totals={days[i] ?? null}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DayTotalsBar;
