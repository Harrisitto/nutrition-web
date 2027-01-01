import { queryOptions, useQuery } from "@tanstack/react-query";
import FromDate from "@src/helpers/dates";
import Period from "@src/helpers/period";
import { useAppSelector } from "@src/store/store";
import { supabase } from "@src/services/supabase/client";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";
import { dayMacrosOptions, MAX_RANGE_DAYS } from "./macros";
import { racesForDateRangeOptions } from "./races";

/** En g/kg, con el intra y las tomas de carrera */
type MacrosPerKg = { hc: number; prot: number; fat: number };

export type PlannedDay = {
  /** "YYYY-MM-DD" */
  date: string;
  /** Nombre de la carrera de ese día */
  race: string | null;
  /** null si no está planificado */
  perKg: MacrosPerKg | null;
};

export type PlannedWeek = {
  /** Lunes, "YYYY-MM-DD" */
  weekStart: string;
  /** De lunes a domingo */
  days: PlannedDay[];
  /** Media de los días planificados. null si no hay ninguno */
  perKg: MacrosPerKg | null;
};

/**
 * Los días planificados ("YYYY-MM-DD") entre dos fechas, incluidas. Cuáles cuentan lo dice la base, según lo que el cliente
 * suele comer. Los rangos largos se piden por tramos
 */
const plannedDatesOptions = ({ userId, start, end }: { userId: string | null; start: string; end: string }) =>
  queryOptions({
    queryKey: queryKeys({ userId }).user.plannedDates(start, end),
    queryFn: async () => {
      if (!userId) throw new Error("User ID is required to fetch the planned days");
      const parts = await Promise.all(
        new Period(new FromDate(start), new FromDate(end)).split(MAX_RANGE_DAYS).map(async (part) => {
          const { data, error } = await supabase.rpc("user_planning_days_planned", {
            p_client_id: userId,
            p_start_date: part.start.save(),
            p_end_date: part.end.save(),
          });
          if (error) throw error;
          return data;
        }),
      );
      return parts.flat().map(({ date }) => date);
    },
    enabled: !!userId,
  });

/** Cuántos días hay planificados desde una fecha, contando los 60 siguientes. Sin fecha ("") no pregunta */
export const useCountPlannedDays = (from: string) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const end = from && new FromDate(from).incrementDay(MAX_RANGE_DAYS - 1).save();
  const options = plannedDatesOptions({ userId, start: from, end });
  return useQuery({ ...options, enabled: !!userId && from !== "", select: (dates) => dates.length });
};

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * Lo planificado cada semana de un periodo, de lunes a domingo.
 *
 * PROVISIONAL: se pide semana a semana, porque la base usa un solo peso para todo el rango y así los g/kg son los mismos
 * que en la planificación. Cuando la base dé las semanas ya hechas, con su peso esperado, solo cambia el queryFn.
 */
export const useFetchPlannedWeeks = (period: Period) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const mondays = period.weekStarts();
  const start = mondays[0];
  const end = new FromDate(mondays[mondays.length - 1]).thisSunday().save();

  return useQuery({
    queryKey: queryKeys({ userId }).user.plannedWeeks(start, end),
    queryFn: async (): Promise<PlannedWeek[]> => {
      const [dates, races, weeks] = await Promise.all([
        queryClient.fetchQuery(plannedDatesOptions({ userId, start, end })),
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
      const plannedDates = new Set(dates);
      const raceNames = new Map(races.map(({ date, name }) => [date, name]));

      return mondays.map((monday, index) => {
        const macrosByDate = new Map(weeks[index].map((day) => [day.date, day]));
        const days = Array.from({ length: 7 }, (_, offset): PlannedDay => {
          const date = new FromDate(monday).incrementDay(offset).save();
          const macros = macrosByDate.get(date);
          return {
            date,
            race: raceNames.get(date) ?? null,
            perKg:
              macros && plannedDates.has(date)
                ? {
                    hc: Number(macros.total_eating_hc_per_kg ?? 0),
                    prot: Number(macros.total_eating_prot_per_kg ?? 0),
                    fat: Number(macros.total_eating_fat_per_kg ?? 0),
                  }
                : null,
          };
        });
        const planned = days.flatMap(({ perKg }) => (perKg ? [perKg] : []));
        return {
          weekStart: monday,
          days,
          perKg:
            planned.length === 0
              ? null
              : {
                  hc: mean(planned.map(({ hc }) => hc)),
                  prot: mean(planned.map(({ prot }) => prot)),
                  fat: mean(planned.map(({ fat }) => fat)),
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
