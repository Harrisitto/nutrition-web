import { useQuery } from "@tanstack/react-query";
import FromDate from "@src/helpers/dates";
import { weekStarts, type Period } from "@src/helpers/period";
import { useAppSelector } from "@src/store/store";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";
import { dayMacrosOptions, mealMacrosOptions } from "./macros";
import { racesForDateRangeOptions } from "./races";

// Ids de catalog_meals. PROVISIONAL: qué días cuentan como planificados lo tiene que decir la base
const BREAKFAST = 1;
const LUNCH = 4;
const DINNER = 6;

export type PlannedWeek = {
  /** Lunes, "YYYY-MM-DD" */
  weekStart: string;
  plannedDays: number;
  /** Media diaria en g/kg de los días planificados, con el intra y las tomas de carrera. null si no hay ninguno */
  perKg: { hc: number; prot: number; fat: number } | null;
};

/** Un día está planificado con desayuno, comida y cena. El de una carrera, con desayuno y cena */
const isPlanned = (mealIds: Set<number> | undefined, isRaceDay: boolean) =>
  !!mealIds &&
  mealIds.has(BREAKFAST) &&
  mealIds.has(DINNER) &&
  (isRaceDay || mealIds.has(LUNCH));

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * Lo planificado cada semana de un periodo, de lunes a domingo.
 *
 * PROVISIONAL: se pide semana a semana, porque la base usa un solo peso para todo el rango y así los g/kg son los mismos
 * que en la planificación. Cuando la base dé las semanas ya hechas, con su peso esperado, solo cambia el queryFn.
 */
export const useFetchPlannedWeeks = (period: Period) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const mondays = weekStarts(period);
  const start = mondays[0];
  const end = new FromDate(mondays[mondays.length - 1]).thisSunday().save();

  return useQuery({
    queryKey: queryKeys({ userId }).user.plannedWeeks(start, end),
    queryFn: async (): Promise<PlannedWeek[]> => {
      const [meals, races, weeks] = await Promise.all([
        queryClient.fetchQuery(mealMacrosOptions({ userId, start, end })),
        queryClient.fetchQuery(racesForDateRangeOptions({ userId, start, end })),
        Promise.all(
          mondays.map((monday) =>
            queryClient.fetchQuery(
              dayMacrosOptions({
                userId,
                start: monday,
                end: new FromDate(monday).thisSunday().save(),
              }),
            ),
          ),
        ),
      ]);
      const mealsByDate = new Map<string, Set<number>>();
      meals.forEach(({ date, meal_id }) =>
        mealsByDate.set(date, (mealsByDate.get(date) ?? new Set()).add(meal_id)),
      );
      const raceDates = new Set(races.map(({ date }) => date));

      return weeks.map((days, index) => {
        const planned = days.filter(({ date }) =>
          isPlanned(mealsByDate.get(date), raceDates.has(date)),
        );
        return {
          weekStart: mondays[index],
          plannedDays: planned.length,
          perKg:
            planned.length === 0
              ? null
              : {
                  hc: mean(planned.map((day) => Number(day.total_eating_hc_per_kg ?? 0))),
                  prot: mean(planned.map((day) => Number(day.total_eating_prot_per_kg ?? 0))),
                  fat: mean(planned.map((day) => Number(day.total_eating_fat_per_kg ?? 0))),
                },
        };
      });
    },
    enabled: !!userId,
    // Al cambiar de fechas se siguen viendo las de antes, salvo que sean de otro cliente
    placeholderData: (previous, query) =>
      query?.queryKey[2] === userId ? previous : undefined,
  });
};
