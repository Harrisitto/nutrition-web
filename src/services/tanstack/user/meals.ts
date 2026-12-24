import FromDate from "@src/helpers/dates";
import { kcalByDate } from "@src/helpers/nutrition";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { useAppSelector } from "@src/store/store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../keys";
import { supabase } from "@src/services/supabase/client";
import type { TargetMacros, ViewRow } from "@src/services/supabase/database";
import { useCallback } from "react";
import { useRefreshClientOrder } from "./profile";
import { invalidateMacros, mealMacrosOptions } from "./macros";
import { useNotification } from "@src/store/slices/notification/hook";

const TABLE_NAME = "user_planning_meals" as const;

/*
 * La receta de una comida está en sus filas de user_planning_meal_ingredients (recipe_id no NULL:
 * líneas de la receta; NULL: adicionales). user_planning_meals.recipe_id se calcula de esas filas,
 * así que PostgREST no puede embeber la receta desde la comida: se embebe desde las filas (del
 * catálogo, catalog_recipes, o propia del cliente o de su nutricionista, user_recipes) y
 * `withRecipe` deja una sola, `recipe`, con el nombre ya traducido (null: comida libre).
 * kcal, carbs, protein y fat son las macros pautadas (null: sin pauta) y `type`, el tipo que más se acerca a
 * ellas: lo busca la base de datos en cada lectura y es null si ninguno está cerca.
 */
const selectFromMeal = (languageCode: ReturnType<typeof useLanguageCode>) => {
  return `date, meal_id, recipe_id, is_fixed_recipe, recipe_comment, kcal, carbs, protein, fat, type: meal_type(id, name: name->>${languageCode}), recipe_rows: user_planning_meal_ingredients(recipe_id, catalog_recipe: catalog_recipes(name: name->>${languageCode}), own_recipe: user_recipes(name: name->>${languageCode}))` as const;
};

type RecipeRow = {
  recipe_id: number | null;
  catalog_recipe: { name: string | null } | null;
  own_recipe: { name: string | null } | null;
};

const withRecipe = <T extends { recipe_rows: RecipeRow[] }>({ recipe_rows, ...meal }: T) => {
  const row = recipe_rows.find((r) => r.recipe_id !== null);
  const recipe = row?.catalog_recipe ?? row?.own_recipe;
  return {
    ...meal,
    // name null: receta que no se puede ver (p. ej. privada de un nutricionista anterior)
    recipe: row?.recipe_id ? { id: row.recipe_id, name: recipe?.name || null } : null,
  };
};

type MealType = NonNullable<ReturnType<typeof useFetchPlaningMealsForDate>["data"]>[number];

/** Comida que se guarda: date y meal_id la identifican; las demás columnas que no vienen no cambian */
export type PlaningMealInput = Partial<
  Pick<ViewRow<"user_planning_meals">, "date" | "meal_id" | "recipe_id" | "is_fixed_recipe" | "recipe_comment">
> & {
  /** Macros que se pautan; null: sin pauta («Receta propia»). Sin `target`, la comida se queda con las suyas */
  target?: TargetMacros | null;
};

/**
 * Rango semanal de la query de comidas. La query y las mutaciones tienen que
 * calcularlo igual: si no, `setQueryData` escribe en una clave que nadie lee.
 */
const mealsWeekRange = (date: FromDate, prevRange = 0, postRange = 0) => ({
  monday: date.incrementDay(prevRange).thisMonday(),
  sunday: date.incrementDay(postRange).thisSunday(),
});

/** Una fila por (fecha, comida). */
const mealSlotId = (meal: MealType) => `${meal.date}-${meal.meal_id}`;

export const useFetchPlaningMealsForDate = ({ 
  date,
  prevRange,
  postRange,
}: { 
  date?: FromDate 
  prevRange?: number
  postRange?: number
} = {}) => {
  const d = useAppSelector((state) => state.config.selectedDay);
  const language = useLanguageCode();
  const userId = useAppSelector((state) => state.config.selectedUserId);

  const safeDate = date ?? new FromDate(d);
  // Por defecto 0: con el antiguo 1, un domingo seleccionado saltaba a la
  // semana siguiente (`thisMonday()` de un domingo ya devuelve su propio lunes).
  const { monday, sunday } = mealsWeekRange(
    safeDate,
    Math.floor(prevRange ?? 0),
    Math.floor(postRange ?? 0),
  );

  const query = useQuery({
    queryKey: queryKeys({
      userId,
      language,
    }).user.meals(monday.save(), sunday.save()),
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLE_NAME)
        .select(selectFromMeal(language))
        // Solo una línea de la receta por comida: basta para su nombre
        .not("recipe_rows.recipe_id", "is", null)
        .limit(1, { referencedTable: "recipe_rows" })
        .eq("client_id", userId!)
        .gte("date", monday.save())
        .lte("date", sunday.save());

      if (error) throw new Error(error.message);

      return data.map(withRecipe);
    },
    enabled: !!userId,
  });

  const createMap = useCallback(() => {
    const map = new Map<string, NonNullable<typeof query.data>>();
    if (query.data?.length) {
      query.data.forEach((meal) => {
        const date = meal.date;
        if (!map.has(date)) {
          map.set(date, []);
        }
        map.get(date)?.push(meal);
      });
    }
    return map;
  }, [query.data]);

  return {
    ...query,
    createMap
  };
};

// Kcal ingeridas en las comidas planificadas, por fecha ("YYYY-MM-DD"): las de la base de datos
// (user_planning_meals_macros), que cuentan la receta y los adicionales de cada comida
export const useFetchMealsKcalForDateRange = ({
  startDate,
  endDate,
}: {
  startDate: FromDate;
  endDate: FromDate;
}) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);

  return useQuery({
    ...mealMacrosOptions({ userId, start: startDate.save(), end: endDate.save() }),
    select: (meals) => kcalByDate(meals, (meal) => Number(meal.kcal ?? 0)),
  });
};

export const useMutatePlaningMeals = ({
  forDate,
}: {
  forDate?: FromDate;
} = {}) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const d = useAppSelector((state) => state.config.selectedDay);
  const language = useLanguageCode();
  const queryClient = useQueryClient();
  const refreshClientOrder = useRefreshClientOrder();
  const { addMutationError } = useNotification();

  const safeDate = forDate ?? new FromDate(d);

  const mutation = useMutation({
    mutationFn: async (meal: PlaningMealInput[]) => {
      if (!userId) {
        throw new Error("User ID is required for all meals.");
      }

      if (meal.some((m) => m.meal_id == null)) {
        throw new Error("Meal ID is required for all meals.");
      }

      const safeMeals = meal.map((m) => ({
        date: m.date ?? safeDate.save(),
        meal_id: m.meal_id!,
        target: m.target,
        // Solo es fija si se eligió receta a mano
        is_fixed_recipe: m.is_fixed_recipe ?? false,
        recipe_id: m.recipe_id ?? null,
        recipe_comment: m.recipe_comment,
      }));

      // Comida guardada antes de guardar: si tenía receta fija y deja de tenerla, se suelta
      const { data: previous, error: previousError } = await supabase
        .from(TABLE_NAME)
        .select("date, meal_id, is_fixed_recipe")
        .eq("client_id", userId)
        .in("date", [...new Set(safeMeals.map((m) => m.date))])
        .in("meal_id", [...new Set(safeMeals.map((m) => m.meal_id))]);
      if (previousError) throw new Error(previousError.message);

      const findPrevious = (m: { date: string; meal_id: number }) =>
        previous.find((p) => p.date === m.date && p.meal_id === m.meal_id);

      // user_planning_meals_upsert solo escribe las claves que vienen. recipe_id va si la receta
      // es fija, o null al soltarla (la base de datos elige otra); si no, la elegida se queda y
      // guardar solo el comentario no cambia la receta. recipe_comment solo si se envía: los
      // días predefinidos no lo traen y no deben borrarlo. Las macros, igual: solo si se pautan otras
      const payload = safeMeals.map(({ recipe_id, recipe_comment, target, ...m }) => ({
        ...m,
        ...(target !== undefined && {
          carbs: target?.carbs ?? null,
          protein: target?.protein ?? null,
          fat: target?.fat ?? null,
        }),
        ...(m.is_fixed_recipe
          ? { recipe_id }
          : findPrevious(m)?.is_fixed_recipe && { recipe_id: null }),
        ...(recipe_comment !== undefined && { recipe_comment }),
      }));

      const { error: upsertError } = await supabase.rpc("user_planning_meals_upsert", {
        p_client_id: userId,
        p_meals: payload,
      });
      // El error tal cual: addMutationError lee su code y details (23514 con reason)
      if (upsertError) throw upsertError;

      // La RPC devuelve las filas sin los recursos embebidos: se leen de la vista
      const { data: saved, error } = await supabase
        .from(TABLE_NAME)
        .select(selectFromMeal(language))
        // Solo una línea de la receta por comida: basta para su nombre
        .not("recipe_rows.recipe_id", "is", null)
        .limit(1, { referencedTable: "recipe_rows" })
        .eq("client_id", userId)
        .in("date", [...new Set(safeMeals.map((m) => m.date))])
        .in("meal_id", [...new Set(safeMeals.map((m) => m.meal_id))]);
      if (error) throw new Error(error.message);
      const data = saved
        .filter((m) => safeMeals.some((s) => s.date === m.date && s.meal_id === m.meal_id))
        .map(withRecipe);

      return data;
    },
    // 23514: receta fijada que no llega a las macros objetivo de la comida; 42501/55000: sin permiso o sin suscripción
    onError: addMutationError,
    onSuccess: (data) => {
      invalidateMacros(userId);
      if (!data?.length) return;
      queryClient.invalidateQueries({
        queryKey: queryKeys({ userId }).user.mealIngredientsBase,
      });
      const { monday, sunday } = mealsWeekRange(safeDate);
      queryClient.setQueryData(
        queryKeys({
          userId,
          language,
        }).user.meals(monday.save(), sunday.save()),
       (oldData: MealType[] | undefined) => {
          if (!oldData) return oldData;
          const incoming = new Map(data.map((m) => [mealSlotId(m), m]));
          const known = new Set(oldData.map(mealSlotId));
          return [
            ...oldData.map((m) => incoming.get(mealSlotId(m)) ?? m),
            ...data.filter((m) => !known.has(mealSlotId(m))),
          ];
        },
      );
      refreshClientOrder();
    }
  });

  return mutation;
}

export const useDeletePlaningMeal = ({
  forDate,
}: {
  forDate?: FromDate;
} = {}) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const d = useAppSelector((state) => state.config.selectedDay);
  const language = useLanguageCode();
  const queryClient = useQueryClient();
  const refreshClientOrder = useRefreshClientOrder();

  const safeDate = forDate ?? new FromDate(d);

  const mutation = useMutation({
    mutationFn: async (mealId: number | undefined) => {
      if (!userId) {
        throw new Error("User ID is required to delete a meal.");
      }

      // Borrar la comida borra sus filas, de la receta y adicionales (ON DELETE CASCADE)
      let query = supabase
        .from(TABLE_NAME)
        .delete()
        .eq("client_id", userId)
        .eq("date", safeDate.save());
      if (mealId !== undefined) query = query.eq("meal_id", mealId);
      const { data, error } = await query.select("date, meal_id");
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (data) => {
      invalidateMacros(userId);
      queryClient.invalidateQueries({
        queryKey: queryKeys({ userId }).user.mealIngredientsBase,
      });
      if (!data) return;
      // La clave era (día, día) y la query guarda por (lunes, domingo): el
      // borrado nunca llegaba a tocar la caché que lee la tabla.
      const { monday, sunday } = mealsWeekRange(safeDate);
      queryClient.setQueryData(
        queryKeys({
          userId,
          language,
        }).user.meals(monday.save(), sunday.save()),
       (oldData: MealType[] | undefined) => {
          if (!oldData) return oldData;
          const deleted = new Set(data.map((m) => `${m.date}-${m.meal_id}`));
          return oldData.filter((m) => !deleted.has(mealSlotId(m)));
        },
      );
      refreshClientOrder();
    }
  });

  return mutation;
}

/** Refresca todo lo que cambia al copiar comidas: comidas, ingredientes, macros y orden de clientes */
const useInvalidateCopiedMeals = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const queryClient = useQueryClient();
  const refreshClientOrder = useRefreshClientOrder();

  return () => {
    invalidateMacros(userId);
    queryClient.invalidateQueries({ queryKey: queryKeys({ userId }).user.mealsBase });
    queryClient.invalidateQueries({
      queryKey: queryKeys({ userId }).user.mealIngredientsBase,
    });
    refreshClientOrder();
  };
};

/**
 * Clona las comidas de un día en otro (RPC user_planning_days_clone, una sola transacción): todas las
 * comidas (`user_planning_meals`) y sus ingredientes (`user_planning_meal_ingredients`). El destino
 * queda igual que el origen. No toca el día (`user_planning_days`: entreno, comentarios...)
 */
/**
 * Espera todas las RPC (en paralelo) y falla si alguna ha fallado. allSettled y no all: con all la
 * mutación acabaría en el primer error, con otras copias aún en marcha, y se invalidaría antes de tiempo
 */
const runAll = async (calls: PromiseLike<{ error: unknown }>[]) => {
  const results = await Promise.allSettled(calls);
  const errors = results.flatMap((result) =>
    result.status === "rejected"
      ? [result.reason]
      : result.value.error
        ? [result.value.error]
        : [],
  );
  if (errors.length) {
    throw new AggregateError(errors, `${errors.length}/${calls.length} copies failed`);
  }
};

/**
 * Clona las comidas de varios días (RPC user_planning_days_clone, una por par, en paralelo). Cada RPC es una
 * transacción: si una falla las demás se guardan igual. Se invalida una sola vez, al acabar todas
 * (onSettled: también si alguna ha fallado, porque las otras sí han cambiado datos)
 */
export const useCloneDayMeals = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const invalidate = useInvalidateCopiedMeals();

  return useMutation({
    mutationFn: async (clones: { from: FromDate; to: FromDate }[]) => {
      if (!userId) throw new Error("User ID is required to clone a day");
      await runAll(
        clones.map(({ from, to }) =>
          supabase.rpc("user_planning_days_clone", {
            p_client_id: userId,
            p_from: from.save(),
            p_to: to.save(),
          }),
        ),
      );
    },
    onSettled: invalidate,
  });
};

/**
 * Copia varias comidas (RPC user_planning_meals_copy, una por par, en paralelo). Igual que useCloneDayMeals:
 * cada copia es atómica por separado y se invalida una vez al acabar todas
 */
export const useCopyPlaningMeal = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const invalidate = useInvalidateCopiedMeals();

  return useMutation({
    mutationFn: async (
      copies: {
        from: { date: string; mealId: number };
        to: { date: string; mealId: number };
      }[],
    ) => {
      if (!userId) throw new Error("User ID is required to copy a meal");
      await runAll(
        copies.map(({ from, to }) =>
          supabase.rpc("user_planning_meals_copy", {
            p_client_id: userId,
            p_from_date: from.date,
            p_from_meal: from.mealId,
            p_to_date: to.date,
            p_to_meal: to.mealId,
          }),
        ),
      );
    },
    onSettled: invalidate,
  });
};
