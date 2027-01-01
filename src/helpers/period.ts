import FromDate from "./dates";
import { regressionSlope } from "./statistics";

/** Lo que maneja el RangeDate: dos "YYYY-MM-DD", o vacías */
export type PeriodInput = { startDate: string; endDate: string };

/** Un tramo de días, con el primero y el último incluidos, a medianoche local */
class Period {
  readonly start: FromDate;
  readonly end: FromDate;

  constructor(start: FromDate, end: FromDate) {
    this.start = start;
    this.end = end;
  }

  /** La semana de la fecha, de lunes a domingo */
  static week(date: FromDate): Period {
    const { start, end } = date.weekRange();
    return new Period(new FromDate(start), new FromDate(end));
  }

  /** Los últimos `months` meses, hasta hoy */
  static lastMonths(months: number): Period {
    const end = new FromDate(new FromDate().save());
    const start = new FromDate(end);
    start.setMonth(start.getMonth() - months);
    return new Period(start, end);
  }

  /** Si falta una fecha se usa la otra; sin ninguna, la semana actual; y si están al revés se intercambian */
  static fromInput({ startDate, endDate }: PeriodInput): Period {
    if (!startDate && !endDate) return Period.week(new FromDate());
    const start = new FromDate(startDate || endDate);
    const end = new FromDate(endDate || startDate);
    return start.save() <= end.save() ? new Period(start, end) : new Period(end, start);
  }

  toInput(): PeriodInput {
    return { startDate: this.start.save(), endDate: this.end.save() };
  }

  contains(date: FromDate): boolean {
    const day = date.save();
    return day >= this.start.save() && day <= this.end.save();
  }

  /** En tramos seguidos de `maxDays` como mucho */
  split(maxDays: number): Period[] {
    const parts: Period[] = [];
    for (let start = this.start; start.save() <= this.end.save(); start = start.incrementDay(maxDays)) {
      const end = start.incrementDay(maxDays - 1);
      parts.push(new Period(start, end.save() < this.end.save() ? end : this.end));
    }
    return parts;
  }

  /** Las semanas enteras que toca, por su lunes ("YYYY-MM-DD"), de la más antigua a la más reciente */
  weekStarts(): string[] {
    const mondays: string[] = [];
    for (
      let monday = this.start.thisMonday();
      monday.save() <= this.end.save();
      monday = monday.incrementDay(7)
    )
      mondays.push(monday.save());
    return mondays;
  }

  /**
   * Cambio por semana de la recta de regresión de los valores por fecha ("YYYY-MM-DD").
   * Null sin al menos dos fechas distintas.
   */
  weeklyTrend(values: Iterable<[string, number]>): number | null {
    const points = [...values].map(([date, y]) => ({
      x: this.start.daysUntil(new FromDate(date)),
      y,
    }));
    const slope = regressionSlope(points);
    return slope === null ? null : slope * 7;
  }
}

export default Period;
