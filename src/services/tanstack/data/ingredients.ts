import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import FromDate from "@src/helpers/dates";
import { Macros } from "@src/helpers/macros";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { supabase } from "@src/services/supabase/client";
import { useNotification } from "@src/store/slices/notification/hook";
import { useAppSelector } from "@src/store/store";
import { queryKeys } from "../keys";
import { invalidateMacros } from "../user/macros";

const INGREDIENTS_TABLE = "catalog_ingredients" as const;
const MEAL_INGREDIENTS_TABLE = "user_planning_meal_ingredients" as const;

/** Unidades fijas de public_recipes.all_units */
export const GRAMS_UNIT_ID = 1;
export const MILLILITRES_UNIT_ID = 2;

/*
 * Filas de una comida planificada (user_planning_meal_ingredients). Cada fila apunta a la
 * comida por (client_id, date, meal_id) y guarda la cantidad en una unidad del ingrediente
 * (`amount` + `unit_id`):
 * - `recipe_id` con valor: línea de la receta de la comida, copiada por la base de datos con
 *   las cantidades de lo pautado en la comida (carbs, protein, fat). Solo se cambia su cantidad, unidad o cocción; se quita poniéndola
 *   a 0 (no se borra ni se inserta).
 * - `recipe_id` NULL: alimento adicional que añade el nutricionista (cantidad > 0).
 * Un adicional y una línea pueden tener el mismo ingrediente: se distinguen por recipe_id.
 * El catálogo (catalog_ingredients) da los macros por 100 g y catalog_ingredient_units los
 * gramos de cada unidad, así que los de la fila se calculan con `mealIngredientMacros`.
 */

// `name` es JSON por idioma: se pide ya traducido. prot/hc con los nombres de Macros
export const selectIngredient = (language: ReturnType<typeof useLanguageCode>) =>
  `id, kcal, prot: protein, hc: carbs, fat, status, name: name->>${language}, units: catalog_ingredient_units(unit_id, grams, min_scale)` as const;

const selectMealIngredient = (language: ReturnType<typeof useLanguageCode>) =>
  // El hint desambigua: hay dos FK hacia el catálogo (ingredient_id y la compuesta ingredient_id+unit_id)
  `*, ingredient: ${INGREDIENTS_TABLE}!client_meal_ingredients_ingredient_id_fkey(${selectIngredient(language)})` as const;

export type CustomIngredient = NonNullable<
  ReturnType<typeof useFetchCustomIngredients>["data"]
>[number];

export type IngredientUnit = CustomIngredient["units"][number];

export type MealIngredient = NonNullable<
  ReturnType<typeof useFetchMealIngredientsForDate>["data"]
>[number];

/** Catálogo de ingredientes, ordenado por nombre en el idioma actual */
export const useFetchCustomIngredients = () => {
  const language = useLanguageCode();

  return useQuery({
    queryKey: queryKeys({ language }).data.customIngredients,
    queryFn: async () => {
      const { data, error } = await supabase
        .from(INGREDIENTS_TABLE)
        .select(selectIngredient(language));

      if (error) {
        throw error;
      }
      // Ordenado aquí: `order("name")` ordenaría por el JSON, no por el texto traducido
      return data
        .map((ingredient) => ({
          ...ingredient,
          // Solo las unidades con gramos sirven para calcular macros; gramos primero
          units: ingredient.units
            .filter((unit) => (unit.grams ?? 0) > 0)
            .sort((a, b) => Number(b.unit_id === GRAMS_UNIT_ID) - Number(a.unit_id === GRAMS_UNIT_ID)),
        }))
        .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
    },
    staleTime: 30 * 60 * 1000,
  });
};

/**
 * Si un buscador puede ofrecer el alimento para añadirlo: solo los publicados. El catálogo trae también los
 * retirados (y los borradores propios o de los clientes) para que las comidas y recetas que ya los llevan sigan
 * mostrando su nombre y sus macros
 */
export const isSelectableIngredient = (ingredient: Pick<CustomIngredient, "status">) =>
  ingredient.status === "published";

/** Lo mínimo de una unidad para pasar una cantidad a gramos */
type UnitGrams = { unit_id: number; grams: number | null };

/** Unidad `unitId` del ingrediente; sin ella, la primera (gramos si los tiene) */
export const ingredientUnit = <U extends UnitGrams>(
  ingredient: { units: U[] },
  unitId?: number,
): U | undefined =>
  ingredient.units.find((unit) => unit.unit_id === unitId) ?? ingredient.units[0];

/** Unidad con la que se añade un ingrediente: la primera que no es de peso o volumen, si no gramos */
export const defaultIngredientUnit = (ingredient: Pick<CustomIngredient, "units">) =>
  ingredient.units.find((unit) => unit.unit_id !== GRAMS_UNIT_ID && unit.unit_id !== MILLILITRES_UNIT_ID) ??
  ingredientUnit(ingredient);

/** Cantidad de referencia (una ración) en esa unidad: 100 g o ml, o 1 unidad */
export const referenceAmount = (unit: Pick<IngredientUnit, "unit_id"> | undefined) =>
  unit && unit.unit_id !== GRAMS_UNIT_ID && unit.unit_id !== MILLILITRES_UNIT_ID ? 1 : 100;

/** Cantidad para enseñar: en g o ml con un decimal; en las demás unidades con dos (1,75 tazas) */
export const roundAmount = (amount: number, unitId: number | undefined) => {
  const factor = unitId === GRAMS_UNIT_ID || unitId === MILLILITRES_UNIT_ID ? 10 : 100;
  return Math.round(amount * factor) / factor;
};

/** Nombres de las unidades (catalog_units) en el idioma actual, por id */
export const useFetchUnitNames = () => {
  const language = useLanguageCode();

  return useQuery({
    queryKey: queryKeys({ language }).data.units,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("catalog_units")
        .select(`id, name: name->>${language}`);

      if (error) {
        throw error;
      }
      return new Map(data.map((unit) => [unit.id, unit.name ?? ""]));
    },
    staleTime: 30 * 60 * 1000,
  });
};

/** Texto de una unidad: g y ml abreviados, las demás con su nombre (useFetchUnitNames) */
export const useUnitLabel = () => {
  const { data: names } = useFetchUnitNames();
  return (unitId: number | undefined) =>
    unitId === GRAMS_UNIT_ID ? "g" : unitId === MILLILITRES_UNIT_ID ? "ml" : (names?.get(unitId ?? -1) ?? "");
};

/** Gramos que son `amount` en la unidad `unitId` del ingrediente (0 si no tiene esa unidad) */
export const ingredientGrams = (
  ingredient: { units: UnitGrams[] },
  amount: number,
  unitId?: number,
) => amount * (ingredientUnit(ingredient, unitId)?.grams ?? 0);

/**
 * Cantidad de `grams` en la unidad `unitId`, redondeada como la base de datos (shared_unit_amount): las de contar,
 * a su fracción mínima; g y ml, de 5 en 5, de 1 en 1 o de 0,1 en 0,1. undefined si el alimento no tiene la unidad
 */
export const unitAmount = (
  ingredient: { units: (UnitGrams & { min_scale: number | null })[] },
  grams: number,
  unitId: number,
) => {
  const unit = ingredient.units.find((el) => el.unit_id === unitId);
  if (!unit?.grams) return undefined;
  if (grams <= 0) return 0;
  const amount = grams / unit.grams;
  const isMeasure = unitId === GRAMS_UNIT_ID || unitId === MILLILITRES_UNIT_ID;
  const step = !isMeasure ? unit.min_scale || 1 : amount >= 25 ? 5 : amount >= 1 ? 1 : 0.1;
  return Math.round(Math.max(step, Math.round(amount / step) * step) * 100) / 100;
};

/** Macros de un ingrediente para `amount` en la unidad `unitId` (el catálogo los da por 100 g) */
export const mealIngredientMacros = (
  ingredient: {
    kcal: number | null;
    prot: number | null;
    hc: number | null;
    fat: number | null;
    units: UnitGrams[];
  },
  amount: number,
  unitId?: number,
) =>
  Macros.from({
    kcal: ingredient.kcal ?? 0,
    prot: ingredient.prot ?? 0,
    hc: ingredient.hc ?? 0,
    fat: ingredient.fat ?? 0,
  }).scale(ingredientGrams(ingredient, amount, unitId) / 100);

/** Misma semana (lunes a domingo) que la query de comidas */
const weekRange = (date: FromDate) => ({
  start: date.thisMonday().save(),
  end: date.thisSunday().save(),
});

/** Filas (receta y adicionales) de las comidas del cliente seleccionado, en la semana de `date` */
export const useFetchMealIngredientsForDate = ({ date }: { date?: FromDate } = {}) => {
  const selectedDay = useAppSelector((state) => state.config.selectedDay);
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const language = useLanguageCode();

  const { start, end } = weekRange(date ?? new FromDate(selectedDay));

  return useQuery({
    queryKey: queryKeys({ userId, language }).user.mealIngredients(start, end),
    queryFn: async () => {
      const { data, error } = await supabase
        .from(MEAL_INGREDIENTS_TABLE)
        .select(selectMealIngredient(language))
        .eq("client_id", userId!)
        .gte("date", start)
        .lte("date", end)
        .order("date")
        .order("meal_id")
        .order("recipe_id", { nullsFirst: false })
        .order("ingredient_id");

      if (error) {
        throw error;
      }
      return data;
    },
    enabled: !!userId,
  });
};

/** Ingredientes de una comida concreta (fecha "YYYY-MM-DD" + meal_id) dentro de la lista semanal */
export const filterMealIngredients = (
  ingredients: MealIngredient[] | undefined,
  { date, mealId }: { date: string; mealId: number },
) => ingredients?.filter((el) => el.date === date && el.meal_id === mealId) ?? [];

const useInvalidateMealIngredients = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const queryClient = useQueryClient();

  return () => {
    // Los ingredientes extra suman en los macros del día
    invalidateMacros(userId);
    // Cambiar las líneas de la receta cambia lo pautado en la comida (carbs, protein, fat)
    queryClient.invalidateQueries({ queryKey: queryKeys({ userId }).user.mealsBase });
    return queryClient.invalidateQueries({
      queryKey: queryKeys({ userId }).user.mealIngredientsBase,
    });
  };
};

/**
 * Fila del borrador del editor, antes de guardarse. recipeId: la línea de la receta que edita
 * (amount 0 = quitada); null: un adicional
 */
export type DraftMealIngredient = {
  recipeId: number | null;
  ingredientId: number;
  amount: number;
  unitId: number;
};

const sameRow = (a: DraftMealIngredient, b: DraftMealIngredient) =>
  a.recipeId === b.recipeId && a.ingredientId === b.ingredientId;

/**
 * Guarda el borrador de una comida. La comida tiene que estar ya guardada en
 * user_planning_meals (la FK es compuesta).
 * - Adicionales: la comida queda exactamente con los del borrador (borra los suyos e
 *   inserta los nuevos). Las líneas de la receta no se tocan al borrar.
 * - Líneas de la receta: se actualizan las que cambian respecto a `saved`.
 */
export const useSaveMealIngredients = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const invalidate = useInvalidateMealIngredients();
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async ({
      date,
      mealId,
      ingredients,
      saved,
    }: {
      date: FromDate;
      mealId: number;
      ingredients: DraftMealIngredient[];
      /** Filas guardadas de la comida con las que empezó el borrador */
      saved: DraftMealIngredient[];
    }) => {
      if (!userId) {
        throw new Error("User ID is required to save the ingredients of a meal");
      }
      const day = date.save();

      // Solo las líneas que siguen en el borrador y han cambiado (si la receta ha cambiado al
      // guardar la comida, las viejas ya no existen y el update no encuentra filas)
      const changedLines = ingredients.filter((row) => {
        if (row.recipeId === null) return false;
        const before = saved.find((s) => sameRow(s, row));
        return !before || before.amount !== row.amount || before.unitId !== row.unitId;
      });
      const updates = await Promise.all(
        changedLines.map((row) =>
          supabase
            .from(MEAL_INGREDIENTS_TABLE)
            .update({ amount: row.amount, unit_id: row.unitId })
            .eq("client_id", userId)
            .eq("date", day)
            .eq("meal_id", mealId)
            .eq("recipe_id", row.recipeId!)
            .eq("ingredient_id", row.ingredientId),
        ),
      );
      const updateError = updates.find((r) => r.error)?.error;
      if (updateError) throw updateError;

      // Adicionales: solo recipe_id NULL (una línea de la receta no se puede borrar: 42501)
      const { error: deleteError } = await supabase
        .from(MEAL_INGREDIENTS_TABLE)
        .delete()
        .eq("client_id", userId)
        .eq("date", day)
        .eq("meal_id", mealId)
        .is("recipe_id", null);
      if (deleteError) throw deleteError;

      const extras = ingredients.filter((row) => row.recipeId === null);
      if (!extras.length) return [];

      const { data, error } = await supabase
        .from(MEAL_INGREDIENTS_TABLE)
        .insert(
          extras.map(({ ingredientId, amount, unitId }) => ({
            client_id: userId,
            date: day,
            meal_id: mealId,
            ingredient_id: ingredientId,
            amount,
            unit_id: unitId,
          })),
        )
        .select("*");

      if (error) {
        throw error;
      }
      return data;
    },
    // Tras un fallo a medias (líneas guardadas y adicionales no) se refresca igual
    onSettled: invalidate,
    onError: addMutationError,
  });
};
