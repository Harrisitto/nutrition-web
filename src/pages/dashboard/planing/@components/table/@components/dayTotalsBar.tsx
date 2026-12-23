import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp, ChevronsUpDown, Dumbbell, Flame, HeartPulse, Scale, Utensils, type LucideIcon } from "lucide-react";
import type FromDate from "@src/helpers/dates";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import { setDayTotalsExpanded } from "@src/store/slices/config/store";
import useDayTotals, { type DayTotals, type DayTotalsEntry } from "../hooks/dayTotals";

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

type MacroKey = "hc" | "prot" | "fat";

// Una letra por macro en el resumen, para que los tres quepan en una línea en la columna de un día
const MACROS: { key: MacroKey; grams: keyof DayTotals; letter: string; name: string; color: string }[] = [
  { key: "hc", grams: "hcGrams", letter: "data:dashboardTable.dayTotals.carbs", name: "data:dashboardTable.dayTotals.rows.carbs", color: "text-amber-300" },
  { key: "prot", grams: "protGrams", letter: "data:dashboardTable.dayTotals.protein", name: "data:dashboardTable.dayTotals.rows.protein", color: "text-rose-300" },
  { key: "fat", grams: "fatGrams", letter: "data:dashboardTable.dayTotals.fat", name: "data:dashboardTable.dayTotals.rows.fat", color: "text-yellow-200" },
];

/** Balance en color neutro: si un déficit está bien o mal depende del objetivo del deportista */
const Balance = ({ value }: { value: number }) => {
  const { t } = useTranslation();
  const balance = Math.round(value);
  return (
    <span
      title={t("data:dashboardTable.dayTotals.balanceHint")}
      className="flex cursor-help items-center gap-0.5 text-sm font-semibold leading-5 tabular-nums text-white-green/90"
    >
      {balance > 0 && <ArrowUp className="size-3.5" aria-hidden />}
      {balance < 0 && <ArrowDown className="size-3.5" aria-hidden />}
      {Math.abs(balance)}
    </span>
  );
};

/** sub: una parte de otra cifra (el basal y el entreno dentro de las gastadas), en pequeño */
const Kcal = ({ value, sub = false }: { value: number; sub?: boolean }) => {
  const { t } = useTranslation();
  return (
    <span className={`whitespace-nowrap leading-5 ${sub ? "text-white-green/80" : ""}`}>
      <strong className={`${sub ? "text-[13px] font-semibold" : "text-base"} leading-5 tabular-nums`}>{Math.round(value)}</strong>{" "}
      <span className="text-[10px] uppercase text-white-green/60">{t("data:macronutrients.kcal")}</span>
    </span>
  );
};

const Dash = () => <span className="text-white-green/30">—</span>;

// ---------- Resumen: kcal y balance arriba, g/kg de cada macro debajo ----------

interface TotalsCellProps {
  totals: DayTotals | null;
  /** Encima de las cifras: el rótulo de la columna de la media */
  caption?: ReactNode;
}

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
  const perKg = t("data:dashboardTable.dayTotals.perKg");

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden px-2">
      {caption}
      {/* En una columna estrecha el balance baja a otra línea en vez de pisar el día de al lado */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-1">
        <Kcal value={totals.kcal} />
        <Balance value={totals.balance} />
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

// ---------- Detalle: una línea por dato, con el nombre y la media en la primera columna ----------

type BurntKey = "burnt" | "burntBase" | "burntTraining";
type DetailKey = BurntKey | "intake" | "balance" | MacroKey;
// Primero las gastadas, desglosadas en el basal por el factor de actividad y el entreno: el punto de partida del día,
// frente al que se leen las ingeridas y el balance
const DETAIL_ROWS: DetailKey[] = ["burnt", "burntBase", "burntTraining", "intake", "balance", "hc", "prot", "fat"];
const BURNT_ROWS: DetailKey[] = ["burnt", "burntBase", "burntTraining"];
const isBurntPart = (row: DetailKey) => row === "burntBase" || row === "burntTraining";
const detailLine = "flex h-6 items-center whitespace-nowrap";
const macroOf = (row: DetailKey) => MACROS.find((macro) => macro.key === row);

/** El valor de una línea del detalle. Un día sin comidas solo tiene gastadas */
const DetailValue = ({ row, entry }: { row: DetailKey; entry: DayTotalsEntry | null }) => {
  const { t } = useTranslation();
  if (!entry || (!BURNT_ROWS.includes(row) && !entry.hasMeals)) return <Dash />;
  const { totals } = entry;
  if (row === "intake") return <Kcal value={totals.kcal} />;
  if (row === "burnt") return <Kcal value={totals.burnt} />;
  if (row === "burntBase") return <Kcal value={totals.burntBase} sub />;
  if (row === "burntTraining") return <Kcal value={totals.burntTraining} sub />;
  if (row === "balance") return <Balance value={totals.balance} />;
  const macro = macroOf(row);
  if (!macro) return null;
  return (
    <span title={`${t(macro.name)} (${t("data:dashboardTable.dayTotals.rows.macroUnits")})`} className="text-[13px] tabular-nums">
      <strong>{totals[macro.key].toFixed(1)}</strong>
      <span className="text-white-green/60"> · {Math.round(totals[macro.grams])} g</span>
    </span>
  );
};

// Símbolo de cada línea en las columnas de los días (en la de la media van los nombres). Su significado sale al pasar
// el ratón. Los macros llevan su letra, como en el resumen
const SYMBOLS: Record<BurntKey | "intake" | "balance", { icon: LucideIcon; hint: string }> = {
  burnt: { icon: Flame, hint: "data:dashboardTable.dayTotals.rows.burntHint" },
  burntBase: { icon: HeartPulse, hint: "data:dashboardTable.dayTotals.rows.burntBaseHint" },
  burntTraining: { icon: Dumbbell, hint: "data:dashboardTable.dayTotals.rows.burntTrainingHint" },
  intake: { icon: Utensils, hint: "data:dashboardTable.dayTotals.rows.intakeHint" },
  balance: { icon: Scale, hint: "data:dashboardTable.dayTotals.balanceHint" },
};

const DetailSymbol = ({ row }: { row: DetailKey }) => {
  const { t } = useTranslation();
  const macro = macroOf(row);
  if (macro) {
    const hint = `${t(macro.name)} (${t("data:dashboardTable.dayTotals.rows.macroUnits")})`;
    return (
      <span role="img" aria-label={hint} title={hint} className={`w-3 shrink-0 cursor-help text-center text-xs font-semibold ${macro.color}`}>
        {t(macro.letter)}
      </span>
    );
  }
  const { icon: Icon, hint } = SYMBOLS[row as keyof typeof SYMBOLS];
  return (
    <span role="img" aria-label={t(hint)} title={t(hint)} className="flex w-3 shrink-0 cursor-help justify-center text-white-green/60">
      <Icon className="size-3" aria-hidden />
    </span>
  );
};

// Línea vacía con la altura de la del rótulo "Media" y el botón, para que las líneas de los días queden a su altura
const captionSpacer = <span className="h-6 shrink-0" aria-hidden />;

const DetailDay = ({ entry }: { entry: DayTotalsEntry | null }) => (
  <div className="flex min-w-0 flex-1 flex-col overflow-hidden px-2">
    {captionSpacer}
    {DETAIL_ROWS.map((row) => (
      <div key={row} className={`${detailLine} gap-1.5`}>
        <DetailSymbol row={row} />
        <DetailValue row={row} entry={entry} />
      </div>
    ))}
  </div>
);

interface DetailAverageProps {
  average: DayTotals | null;
  caption: ReactNode;
  /** El botón de volver al resumen: en la línea del rótulo, para dejar todo el ancho a los nombres */
  button: ReactNode;
}

const DetailAverage = ({ average, caption, button }: DetailAverageProps) => {
  const { t } = useTranslation();
  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden pl-1.5 pr-2">
      <div className="flex h-6 shrink-0 items-center justify-between">
        {button}
        {/* Fuera de un contenedor flex: el self-start del rótulo no lo sube al borde de arriba */}
        <span className="leading-3">{caption}</span>
      </div>
      {DETAIL_ROWS.map((row) => {
        const macro = macroOf(row);
        return (
          <div key={row} className={`${detailLine} justify-between gap-2`}>
            {/* Las partes de las gastadas, sangradas y en pequeño bajo su total */}
            <span
              title={macro ? `${t(macro.name)} (${t("data:dashboardTable.dayTotals.rows.macroUnits")})` : undefined}
              className={`truncate ${isBurntPart(row) ? "pl-3 text-[10px]" : "pl-1 text-[11px]"} ${macro ? macro.color : "text-white-green/70"}`}
            >
              {t(macro ? macro.name : `data:dashboardTable.dayTotals.rows.${row}`)}
            </span>
            <DetailValue row={row} entry={average && { hasMeals: true, totals: average }} />
          </div>
        );
      })}
    </div>
  );
};

// ---------- Barra ----------

interface DayTotalsBarProps {
  dayDates: FromDate[];
  /** Contenedor con el scroll horizontal de la tabla: la barra lo sigue */
  scrollRef: RefObject<HTMLDivElement | null>;
  tableRef: RefObject<HTMLTableElement | null>;
}

/**
 * Barra pegada al borde de abajo de la pantalla mientras se ve la tabla, con las kcal ingeridas, el balance y los
 * g/kg de cada día, y su media. El botón de la izquierda la despliega en un resumen detallado (gastadas, con el basal y
 * el entreno por separado, ingeridas, balance y cada macro en g/kg y en gramos). Va fuera del contenedor con scroll horizontal (dentro, `sticky` se
 * pegaría a él y no a la pantalla): copia el ancho de las columnas de la tabla y sigue su scroll. Se muestra u oculta
 * desde la botonera de la planificación (PlaningToolbar); el detalle solo se abre desde aquí.
 */
const DayTotalsBar = ({ dayDates, scrollRef, tableRef }: DayTotalsBarProps) => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const isVisible = useAppSelector((state) => state.config.showRowsInTable.dayTotals);
  const isExpanded = useAppSelector((state) => state.config.dayTotalsExpanded);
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

  // Mismo desplazamiento horizontal que la tabla, también al volver a mostrarla
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const sync = () => {
      if (barRef.current) barRef.current.scrollLeft = scroller.scrollLeft;
    };
    sync();
    scroller.addEventListener("scroll", sync, { passive: true });
    return () => scroller.removeEventListener("scroll", sync);
  }, [scrollRef, layout, isVisible, isExpanded]);

  if (!isVisible || !layout) return null;

  const caption = (
    <span
      title={t("data:dashboardTable.dayTotals.averageHint")}
      className="h-3 cursor-help self-start text-[9px] font-semibold uppercase leading-3 tracking-wide text-white-green/60"
    >
      {t("data:dashboardTable.dayTotals.average")}
    </span>
  );
  const align = isExpanded ? "items-start" : "items-center";
  const expandButton = (
    <button
      type="button"
      onClick={() => dispatch(setDayTotalsExpanded(!isExpanded))}
      aria-expanded={isExpanded}
      aria-label={t(`data:dashboardTable.dayTotals.${isExpanded ? "shrink" : "expand"}`)}
      title={t(`data:dashboardTable.dayTotals.${isExpanded ? "shrink" : "expand"}`)}
      className="shrink-0 rounded p-1 text-white-green/70 transition-colors hover:bg-white-green/10 hover:text-white-green"
    >
      <ChevronsUpDown className="size-4" aria-hidden />
    </button>
  );

  return (
    <div className="sticky bottom-2 z-20 mt-2">
      <div
        ref={barRef}
        role="region"
        aria-label={t("data:dashboardTable.dayTotals.label")}
        className="overflow-hidden rounded-2xl bg-dark-green py-1.5 text-white-green shadow-lg"
      >
        <div
          className="grid"
          style={{
            width: layout.width,
            gridTemplateColumns: layout.columns.map((width) => `${width}px`).join(" "),
          }}
        >
          {/* Fija a la izquierda, como la columna de etiquetas de la tabla */}
          <div className={`sticky left-0 z-10 flex h-full gap-1 bg-dark-green ${isExpanded ? "" : "pl-1.5"} ${align}`}>
            {isExpanded ? (
              <DetailAverage average={average} caption={caption} button={expandButton} />
            ) : (
              <>
                {expandButton}
                <TotalsCell totals={average} caption={caption} />
              </>
            )}
          </div>
          {dayDates.map((date, i) => {
            const entry = days[i] ?? null;
            return (
              <div key={date.save()} className={`flex h-full border-l border-white-green/10 ${align}`}>
                {isExpanded ? (
                  <DetailDay entry={entry} />
                ) : (
                  <TotalsCell totals={entry?.hasMeals ? entry.totals : null} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DayTotalsBar;
