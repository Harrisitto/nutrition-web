import { useMemo } from "react";
import type FromDate from "@src/helpers/dates";
import { useFetchMacrosForDateRange } from "@src/services/tanstack/user/macros";
import { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";

export interface DayTotals {
  /** Kcal ingeridas: comidas más los HC de entreno y de carrera */
  kcal: number;
  /** Kcal gastadas: basal por factor de actividad, más el entreno */
  burnt: number;
  /** Metabolismo basal por el factor de actividad del cliente (bmr_kcal de la RPC) */
  burntBase: number;
  /** Kcal gastadas en el entreno (las de la fila "Kcal de entrenamiento") */
  burntTraining: number;
  /** Ingeridas menos gastadas */
  balance: number;
  /** g/kg del día */
  hc: number;
  prot: number;
  fat: number;
  /** Gramos del día */
  hcGrams: number;
  protGrams: number;
  fatGrams: number;
}

export interface DayTotalsEntry {
  /** Sin comidas, solo cuentan las gastadas: el resto, y el balance, serían solo el gasto sin nada planificado */
  hasMeals: boolean;
  totals: DayTotals;
}

const KEYS = ["kcal", "burnt", "burntBase", "burntTraining", "balance", "hc", "prot", "fat", "hcGrams", "protGrams", "fatGrams"] as const;

/**
 * Totales de cada día de la semana para la barra fija (RPC user_planning_days_macros). Un día sin datos es null. La
 * media es la de los días con comidas, también la de las gastadas, para que su balance sea la resta de las otras dos.
 */
const useDayTotals = (dayDates: FromDate[]) => {
  const dayMacros = useFetchMacrosForDateRange();
  const meals = useFetchPlaningMealsForDate();

  return useMemo(() => {
    const withMeals = new Set(meals.data?.map((meal) => meal.date) ?? []);
    const byDate = new Map(dayMacros.data?.map((day) => [day.date, day]) ?? []);

    const days: (DayTotalsEntry | null)[] = dayDates.map((date) => {
      const day = byDate.get(date.save());
      if (!day) return null;
      return {
        hasMeals: withMeals.has(date.save()),
        totals: {
          kcal: Number(day.total_intake_kcal ?? 0),
          burnt: Number(day.total_burnt_kcal ?? 0),
          burntBase: Number(day.bmr_kcal ?? 0),
          burntTraining: Number(day.total_burning_training_kcal ?? 0),
          balance: Number(day.final_kcal_balance ?? 0),
          hc: Number(day.total_eating_hc_per_kg ?? 0),
          prot: Number(day.total_eating_prot_per_kg ?? 0),
          fat: Number(day.total_eating_fat_per_kg ?? 0),
          hcGrams: Number(day.total_eating_hc ?? 0),
          protGrams: Number(day.total_eating_prot ?? 0),
          fatGrams: Number(day.total_eating_fat ?? 0),
        },
      };
    });

    const filled = days.flatMap((day) => (day?.hasMeals ? [day.totals] : []));
    const average: DayTotals | null = filled.length
      ? (Object.fromEntries(
          KEYS.map((key) => [key, filled.reduce((acc, day) => acc + day[key], 0) / filled.length]),
        ) as unknown as DayTotals)
      : null;

    return { days, average };
  }, [dayDates, dayMacros.data, meals.data]);
};

export default useDayTotals;
