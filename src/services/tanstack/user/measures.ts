import { useMutation, useQuery } from "@tanstack/react-query";
import { queryKeys } from "../keys";
import { measureIdsOptions, type MeasureIds } from "../data/catalogIds";
import { supabase } from "@src/services/supabase/client";
import { fetchAllPages } from "@src/services/supabase/fetchAllPages";
import { useLanguageCode } from "@src/hooks/helpers/language";
import type { ViewInsert, ViewRow } from "@src/services/supabase/database";
import { queryClient } from "../queryClient";
import { useNotification } from "@src/store/slices/notification/hook";
import { useAppSelector } from "@src/store/store";
import FromDate from "@src/helpers/dates";
import { invalidateMacros } from "./macros";

// user_measurements también trae la definición de la medida (name, units...), que ya sale del catálogo
const USER_MEASURE_COLS = "client_id, measure_id, value, date" as const;

type UserMeasure = Pick<
  ViewRow<"user_measurements">,
  "client_id" | "measure_id" | "value" | "date"
>;
type UserMeasuresData = UserMeasure[];

const selectMeasuresFromAllMeasures = (
  languageCode: ReturnType<typeof useLanguageCode>,
) => {
  return `
        id,
        name: name->>${languageCode},
        units: units->>${languageCode},
        description: description->>${languageCode}
    ` as const;
};

const updateMeasuresQueries = (
  userId: string | null,
  updater: (oldData: UserMeasuresData) => UserMeasuresData,
) => {
  queryClient.setQueriesData<UserMeasuresData>(
    {
      queryKey: queryKeys({
        userId,
      }).user.measuresBase,
    },
    (oldData) => {
      if (!Array.isArray(oldData)) return oldData;
      return updater(oldData);
    },
  );
};

// El peso, el basal y el factor de actividad salen de las mediciones: se vuelven a pedir
export const invalidateMeasures = (userId: string | null) =>
  queryClient.invalidateQueries({ queryKey: queryKeys({ userId }).user.measuresBase });

const upsertUserMeasureInQueries = (
  oldData: UserMeasuresData,
  updateData: UserMeasure,
) => {
  if (updateData.measure_id == null) return oldData;
  let found = false;
  const updated = oldData.map((measure) => {
    if (
      measure.measure_id === updateData.measure_id &&
      measure.date === updateData.date
    ) {
      found = true;
      return {
        ...measure,
        ...updateData,
      };
    }
    return measure;
  });

  if (!found) {
    return [...updated, updateData];
  }

  return updated;
};

const updateUserMeasure = (updateData: UserMeasure) => {
  updateMeasuresQueries(updateData.client_id, (oldData) => {
    return upsertUserMeasureInQueries(oldData, updateData);
  });
};

const onMeasureSaved = (data: UserMeasure) => {
  updateUserMeasure(data);
  invalidateMeasures(data.client_id);
  // El peso y el BMR también cambian los macros
  invalidateMacros(data.client_id);
};

export const useFetchAllMeasures = () => {
  const languageCode = useLanguageCode();
  return useQuery({
    queryKey: queryKeys().data.measures,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("catalog_measurements")
        .select(selectMeasuresFromAllMeasures(languageCode));
      if (error) throw error;
      return data;
    },
  });
};

/** Los registros de cada medida, por su id y en orden de fecha. La que no tiene ninguno no aparece */
export type MeasuresById = Partial<Record<number, { date: string; value: number }[]>>;

const groupByMeasure = (rows: UserMeasure[]) => {
  const measures: MeasuresById = {};
  for (const { measure_id, date, value } of rows)
    (measures[measure_id] ??= []).push({ date, value: Number(value) });
  return measures;
};

export const useFetchUserMeasuresForDateRange = ({
  startDate,
  endDate,
  keepPrevious = false,
}: {
  startDate: FromDate;
  endDate: FromDate;
  /** Mientras llegan otras fechas del mismo cliente, sigue dando las de antes (isPlaceholderData) */
  keepPrevious?: boolean;
}) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const start = startDate.save();
  const end = endDate.save();

  return useQuery({
    queryKey: queryKeys({
      userId,
    }).user.measuresForDateRange(startDate, endDate),
    queryFn: async () => {
      if (!userId) return [];

      // En un año con pesajes diarios se pasa de las 1000 filas
      return fetchAllPages((from, to) =>
        supabase
          .from("user_measurements")
          .select(USER_MEASURE_COLS)
          .eq("client_id", userId)
          .gte("date", start)
          .lte("date", end)
          .order("date")
          .order("measure_id")
          .range(from, to),
      );
    },
    // La caché guarda la lista tal cual llega, que es la que corrigen las mutaciones
    select: groupByMeasure,
    enabled: !!userId,
    placeholderData: (previous, query) =>
      keepPrevious && query?.queryKey[2] === userId ? previous : undefined,
  });
};

// Limites para cazar errores de tecleo. PROVISIONAL: la base los comprobara tambien, porque la app guarda sola
export const MEASURE_RANGES = {
  weight: { min: 30, max: 250 },
  height: { min: 100, max: 230 },
  bodyFat: { min: 3, max: 60 },
} as const satisfies Partial<Record<keyof MeasureIds, { min: number; max: number }>>;

/**
 * Ultimo registro, hasta hoy, de cada medida que usa el calculo de energia. `data` va por id de medida;
 * la que no tiene registros no aparece
 */
export const useFetchLatestMeasures = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);

  return useQuery({
    queryKey: queryKeys({ userId }).user.measuresLatest,
    queryFn: async () => {
      if (!userId) return [];
      const today = new FromDate().save();
      const { weight, height, bodyFat, activityFactor } = await queryClient.ensureQueryData(measureIdsOptions);
      const results = await Promise.all(
        [weight, height, bodyFat, activityFactor].map((measureId) =>
          supabase
            .from("user_measurements")
            .select(USER_MEASURE_COLS)
            .eq("client_id", userId)
            .eq("measure_id", measureId)
            .lte("date", today)
            .order("date", { ascending: false })
            .limit(1),
        ),
      );
      return results.flatMap(({ data, error }) => {
        if (error) throw error;
        return data;
      });
    },
    // La lista puede tener varias de la misma medida: useInsertUserMeasure añade la nueva sin quitar la anterior
    select: (rows) => {
      const today = new FromDate().save();
      const latest: Record<number, { value: number; date: string }> = {};
      for (const { measure_id, value, date } of rows) {
        if (date > today) continue;
        if (!latest[measure_id] || date > latest[measure_id].date)
          latest[measure_id] = { value: Number(value), date };
      }
      return latest;
    },
    enabled: !!userId,
  });
};

const SEARCH_LIMIT = 50;

// Registros del cliente de las mediciones cuyo nombre (en el idioma actual) contiene el texto
export const useSearchUserMeasures = ({ search }: { search: string }) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const languageCode = useLanguageCode();
  const allMeasures = useFetchAllMeasures();
  const trimmed = search.trim().toLowerCase();
  // El nombre es JSON por idioma: se filtra el catálogo aquí y se consulta por ids
  const measureIds =
    allMeasures.data
      ?.filter((measure) => String(measure.name ?? "").toLowerCase().includes(trimmed))
      .map((measure) => measure.id) ?? [];

  return useQuery({
    queryKey: queryKeys({
      userId,
      language: languageCode,
    }).user.measuresSearch(trimmed),
    queryFn: async () => {
      if (!userId || measureIds.length === 0) return [];

      const { data, error } = await supabase
        .from("user_measurements")
        .select(USER_MEASURE_COLS)
        .eq("client_id", userId)
        .in("measure_id", measureIds)
        .order("date", { ascending: false })
        .limit(SEARCH_LIMIT);

      if (error) throw error;
      return data;
    },
    // Sin texto la búsqueda devolvería todas las mediciones
    enabled: !!userId && trimmed !== "" && allMeasures.isSuccess,
  });
};

export const useInsertUserMeasure = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  return useMutation({
    mutationKey: queryKeys({
      userId,
    }).user.measuresBase,
    mutationFn: async (
      insertData: Omit<ViewInsert<"user_measurements">, "client_id">,
    ) => {
      if (!userId) throw new Error("No authenticated user found");
      const { data, error } = await supabase
        .from("user_measurements")
        .insert({
          ...insertData,
          client_id: userId,
        })
        .select(USER_MEASURE_COLS)
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: onMeasureSaved,
  });
};

/** Corrige el valor de una medida que ya tiene registro ese día: la base solo admite uno por día */
export const useUpdateUserMeasure = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  return useMutation({
    mutationKey: queryKeys({
      userId,
    }).user.measuresBase,
    mutationFn: async ({
      measure_id,
      date,
      value,
    }: Pick<UserMeasure, "measure_id" | "date" | "value">) => {
      if (!userId) throw new Error("No authenticated user found");
      const { data, error } = await supabase
        .from("user_measurements")
        .update({ value })
        .eq("client_id", userId)
        .eq("measure_id", measure_id)
        .eq("date", date)
        .select(USER_MEASURE_COLS)
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: onMeasureSaved,
  });
};

export const useDeleteMeasures = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  return useMutation({
    mutationKey: queryKeys({
      userId,
    }).user.measuresBase,
    mutationFn: async ({
      measureId,
      date,
    }: {
      measureId: number;
      date: string;
    }) => {
      if (!userId) throw new Error("No authenticated user found");
      const { error } = await supabase
        .from("user_measurements")
        .delete()
        .eq("client_id", userId)
        .eq("measure_id", measureId)
        .eq("date", date);

      if (error) throw error;
    },
    onSuccess: (_, measureIds) => {
      // El peso y el BMR salen de las mediciones
      invalidateMacros(userId);
      if (!userId) return;
      updateMeasuresQueries(userId, (oldData) => {
        if (!oldData) return oldData;
        return oldData.filter(
          (measure) =>
            measureIds.measureId !== measure.measure_id ||
            measure.date !== measureIds.date,
        );
      });
      invalidateMeasures(userId);
    },
  });
};

export type MeasureChange = {
  measureId: number;
  /** null: se borra el registro */
  value: number | null;
  /** Ya hay un registro ese día: se corrige en vez de añadir otro */
  exists: boolean;
};

/**
 * Guarda varias medidas de un mismo día: añade, corrige o borra cada una. Da true si han entrado todas; de las que
 * fallan, avisa
 */
export const useSaveMeasures = () => {
  const insertMeasure = useInsertUserMeasure();
  const updateMeasure = useUpdateUserMeasure();
  const deleteMeasure = useDeleteMeasures();
  const { addMutationError } = useNotification();

  return async (date: string, changes: MeasureChange[]) => {
    const results = await Promise.allSettled(
      changes.map(({ measureId, value, exists }): Promise<unknown> => {
        if (value === null) return deleteMeasure.mutateAsync({ measureId, date });
        return (exists ? updateMeasure : insertMeasure).mutateAsync({
          measure_id: measureId,
          value,
          date,
        });
      }),
    );
    results.forEach((result) => {
      if (result.status === "rejected") addMutationError(result.reason);
    });
    return results.every(({ status }) => status === "fulfilled");
  };
};
