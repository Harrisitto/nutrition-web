import { useState } from "react";
import FromDate from "@src/helpers/dates";
import { lastMonths, type Period, type PeriodInput } from "@src/helpers/period";

/** Meses que se eligen de un clic. De partida, el primero */
export const PRESETS = [3, 6, 12];
const MAX_DAYS = 2 * 366;

/** null si no se puede usar. Al teclear el año pasa por 0002, 0020... y serían siglos de semanas */
const toUsablePeriod = ({ startDate, endDate }: PeriodInput): Period | null => {
  if (!startDate || !endDate) return null;
  const start = new FromDate(startDate);
  const end = new FromDate(endDate);
  const days = start.daysUntil(end);
  return days >= 0 && days <= MAX_DAYS ? { start, end } : null;
};

/** Fechas que se ven en Medidas y en el Historial. Mientras lo escrito no valga, siguen las últimas que valían */
export const usePeriod = () => {
  const [input, setInput] = useState<PeriodInput>(() => lastMonths(PRESETS[0]));
  const [period, setPeriod] = useState<Period>(() => ({
    start: new FromDate(input.startDate),
    end: new FromDate(input.endDate),
  }));

  return {
    input,
    period,
    isValid: toUsablePeriod(input) !== null,
    change: (next: PeriodInput) => {
      setInput(next);
      const usable = toUsablePeriod(next);
      if (usable) setPeriod(usable);
    },
  };
};

export type PeriodState = ReturnType<typeof usePeriod>;
