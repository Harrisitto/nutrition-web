import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../keys";
import { supabase } from "@src/services/supabase/client";
import FromDate from "@src/helpers/dates";
import { kcalByDate, trainingIntakeKcal } from "@src/helpers/nutrition";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { useNotification } from "@src/store/slices/notification/hook";
import { useAppSelector } from "@src/store/store";
import { invalidateMacros } from "./macros";
import { useInvalidateMeals } from "./meals";

type Planing = ReturnType<typeof useFetchPlanning>["data"];
type PlanningData = NonNullable<Planing>;

const selectFromPlaning = () => {
  return `*` as const;
};

export const fetchPlanningWeek = async ({
  userId,
  dateRange,
}: {
  userId: string;
  dateRange: { start: string; end: string };
}) => {
  if (!userId) return [];
  const { data, error } = await supabase
    .from("user_planning_days")
    .select(selectFromPlaning())
    .eq("client_id", userId)
    .gte("date", dateRange.start)
    .lte("date", dateRange.end)
    .order("date");
  if (error) throw error;
  return data || [];
};

/** Si el día tiene algo escrito: su fila puede existir vacía (se crea al ponerle una comida) */
export const hasPlanningContent = (day: PlanningData[number]) =>
  !!day.training_kcal ||
  !!day.training_hc?.some((hc) => hc > 0) ||
  !!day.comment ||
  !!day.event ||
  !!day.custom_url ||
  !!day.document_id;

export const useFetchPlanning = ({
  forDate,
}: {
  forDate?: FromDate;
} = {}) => {
  const savedDate = useAppSelector((state) => state.config.selectedDay);

  // Garantiza que paramStartDate sea siempre una instancia de FromDate
  const paramStartDate = new FromDate(forDate || savedDate);

  return useFetchPlanningForDateRange({
    startDate: paramStartDate.thisMonday(),
    endDate: paramStartDate.thisSunday(),
  });
};

// Días planificados entre dos fechas (ambas incluidas). Con un rango de lunes a domingo
// comparte la clave con useFetchPlanning, así que las mutaciones también lo actualizan
const planningForDateRangeOptions = ({
  userId,
  start,
  end,
}: {
  userId: string | null;
  start: string;
  end: string;
}) =>
  queryOptions({
    queryKey: queryKeys({ userId }).user.planing(start, end),
    queryFn: async () =>
      fetchPlanningWeek({
        userId: userId || "",
        dateRange: { start, end },
      }),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

export const useFetchPlanningForDateRange = ({
  startDate,
  endDate,
}: {
  startDate: FromDate;
  endDate: FromDate;
}) => {
  const user = useAppSelector((state) => state.config.selectedUserId);
  return useQuery(
    planningForDateRangeOptions({ userId: user, start: startDate.save(), end: endDate.save() }),
  );
};

// Kcal ingeridas durante los entrenamientos (4 × HC de cada hora), por fecha ("YYYY-MM-DD")
export const useFetchTrainingKcalForDateRange = ({
  startDate,
  endDate,
}: {
  startDate: FromDate;
  endDate: FromDate;
}) => {
  const user = useAppSelector((state) => state.config.selectedUserId);
  return useQuery({
    ...planningForDateRangeOptions({ userId: user, start: startDate.save(), end: endDate.save() }),
    select: (days) => kcalByDate(days, trainingIntakeKcal),
  });
};

const SEARCH_LIMIT = 50;

// Entre comillas dobles las comas y paréntesis del texto no rompen el filtro or() de PostgREST
const orIlikeValue = (search: string) => `"%${search.replace(/[\\"]/g, "\\$&")}%"`;

// Días del cliente cuyo comentario o evento contiene el texto, del más reciente al más antiguo
export const useSearchPlanning = ({ search }: { search: string }) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const trimmed = search.trim();

  return useQuery({
    queryKey: queryKeys({ userId }).user.planingSearch(trimmed),
    queryFn: async () => {
      if (!userId) return [];
      const value = orIlikeValue(trimmed);
      const { data, error } = await supabase
        .from("user_planning_days")
        .select(selectFromPlaning())
        .eq("client_id", userId)
        .or(
          `comment.ilike.${value},event.ilike.${value}`,
        )
        .order("date", { ascending: false })
        .limit(SEARCH_LIMIT);
      if (error) throw error;
      return data || [];
    },
    // Sin texto la búsqueda devolvería todos los días
    enabled: !!userId && trimmed !== "",
  });
};

/**
 * Inserta o reemplaza el día dentro de la lista semanal cacheada.
 * `oldData.map()` por sí solo descarta los días que aún no existían en la
 * caché (los que se acaban de crear en la BBDD), y eso dejaba a
 * `TrainingHcRow` leyendo siempre un array vacío.
 */
const upsertDayInWeek = (week: PlanningData, day: PlanningData[number]) => {
  const index = week.findIndex((el) => el.date === day.date);
  if (index === -1) {
    return [...week, day].sort((a, b) => a.date.localeCompare(b.date));
  }
  const next = [...week];
  next[index] = day;
  return next;
};

export const useMutatePlaning = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const languageCode = useLanguageCode();
  const queryClient = useQueryClient();
  const { addMutationError } = useNotification();

  const weekQueryKey = (date: FromDate) => {
    const { start, end } = date.weekRange();
    return queryKeys({
      userId,
      language: languageCode,
    }).user.planing(start, end);
  };

  const mutation = useMutation({
    mutationKey: queryKeys({
      userId,
      language: languageCode,
    }).user.planingBase,
    mutationFn: async (upsertData: {
      date: FromDate;
      training_hc?: number[];
      training_kcal?: number;
      comment?: string;
      event?: string;
      custom_url?: string | null;
      // Documento del nutricionista adjunto al día (nutritionist_documents.id), null lo quita
      document_id?: string | null;
    }) => {
      if (!userId)
        throw new Error("User ID is required to insert planing data");
      // Solo las columnas que vienen: las demás no cambian (o toman su valor por defecto si el día es nuevo)
      const { date, ...values } = upsertData;
      const { data, error } = await supabase
        .rpc("user_planning_days_upsert", {
          p_client_id: userId,
          p_date: date.save(),
          p_values: values,
        })
        .single();
      if (error) throw error;
      return data;
    },
    // Actualiza la caché antes de que responda el servidor: así las filas se
    // reconstruyen de inmediato y una segunda edición ya parte del array
    // actualizado en lugar del que había al renderizar.
    onMutate: async (upsertData) => {
      const queryKey = weekQueryKey(upsertData.date);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<PlanningData>(queryKey);
      if (!previous) return { queryKey, previous };

      const date = upsertData.date.save();
      const current = previous.find((day) => day.date === date);
      const optimistic = {
        client_id: userId ?? "",
        comment: "",
        event: "",
        custom_url: null,
        document_id: null,
        training_hc: [],
        training_kcal: 0,
        training_kcal_calculated: null,
        training_kcal_from_garmin: false,
        training_devices: [],
        ...current,
        ...upsertData,
        date,
      } satisfies PlanningData[number];

      queryClient.setQueryData<PlanningData>(queryKey, (oldData) =>
        oldData ? upsertDayInWeek(oldData, optimistic) : oldData,
      );
      return { queryKey, previous };
    },
    // El aviso va aquí para que salga guarde quien guarde (editores, pegar, presets)
    onError: (error, _variables, context) => {
      addMutationError(error);
      if (!context?.previous) return;
      queryClient.setQueryData<PlanningData>(context.queryKey, context.previous);
    },
    // Sin la semana en caché, onMutate canceló su carga y no escribió nada: hay que volver a pedirla
    onSettled: (_data, _error, _variables, context) => {
      if (context && !context.previous) queryClient.invalidateQueries({ queryKey: context.queryKey });
    },
    // `variables.date` ya es la fecha local que se editó; reconstruirla desde
    // `data.date` ("YYYY-MM-DD") la parsearía como UTC y en husos por detrás de
    // UTC caería en la semana anterior, escribiendo en la clave equivocada.
    onSuccess: (data, variables) => {
      // Comentarios, eventos, url y documento no cuentan en los macros
      if (variables.training_hc !== undefined || variables.training_kcal !== undefined) {
        invalidateMacros(userId);
      }
      if (!data) return;
      queryClient.setQueryData<PlanningData>(
        weekQueryKey(variables.date),
        (oldData) => (oldData ? upsertDayInWeek(oldData, data) : oldData),
      );
    },
  });

  return mutation;
};

/**
 * Borra un día entero, también sus comidas (ON DELETE CASCADE). No hay que borrarlas además aparte: las dos peticiones
 * se pisan, y la que llega tarde falla y deja la comida en pantalla
 */
export const useDeletePlaning = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const { addMutationError } = useNotification();
  const queryClient = useQueryClient();
  const languageCode = useLanguageCode();
  const invalidateMeals = useInvalidateMeals();

  const mutation = useMutation({
    mutationFn: async (date: FromDate) => {
      if (!userId) throw new Error("User ID is required to delete a planing");

      // Un día se identifica por (client_id, date). Sin `.single()`: limpiar un día sin
      // fila guardada debe ser un no-op, no un error
      const { error: existingPlaningError } = await supabase
        .from("user_planning_days")
        .delete()
        .eq("date", date.save())
        .eq("client_id", userId);

      if (existingPlaningError) throw existingPlaningError;
    },
    onSuccess: (_data, date) => {
      invalidateMeals();
      const { start, end } = date.weekRange();
      queryClient.setQueryData<PlanningData>(
        queryKeys({
          userId,
          language: languageCode,
        }).user.planing(start, end),
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.filter((day) => day.date !== date.save());
        },
      );
    },
    onError: (error) => {
      console.error("Error deleting planing:", error);
      addMutationError(error);
    },
  });

  return mutation;
};