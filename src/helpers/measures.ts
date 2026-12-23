// Mediciones que usa la base para el metabolismo basal (get_bmr). Mismos ids y valores por defecto que ella
export const ACTIVITY_FACTOR_MEASURE_ID = 5;
export const DEFAULT_ACTIVITY_FACTOR = 1.4;

export interface DatedValue {
  /** YYYY-MM-DD */
  date: string;
  value: number;
}

const toDay = (date: string) => Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / 86_400_000;

/**
 * Valor de una medición en un rango de fechas (los dos extremos incluidos), resuelto como en get_bmr:
 * - con registros dentro, su media ponderada por los días que dura cada uno, hasta el siguiente o hasta el final
 *   del rango (lo que hay antes del primero no cuenta);
 * - sin ninguno dentro, la interpolación lineal al inicio del rango entre el anterior y el siguiente;
 * - si solo hay uno de los dos, ese; si no hay ninguno, el valor por defecto.
 * Si cambia get_bmr en la base, hay que cambiar esto con ella.
 */
export const measureValueForRange = (
  records: DatedValue[],
  startDate: string,
  endDate: string,
  fallback: number,
): number => {
  const start = toDay(startDate);
  const end = toDay(endDate) + 1;
  const sorted = records
    .map((record) => ({ day: toDay(record.date), value: record.value }))
    .sort((a, b) => a.day - b.day);

  const inside = sorted.filter((record) => record.day >= start && record.day < end);
  if (inside.length > 0) {
    let sum = 0;
    let days = 0;
    inside.forEach((record, index) => {
      const span = (inside[index + 1]?.day ?? end) - record.day;
      sum += record.value * span;
      days += span;
    });
    if (days > 0) return sum / days;
  }

  const before = sorted.filter((record) => record.day < start).pop();
  const after = sorted.find((record) => record.day >= end);
  if (before && after) {
    return before.value + ((after.value - before.value) * (start - before.day)) / (after.day - before.day);
  }
  return before?.value ?? after?.value ?? fallback;
};
