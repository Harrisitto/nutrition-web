import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import type { ViewRow } from "@src/services/supabase/database";
import { queryKeys } from "../keys";
import { invalidateMacros } from "./macros";
import { useAppSelector } from "@src/store/store";
import { useLanguageCode } from "@src/hooks/helpers/language";
import type FromDate from "@src/helpers/dates";
import { useRefreshClientOrder } from "./profile";
import { useNotification } from "@src/store/slices/notification/hook";

// La RPC trabaja con kcal enteras; undefined se queda sin enviar (null en la RPC)
const round = (kcal: number | undefined) =>
  kcal === undefined ? undefined : Math.round(kcal);

// Errores P0001 que lanza la RPC a proposito; su hint dice cual es
type GenerateError =
  | { kind: "noHistory" }
  | { kind: "noCombination"; target: string; closest?: string; margin?: string }
  | { kind: "deficit"; deficit: string; max: string };

const parseGenerateError = (error: unknown): GenerateError | null => {
  if (typeof error !== "object" || error === null) return null;
  const { code, message = "", hint = "" } = error as {
    code?: string;
    message?: string;
    hint?: string;
  };
  if (code !== "P0001") return null;
  // 'El día quedaría con un déficit de X kcal (máximo: Y kcal)'
  const deficit = message.match(/déficit de (\d+) kcal \(máximo: (\d+) kcal\)/);
  if (deficit) return { kind: "deficit", deficit: deficit[1], max: deficit[2] };
  // 'Las comidas cambiables no tienen historial en los últimos 7 días.'
  if (hint.includes("historial")) return { kind: "noHistory" };
  // 'No se encontró una combinación ... (objetivo: X kcal)' con hint
  // 'La más cercana se queda en Y kcal; el margen es de Z kcal.'
  const target = message.match(/objetivo: (-?\d+) kcal/)?.[1];
  if (!target) return null;
  const [, closest, margin] = hint.match(/(-?\d+) kcal; el margen es de (\d+) kcal/) ?? [];
  return { kind: "noCombination", target, closest, margin };
};

type GeneratedMeal = ViewRow<"user_planning_meals">;

/** De las comidas `mealIds`, las que la RPC deja sin receta: ninguna del cliente escala a sus macros */
export const getMealsWithoutRecipe = (generated: GeneratedMeal[], mealIds: number[]) =>
  generated.flatMap(({ meal_id, recipe_id }) =>
    meal_id !== null && mealIds.includes(meal_id) && recipe_id === null ? [meal_id] : [],
  );

/**
 * Genera (o completa) las comidas de un día con `user_planning_meals_generate`:
 * las comidas de `mealIds` que no existen se insertan y los tipos se eligen
 * sobre el historial del usuario para acercarse al objetivo. Cada llamada usa
 * una semilla nueva, así que repetirla da otra combinación.
 *
 * El objetivo lo calcula la RPC: parte de las kcal de las comidas actuales y
 * les suma el cambio de entreno (de `previous*` a `trainingKcal` y
 * `trainingHc`; sin `previous*`, desde lo guardado). Con el día vacío lo saca
 * del historial. El entreno nuevo lo guarda quien llama, antes de la RPC, así
 * que al cambiar el entreno `previous*` es obligatorio en la práctica: sin él
 * la RPC partiría del entreno ya nuevo y la diferencia sería 0.
 *
 * Sin historial en la última semana o sin combinación dentro del margen, la
 * RPC falla. Cualquier fallo se avisa aquí con una notificación: quien llama no tiene que hacerlo.
 */
export const useGeneratePlaningDay = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const language = useLanguageCode();
  const queryClient = useQueryClient();
  const refreshClientOrder = useRefreshClientOrder();
  const { add: addNotification, addMutationError } = useNotification();

  const mutation = useMutation({
    mutationFn: async ({
      date,
      mealIds,
      trainingKcal,
      previousTrainingKcal,
      trainingHc,
      previousTrainingHc,
    }: {
      date: FromDate;
      mealIds: number[];
      // Kcal de entreno del día (las nuevas si cambian)
      trainingKcal: number;
      previousTrainingKcal?: number;
      // HC por hora de entreno, solo si cambian
      trainingHc?: number[];
      previousTrainingHc?: number[];
    }) => {
      if (!userId) throw new Error("User ID is required to generate a day");

      const { data, error } = await supabase.rpc("user_planning_meals_generate", {
        p_client_id: userId,
        p_date: date.save(),
        p_changable_meal_ids: mealIds,
        p_seed: Math.floor(Math.random() * 2147483647),
        // Obligatorio: sin p_new_training_kcal, la RPC lo toma como el entreno nuevo
        p_training_kcal: Math.round(trainingKcal),
        p_old_training_kcal: round(previousTrainingKcal),
        p_new_training_hc: trainingHc,
        p_old_training_hc: previousTrainingHc,
      });
      if (error) throw error;
      // Filas de user_planning_meals: los tipos generados de la RPC no conocen sus NOT NULL
      return (data ?? []) as GeneratedMeal[];
    },
    onError: (error) => {
      const generateError = parseGenerateError(error);
      if (!generateError) return addMutationError(error);
      addNotification(
        generateError.kind === "noHistory"
          ? { type: "error", duration: 6000, message: "data:dashboardTable.autoGenerate.noClientHistory" }
          : generateError.kind === "deficit"
          ? {
              type: "error",
              duration: 8000,
              message: "data:dashboardTable.autoGenerate.deficit",
              params: generateError,
            }
          : {
              type: "error",
              duration: 6000,
              message: generateError.closest
                ? "data:dashboardTable.autoGenerate.noCombinationClosest"
                : "data:dashboardTable.autoGenerate.noCombination",
              params: generateError,
            },
      );
    },
    // La RPC también puede crear el día (`user_planning_days`) y las recetas las
    // elige el trigger, así que se recargan ambas queries de la semana.
    onSuccess: (_data, { date }) => {
      invalidateMacros(userId);
      const { start, end } = date.weekRange();
      // Las comidas reemplazadas pueden haber perdido sus ingredientes adicionales
      queryClient.invalidateQueries({
        queryKey: queryKeys({ userId }).user.mealIngredientsBase,
      });
      queryClient.invalidateQueries({ queryKey: queryKeys({ userId }).user.usualMealsBase });
      queryClient.invalidateQueries({
        queryKey: queryKeys({ userId, language }).user.planing(start, end),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys({ userId, language }).user.meals(start, end),
      });
      refreshClientOrder();
    },
  });

  return mutation;
};
