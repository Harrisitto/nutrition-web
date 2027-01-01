import FromDate from "./dates";
import { regressionSlope } from "./statistics";

// Fechas a medianoche local, ambas incluidas
export type Period = { start: FromDate; end: FromDate };

export type PeriodInput = { startDate: string; endDate: string };

// Semana (lunes a domingo) que contiene la fecha
export const weekPeriod = (date: FromDate): Period => {
  const { start, end } = date.weekRange();
  return { start: new FromDate(start), end: new FromDate(end) };
};

// Valor del RangeDate ("YYYY-MM-DD"): si falta una fecha se usa la otra, sin ninguna la semana
// actual, y si estan al reves se intercambian
export const toPeriod = ({ startDate, endDate }: PeriodInput): Period => {
  if (!startDate && !endDate) return weekPeriod(new FromDate());
  const start = new FromDate(startDate || endDate);
  const end = new FromDate(endDate || startDate);
  return start.save() <= end.save() ? { start, end } : { start: end, end: start };
};

/**
 * Cambio por semana de la recta de regresion de los valores por fecha ("YYYY-MM-DD").
 * Null sin al menos dos fechas distintas.
 */
export const weeklyTrend = (values: Iterable<[string, number]>, period: Period) => {
  const points = [...values].map(([date, y]) => ({
    x: period.start.daysUntil(new FromDate(date)),
    y,
  }));
  const slope = regressionSlope(points);
  return slope === null ? null : slope * 7;
};

export const isInPeriod = (date: FromDate, { start, end }: Period) => {
  const day = date.save();
  return day >= start.save() && day <= end.save();
};

/** Los últimos `months` meses, hasta hoy */
export const lastMonths = (months: number): PeriodInput => {
  const end = new FromDate();
  const start = new FromDate(end);
  start.setMonth(start.getMonth() - months);
  return { startDate: start.save(), endDate: end.save() };
};

/** Las semanas enteras que toca el periodo, por su lunes ("YYYY-MM-DD"), de la más antigua a la más reciente */
export const weekStarts = ({ start, end }: Period) => {
  const mondays: string[] = [];
  for (let monday = start.thisMonday(); monday.save() <= end.save(); monday = monday.incrementDay(7))
    mondays.push(monday.save());
  return mondays;
};
