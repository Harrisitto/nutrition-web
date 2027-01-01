import FromDate from "@src/helpers/dates";
import { kcalByDate } from "@src/helpers/nutrition";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { useAppSelector } from "@src/store/store";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../keys";
import { supabase } from "@src/services/supabase/client";
import type { ViewRow } from "@src/services/supabase/database";
import type { Json } from "@src/services/supabase/types";
import type { Macros } from "@src/helpers/macros";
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
 * ellas, con las suyas: lo busca la base de datos en cada lectura y es null si ninguno está cerca.
 */
const selectFromMeal = (languageCode: ReturnType<typeof useLanguageCode>) => {
  return `date, meal_id, recipe_id, is_fixed_recipe, recipe_comment, kcal, carbs, protein, fat, type: meal_type(id, name: name->>${languageCode}, kcal, hc, prot, fat), recipe_rows: user_planning_meal_ingredients(recipe_id, catalog_recipe: catalog_recipes(name: name->>${languageCode}), own_recipe: user_recipes(name: name->>${languageCode}))` as const;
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

/** Alimento de la columna `ingredients` de user_planning_meals; recipe_id null: adicional */
export type MealIngredientInput = {
  recipe_id: number | null;
  ingredient_id: number;
  amount: number;
  unit_id: number;
  product_id: string | null;
};

/** Comida que se guarda: date y meal_id la identifican; las demás columnas que no vienen no cambian */
export type PlaningMealInput = Partial<
  Pick<ViewRow<"user_planning_meals">, "meal_id" | "recipe_id" | "is_fixed_recipe" | "recipe_comment">
> & {
  /** "YYYY-MM-DD" */
  date: string;
  /** Macros que se pautan; null: sin pauta («Receta propia»). Sin `target`, la comida se queda con las suyas */
  target?: Macros | null;
  /**
   * Alimentos: los adicionales quedan exactamente los que vengan y de las líneas de la receta cambian las que
   * vengan. Sin él no cambian
   */
  ingredients?: MealIngredientInput[];
};

/**
 * Rango semanal de la query de comidas. La query y las mutaciones tienen que
 * calcularlo igual: si no, `setQueryData` escribe en una clave que nadie lee.
 */
const mealsWeekRange = (date: FromDate, prevRange = 0, postRange = 0) => ({
  start: date.incrementDay(prevRange).weekRange().start,
  end: date.incrementDay(postRange).weekRange().end,
});

/** Una fila por (fecha, comida). */
const mealSlotId = (meal: MealType) => `${meal.date}-${meal.meal_id}`;

/** Comidas del cliente entre dos fechas ("YYYY-MM-DD", ambas incluidas), con su tipo y su receta */
export const planingMealsOptions = ({
  userId,
  language,
  start,
  end,
}: {
  userId: string | null;
  language: ReturnType<typeof useLanguageCode>;
  start: string;
  end: string;
}) =>
  queryOptions({
    queryKey: queryKeys({ userId, language }).user.meals(start, end),
    queryFn: async () => {
      if (!userId) throw new Error("User ID is required to fetch meals");
      const { data, error } = await supabase
        .from(TABLE_NAME)
        .select(selectFromMeal(language))
        // Solo una línea de la receta por comida: basta para su nombre
        .not("recipe_rows.recipe_id", "is", null)
        .limit(1, { referencedTable: "recipe_rows" })
        .eq("client_id", userId)
        .gte("date", start)
        .lte("date", end);

      if (error) throw new Error(error.message);

      return data.map(withRecipe);
    },
    enabled: !!userId,
  });

/**
 * Ids de las comidas que el cliente ha tenido en sus últimos días con comidas anteriores a `date` ("YYYY-MM-DD"); con
 * `onlyHabitual`, solo las habituales (2 veces o más y en la mitad o más de esos días)
 */
export const useFetchUsualMeals = ({
  date,
  onlyHabitual = false,
  enabled = true,
}: {
  date: string;
  onlyHabitual?: boolean;
  enabled?: boolean;
}) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);

  return useQuery({
    queryKey: queryKeys({ userId }).user.usualMeals(date, onlyHabitual),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("user_planning_meals_usual", {
        p_client_id: userId!,
        p_date: date,
        p_only_habitual: onlyHabitual,
      });
      if (error) throw error;
      return data.map((meal) => meal.meal_id);
    },
    enabled: enabled && !!userId,
  });
};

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
  const { start, end } = mealsWeekRange(
    safeDate,
    Math.floor(prevRange ?? 0),
    Math.floor(postRange ?? 0),
  );

  const query = useQuery(
    planingMealsOptions({ userId, language, start, end }),
  );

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

/**
 * Las macros como las reciben las RPC de este archivo. null: sin macros («Receta propia»: cantidades de partida de la
 * receta, o comida sin pauta); undefined: aún no se sabe el objetivo
 */
const toRpcMacros = (macros: Macros | null | undefined) =>
  macros && (macros.isEmpty ? null : macros.toTarget());

/**
 * Id de la receta que saldría en una comida con esas macros sin elegir ninguna (RPC
 * user_planning_meals_preview_recipe); null si ninguna encaja. Sin macros no se pide. Para que quede la misma hay que
 * guardar la comida con ella, sin fijar: la base de datos no garantiza elegir dos veces la misma
 */
export const useFetchMealRecipePreview = ({
  date,
  mealId,
  macros,
  enabled = true,
}: {
  date: FromDate;
  mealId: number;
  macros: Macros | null | undefined;
  enabled?: boolean;
}) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const day = date.save();
  const target = toRpcMacros(macros);

  return useQuery({
    queryKey: queryKeys({ userId }).user.mealRecipePreview(day, mealId, target ?? null),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("user_planning_meals_preview_recipe", {
        p_client_id: userId!,
        p_date: day,
        p_meal_id: mealId,
        p_macros: target!,
      });
      if (error) throw error;
      return data;
    },
    enabled: enabled && !!userId && !!target,
    // Depende de toda la planificación del cliente: se pide en cada apertura. Sin ella se puede guardar igual
    gcTime: 0,
    retry: false,
  });
};

/** Línea de una receta en una comida: alimento, cantidad y unidad */
export type MealRecipeLine = { ingredientId: number; amount: number; unitId: number };

/**
 * Líneas que guarda la base al poner esa receta (del catálogo o propia) en esta comida con esas macros, sin guardar
 * nada (RPC user_planning_meals_recipe_lines): en la unidad con la que el cliente tomó cada alimento por última vez
 * y, si alguno cambia de unidad, el resto reajustado. Sin `data` mientras llegan, sin receta o sin saber el objetivo
 */
export const useFetchMealRecipeLines = ({
  date,
  mealId,
  macros,
  recipeId,
}: {
  date: FromDate;
  mealId: number;
  macros: Macros | null | undefined;
  recipeId: number | null;
}) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const day = date.save();
  const target = toRpcMacros(macros);

  return useQuery({
    queryKey: queryKeys({ userId }).user.mealRecipeLines(day, mealId, target === null ? "base" : target, recipeId ?? 0),
    queryFn: async (): Promise<MealRecipeLine[]> => {
      const { data, error } = await supabase.rpc("user_planning_meals_recipe_lines", {
        p_client_id: userId!,
        p_date: day,
        p_meal_id: mealId,
        p_recipe_id: recipeId!,
        p_macros: target ?? null,
      });
      if (error) throw error;
      return data.map((row) => ({ ingredientId: row.ingredient_id, amount: row.amount, unitId: row.unit_id }));
    },
    enabled: !!userId && target !== undefined && recipeId !== null,
  });
};

export const useMutatePlaningMeals = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const language = useLanguageCode();
  const queryClient = useQueryClient();
  const refreshClientOrder = useRefreshClientOrder();
  const { addMutationError } = useNotification();

  const mutation = useMutation({
    mutationFn: async (meal: PlaningMealInput[]) => {
      if (!userId) {
        throw new Error("User ID is required for all meals.");
      }

      if (meal.some((m) => m.meal_id == null)) {
        throw new Error("Meal ID is required for all meals.");
      }

      const safeMeals = meal.map((m) => ({
        date: m.date,
        meal_id: m.meal_id!,
        target: m.target,
        // undefined: no se envía y no cambia. Con recipe_id y sin fijar es una receta sugerida: sale esa y el
        // cliente puede cambiarla
        is_fixed_recipe: m.is_fixed_recipe,
        recipe_id: m.recipe_id ?? null,
        recipe_comment: m.recipe_comment,
        ingredients: m.ingredients,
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

      // Solo con alimentos, la comida tiene que existir: si la han quitado mientras se editaba, la RPC la crearía
      // sin pauta
      if (
        meal.some(
          ({ date, meal_id, ingredients, ...values }) =>
            ingredients &&
            Object.values(values).every((value) => value === undefined) &&
            !findPrevious({ date, meal_id: meal_id! }),
        )
      ) {
        throw new Error("The meal no longer exists");
      }

      // user_planning_meals_upsert solo escribe las claves que vienen. recipe_id va si se ha elegido
      // receta (fija o sugerida), o null al soltar una fija (la base de datos elige otra); si no, la
      // que tenía se queda y guardar solo el comentario no cambia la receta. recipe_comment solo si
      // se envía: los días predefinidos no lo traen y no deben borrarlo. Las macros, igual: solo si se pautan otras
      const payload = safeMeals.map(({ recipe_id, recipe_comment, target, ...m }) => ({
        ...m,
        ...(target !== undefined && (toRpcMacros(target) ?? { carbs: null, protein: null, fat: null })),
        ...(m.is_fixed_recipe || recipe_id !== null
          ? { recipe_id }
          : m.is_fixed_recipe === false && findPrevious(m)?.is_fixed_recipe && { recipe_id: null }),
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
    onError: (error, variables) => {
      addMutationError(error);
      if (!variables.some((m) => m.ingredients)) return;
      // Puede haberse guardado y fallar solo la relectura, o no existir ya la comida: se relee lo que hay
      invalidateMacros(userId);
      queryClient.invalidateQueries({ queryKey: queryKeys({ userId }).user.mealsBase });
      queryClient.invalidateQueries({ queryKey: queryKeys({ userId }).user.mealIngredientsBase });
    },
    onSuccess: (data, variables) => {
      invalidateMacros(userId);
      const hasIngredients = variables.some((m) => m.ingredients);
      // Cambiar las líneas de la receta cambia lo pautado: se releen las comidas de cualquier rango. Si no, solo las del
      // cliente, que cambian las filas de las semanas siguientes
      const keys = queryKeys({ userId }).user;
      queryClient.invalidateQueries({ queryKey: hasIngredients ? keys.mealsBase : keys.usualMealsBase });
      if (!data?.length) return;
      const ingredientsRefresh = queryClient.invalidateQueries({ queryKey: keys.mealIngredientsBase });
      // La semana de las filas guardadas, no la que esté en pantalla: puede haber cambiado mientras guardaba
      const { start, end } = mealsWeekRange(new FromDate(data[0].date!));
      queryClient.setQueryData(
        queryKeys({
          userId,
          language,
        }).user.meals(start, end),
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
      // Con alimentos, la mutación acaba cuando ya se han releído
      return hasIngredients ? ingredientsRefresh : undefined;
    }
  });

  return mutation;
}

export const useDeletePlaningMeal = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const language = useLanguageCode();
  const queryClient = useQueryClient();
  const refreshClientOrder = useRefreshClientOrder();
  const { addMutationError } = useNotification();

  const mutation = useMutation({
    mutationFn: async ({ date, mealId }: { date: FromDate; mealId: number }) => {
      if (!userId) {
        throw new Error("User ID is required to delete a meal.");
      }

      // Borrar la comida borra sus filas, de la receta y adicionales (ON DELETE CASCADE)
      const { data, error } = await supabase
        .from(TABLE_NAME)
        .delete()
        .eq("client_id", userId)
        .eq("date", date.save())
        .eq("meal_id", mealId)
        .select("date, meal_id");
      // El error tal cual: addMutationError lee su code
      if (error) throw error;
      return data;
    },
    onError: addMutationError,
    onSuccess: (data, variables) => {
      invalidateMacros(userId);
      queryClient.invalidateQueries({
        queryKey: queryKeys({ userId }).user.mealIngredientsBase,
      });
      queryClient.invalidateQueries({ queryKey: queryKeys({ userId }).user.usualMealsBase });
      if (!data) return;
      // La clave era (día, día) y la query guarda por (lunes, domingo): el
      // borrado nunca llegaba a tocar la caché que lee la tabla.
      const { start, end } = mealsWeekRange(variables.date);
      queryClient.setQueryData(
        queryKeys({
          userId,
          language,
        }).user.meals(start, end),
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

/**
 * Refresca todo lo que cambia al copiar comidas o borrar un día: comidas, ingredientes, macros y orden de clientes. Por
 * defecto, del cliente seleccionado. La promesa acaba cuando ya se han releído las comidas y sus ingredientes
 */
export const useInvalidateMeals = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const queryClient = useQueryClient();
  const refreshClientOrder = useRefreshClientOrder();

  return (clientId = userId) => {
    invalidateMacros(clientId);
    refreshClientOrder();
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys({ userId: clientId }).user.mealsBase }),
      queryClient.invalidateQueries({ queryKey: queryKeys({ userId: clientId }).user.mealIngredientsBase }),
    ]);
  };
};

/** Copias hechas: el cliente, lo que la base de datos necesita para deshacerlas y cuántas son */
export type CopiedMeals = { clientId: string; copies: Json; count: number };

type CopySlot = { date: string; mealId: number };

/**
 * Copia una comida en una o varias (RPC user_planning_meals_copy_many, en una transacción: o todas o ninguna).
 * Con `keepRecipe` se copia tal cual, con su receta, sus cantidades y su candado; si no, la base de datos elige otra
 * receta para los mismos macros, sin candado. Devuelve lo que necesita `useUndoCopyMeal`
 */
export const useCopyPlaningMeal = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const invalidate = useInvalidateMeals();

  return useMutation({
    mutationFn: async ({
      from,
      to,
      keepRecipe,
    }: {
      from: CopySlot;
      to: CopySlot[];
      keepRecipe: boolean;
    }): Promise<CopiedMeals> => {
      if (!userId) throw new Error("User ID is required to copy a meal");
      const { data, error } = await supabase.rpc("user_planning_meals_copy_many", {
        p_client_id: userId,
        p_from_date: from.date,
        p_from_meal: from.mealId,
        p_to: to.map(({ date, mealId }) => ({ date, meal_id: mealId })),
        p_keep_recipe: keepRecipe,
      });
      if (error) throw error;
      return { clientId: userId, copies: data, count: Array.isArray(data) ? data.length : 0 };
    },
    // Sin esperar la relectura: el aviso con «Deshacer» sale en cuanto se copia
    onSettled: () => void invalidate(),
  });
};

/**
 * Deshace lo que copió `useCopyPlaningMeal` (RPC user_planning_meals_undo_copies): cada comida vuelve a estar como
 * antes, o se quita si no la había. Las que han cambiado después de copiarlas no las toca y devuelve cuántas son. Es
 * del cliente en el que se copió, aunque ya haya otro seleccionado
 */
export const useUndoCopyMeal = () => {
  const invalidate = useInvalidateMeals();

  return useMutation({
    mutationFn: async ({ clientId, copies }: CopiedMeals) => {
      const { data, error } = await supabase.rpc("user_planning_meals_undo_copies", {
        p_client_id: clientId,
        p_copies: copies,
      });
      if (error) throw error;
      return data;
    },
    onSettled: (_data, _error, { clientId }) => void invalidate(clientId),
  });
};
