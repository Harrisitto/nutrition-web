import FromDate from "./dates";
import { weekStarts, weeklyTrend } from "./period";

/**
 * El peso real de un cliente frente al que tocaba con lo planificado. Funciones puras: el peso esperado de cada semana
 * llega ya calculado (services/tanstack/user/weightWeeks.ts) y empieza de nuevo con cada pauta
 */

/** Kcal que equivalen a un kilo de peso. PROVISIONAL: el peso esperado se hará en la base, y tiene que salir de ella */
export const KCAL_PER_KG = 7700;

/** Lo que puede moverse un peso por el agua */
export const WATER_KG = 0.5;

/** El aviso: tres semanas seguidas a más de medio kilo de lo esperado y hacia el mismo lado */
const ALERT_KG = 0.5;
const ALERT_WEEKS = 3;
/** Las dos primeras semanas con peso son la referencia de la que sale el esperado: no cuentan para el aviso */
const REFERENCE_WEEKS = 2;

export type WeightWeek = {
  /** Lunes, "YYYY-MM-DD" */
  weekStart: string;
  /** Media de la semana; null sin pesajes */
  weightKg: number | null;
  weighIns: number;
  /** El que tocaba con lo planificado; null si no se puede calcular */
  expectedKg: number | null;
};

export type ComparableWeek = WeightWeek & { weightKg: number; expectedKg: number };

/**
 * Semanas que se pueden comparar de la pauta que empezó en `planFrom`: las enteras (si empieza a mitad de semana, esa
 * mezcla dos pautas) y con peso. Una semana sin peso no cuenta, pero lo planificado en ella ya va en el esperado
 */
export const comparableWeeks = (weeks: WeightWeek[], planFrom: string): ComparableWeek[] =>
  weeks
    .filter(
      (week): week is ComparableWeek =>
        week.weekStart >= planFrom && week.weightKg !== null && week.expectedKg !== null,
    )
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart));

/** Kg de más (o de menos, en negativo) si toca avisar; null si no */
export const weightAlert = (weeks: ComparableWeek[]): number | null => {
  const gaps = weeks
    .slice(REFERENCE_WEEKS)
    .slice(-ALERT_WEEKS)
    .map(({ weightKg, expectedKg }) => weightKg - expectedKg);
  const isOff =
    gaps.length === ALERT_WEEKS &&
    (gaps.every((gap) => gap > ALERT_KG) || gaps.every((gap) => gap < -ALERT_KG));
  return isOff ? gaps[gaps.length - 1] : null;
};

export type WeightComparison = {
  days: number;
  actualKg: number;
  expectedKg: number;
  gapKg: number;
  /** Lo que gasta de más o de menos de lo calculado (kcal/día), de 5 en 5 */
  correctionKcal: number;
  /** Cuánto cambiaría la corrección si uno de los dos pesos llevara medio kilo de agua */
  waterKcal: number;
};

/** Lo que ha cambiado el peso entre dos semanas y lo que tocaba; null si la segunda no es posterior */
export const compareWeeks = (from: ComparableWeek, to: ComparableWeek): WeightComparison | null => {
  const days = new FromDate(from.weekStart).daysUntil(new FromDate(to.weekStart));
  if (days <= 0) return null;
  const actualKg = to.weightKg - from.weightKg;
  const expectedKg = to.expectedKg - from.expectedKg;
  const perDay = (kg: number) => (kg * KCAL_PER_KG) / days;

  return {
    days,
    actualKg,
    expectedKg,
    gapKg: actualKg - expectedKg,
    // «|| 0» para no enseñar un cero negativo
    correctionKcal: Math.round(perDay(expectedKg - actualKg) / 5) * 5 || 0,
    waterKcal: Math.round(perDay(WATER_KG)),
  };
};

export type WeeklyWeight = Pick<WeightWeek, "weekStart" | "weighIns"> & { weightKg: number };

/** Media de cada semana con pesajes, de la más antigua a la más reciente */
export const weeklyWeights = (weighIns: { date: string; value: number }[]): WeeklyWeight[] => {
  const byWeek = new Map<string, number[]>();
  weighIns.forEach(({ date, value }) => {
    const monday = new FromDate(date).thisMonday().save();
    byWeek.set(monday, [...(byWeek.get(monday) ?? []), Number(value)]);
  });
  return [...byWeek]
    .map(([weekStart, kg]) => ({
      weekStart,
      weightKg: kg.reduce((sum, value) => sum + value, 0) / kg.length,
      weighIns: kg.length,
    }))
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart));
};

export type WeightSummary = {
  /** Semanas que empiezan en el periodo, con peso o sin él */
  weeks: number;
  weeksWithWeight: number;
  firstKg: number | null;
  lastKg: number | null;
  /** Kg por semana, por la recta que mejor se ajusta a todas: no depende solo de la primera y la última */
  perWeekKg: number | null;
};

/**
 * Cómo ha ido el peso desde `from` (incluido) hasta `until` (sin incluir). La semana en la que cae `from`, si no es
 * lunes, mezcla dos pautas y se queda en la anterior
 */
export const summarizeWeights = (
  weights: WeeklyWeight[],
  from: string,
  until: string,
): WeightSummary => {
  const isIn = (weekStart: string) => weekStart >= from && weekStart < until;
  const inPeriod = weights.filter(({ weekStart }) => isIn(weekStart));
  const start = new FromDate(from);
  const end = new FromDate(until).incrementDay(-1);

  return {
    weeks: weekStarts({ start, end }).filter(isIn).length,
    weeksWithWeight: inPeriod.length,
    firstKg: inPeriod[0]?.weightKg ?? null,
    lastKg: inPeriod.at(-1)?.weightKg ?? null,
    perWeekKg: weeklyTrend(
      inPeriod.map(({ weekStart, weightKg }): [string, number] => [weekStart, weightKg]),
      { start, end },
    ),
  };
};
