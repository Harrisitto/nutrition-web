import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import FromDate from "@src/helpers/dates";
import { useFormat } from "./format";

const GREEN = "#455e19"; // nutrition-green
const MUTED = "#6b7360";
const GRID = "#dfe4d6";
const MARKER = "#9aa38a";

export type TimelineSeries = {
  key: string;
  label: string;
  /** Fechas "YYYY-MM-DD" */
  points: { date: string; value: number }[];
  /** Lo que tocaba, no lo medido: a trazos y sin puntos */
  isExpected?: boolean;
  /** Junto al último punto */
  endLabel?: string;
};

export type TimelineMarker = { date: string; label: string };

const SIZES = {
  large: { height: "h-80", yTicks: 5, xTicks: 9, right: 100, hasMarkerLabels: true },
  small: { height: "h-48", yTicks: 4, xTicks: 4, right: 72, hasMarkerLabels: false },
} as const;

/** Con más puntos, los círculos se pisan y tapan la línea */
const MAX_DOTS = 45;
/** Lo que ocupa el texto de un cambio de pauta, sobre el ancho de la gráfica grande */
const MARKER_LABEL_WIDTH = 0.24;
const MARKER_LANES = 3;

/** Marcas redondas que abarcan todos los valores, y con cuántos decimales se escriben */
const valueScale = (values: number[], count: number) => {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const rough = (max - min || Math.abs(max) * 0.02 || 1) / (count - 1);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? rough;
  let first = Math.floor(min / step);
  let last = Math.ceil(max / step);
  // Todos iguales: la línea queda en medio
  if (first === last) {
    first -= 1;
    last += 1;
  }
  const decimals = [0, 1, 2, 3].find((n) => Number.isInteger(Number((step * 10 ** n).toFixed(6)))) ?? 3;
  return {
    ticks: Array.from({ length: last - first + 1 }, (_, i) =>
      Number(((first + i) * step).toFixed(6)),
    ),
    decimals,
  };
};

/** Un lunes cada tantas semanas, para que no pasen de `count` */
const dayTicks = (days: number, count: number) => {
  const step = Math.max(1, Math.ceil(days / 7 / (count - 1))) * 7;
  return Array.from({ length: Math.floor(days / step) + 1 }, (_, i) => i * step);
};

/** Fila de cada texto para que no se pisen; null si no cabe, y entonces solo se ve la línea */
const markerLanes = (positions: number[]) => {
  const ends: number[] = Array(MARKER_LANES).fill(-Infinity);
  return positions.map((position) => {
    // Cerca del borde derecho el texto va hacia la izquierda
    const from = Math.min(position, 1 - MARKER_LABEL_WIDTH);
    const lane = ends.findIndex((end) => end <= from);
    if (lane === -1) return null;
    ends[lane] = from + MARKER_LABEL_WIDTH;
    return lane;
  });
};

/**
 * Evolución de una o varias series que comparten escala, con una línea vertical en cada cambio de pauta. El eje va por
 * días: dos medidas separadas por un mes no salen pegadas
 */
export const TimelineChart = ({
  title,
  start,
  end,
  series,
  markers,
  size = "small",
  formatValue,
  formatDate,
}: {
  /** Lo que lee un lector de pantalla */
  title: string;
  /** Un lunes, "YYYY-MM-DD" */
  start: string;
  end: string;
  /** Con algún punto entre las dos fechas */
  series: TimelineSeries[];
  markers: TimelineMarker[];
  size?: keyof typeof SIZES;
  formatValue: (value: number) => string;
  /** La fecha en el recuadro al pasar por encima */
  formatDate: (date: string) => string;
}) => {
  const format = useFormat();
  const { height, yTicks, xTicks, right, hasMarkerLabels } = SIZES[size];
  const origin = new FromDate(start);
  const dayOf = (date: string) => origin.daysUntil(new FromDate(date));
  const dateOf = (day: number) => origin.incrementDay(day).save();
  // Una semana como mínimo: con un solo día no habría eje
  const days = Math.max(7, dayOf(end));

  const rows = new Map<number, Record<string, number>>();
  series.forEach(({ key, points }) =>
    points.forEach(({ date, value }) => {
      const day = dayOf(date);
      rows.set(day, { ...rows.get(day), day, [key]: value });
    }),
  );
  const { ticks, decimals } = valueScale(
    series.flatMap(({ points }) => points.map(({ value }) => value)),
    yTicks,
  );
  const span = ticks[ticks.length - 1] - ticks[0];

  // Dos finales a la misma altura se pisarían: se queda el primero; el otro sigue en la leyenda y al pasar por encima
  const endLabels = series.reduce<{ day: number; value: number; text: string }[]>(
    (labels, { points, endLabel }) => {
      const last = points[points.length - 1];
      if (!endLabel || !last) return labels;
      const collides = labels.some(({ value }) => Math.abs(value - last.value) / span < 0.08);
      return collides
        ? labels
        : [...labels, { day: dayOf(last.date), value: last.value, text: endLabel }];
    },
    [],
  );

  const lines = markers.map((marker) => ({ ...marker, day: dayOf(marker.date) }));
  const lanes = hasMarkerLabels ? markerLanes(lines.map(({ day }) => day / days)) : [];
  const usedLanes = Math.max(0, ...lanes.map((lane) => (lane === null ? 0 : lane + 1)));

  return (
    <div role="img" aria-label={title} className={`w-full min-w-0 ${height}`}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
        <LineChart
          data={[...rows.values()].sort((a, b) => a.day - b.day)}
          margin={{ top: 12 + usedLanes * 16, right, left: 0, bottom: 0 }}
        >
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis
            dataKey="day"
            type="number"
            domain={[0, days]}
            ticks={dayTicks(days, xTicks)}
            tickFormatter={(day: number) => format.dayMonth(dateOf(day))}
            tick={{ fill: MUTED, fontSize: 12 }}
            axisLine={{ stroke: GRID }}
            tickLine={false}
          />
          <YAxis
            type="number"
            domain={[ticks[0], ticks[ticks.length - 1]]}
            ticks={ticks}
            interval={0}
            tickFormatter={(value: number) => format.fixed(value, decimals)}
            tick={{ fill: MUTED, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={44}
          />
          {lines.map(({ date, label, day }, index) => {
            const lane = lanes[index] ?? null;
            const isNearEnd = day / days > 1 - MARKER_LABEL_WIDTH;
            return (
              <ReferenceLine
                key={date}
                x={day}
                stroke={MARKER}
                label={
                  lane === null
                    ? undefined
                    : {
                        value: label,
                        position: isNearEnd ? "insideTopRight" : "insideTopLeft",
                        dy: -22 - lane * 16,
                        fill: MUTED,
                        fontSize: 12,
                        // En pantallas estrechas no caben: quedan las líneas y las fechas de la tabla
                        className: "hidden sm:block",
                      }
                }
              />
            );
          })}
          <Tooltip
            cursor={{ stroke: MUTED, strokeWidth: 1 }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              return (
                <div className="rounded-lg border border-nutrition-green/20 bg-white px-3 py-2 text-xs text-text-muted shadow-md">
                  <p>{formatDate(dateOf(Number(label)))}</p>
                  {payload.map(({ dataKey, value }) => {
                    const item = series.find(({ key }) => key === dataKey);
                    return (
                      item && (
                        <p key={item.key}>
                          <span className="text-sm font-semibold text-text-title">
                            {formatValue(Number(value))}
                          </span>{" "}
                          {item.label}
                        </p>
                      )
                    );
                  })}
                </div>
              );
            }}
          />
          {series.map(({ key, label, points, isExpected }) => (
            <Line
              key={key}
              name={label}
              dataKey={key}
              type="linear"
              stroke={isExpected ? MUTED : GREEN}
              strokeWidth={2}
              strokeDasharray={isExpected ? "6 5" : undefined}
              dot={
                isExpected || points.length > MAX_DOTS
                  ? false
                  : { r: 4, fill: GREEN, stroke: "#fff", strokeWidth: 2 }
              }
              activeDot={{ r: 5, fill: isExpected ? MUTED : GREEN, stroke: "#fff", strokeWidth: 2 }}
              connectNulls
              isAnimationActive={false}
            />
          ))}
          {endLabels.map(({ day, value, text }) => (
            <ReferenceDot
              key={text}
              x={day}
              y={value}
              r={0}
              label={{ value: text, position: "right", offset: 10, fill: "#14190b", fontSize: 12, fontWeight: 600 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
