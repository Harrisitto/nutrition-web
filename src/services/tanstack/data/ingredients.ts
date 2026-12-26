import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import FromDate from "@src/helpers/dates";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { supabase } from "@src/services/supabase/client";
import { useNotification } from "@src/store/slices/notification/hook";
import { useAppSelector } from "@src/store/store";
import { queryKeys } from "../keys";
import { selectFoodProduct, toFoodProduct, type FoodProduct } from "./foodProducts";
import { invalidateMacros } from "../user/macros";

const INGREDIENTS_TABLE = "catalog_ingredients" as const;
const MEAL_INGREDIENTS_TABLE = "user_planning_meal_ingredients" as const;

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
 * gramos de cada unidad, así que los de la fila se calculan con `Food.macros` (helpers/food.ts).
 * Una fila puede llevar además un producto concreto (`product_id`, código de barras): sus macros por
 * 100 g mandan sobre los del alimento; las unidades, los gramos y las cantidades siguen siendo los del alimento.
 */

// `name` es JSON por idioma: se pide ya traducido. prot/hc con los nombres de Macros
export const selectIngredient = (language: ReturnType<typeof useLanguageCode>) =>
  `id, kcal, prot: protein, hc: carbs, fat, status, name: name->>${language}, units: catalog_ingredient_units(unit_id, grams, min_scale, default_amount, unit: catalog_units(symbol))` as const;

const selectMealIngredient = (language: ReturnType<typeof useLanguageCode>) =>
  // El hint desambigua: hay dos FK hacia el catálogo (ingredient_id y la compuesta ingredient_id+unit_id)
  `*, ingredient: ${INGREDIENTS_TABLE}!client_meal_ingredients_ingredient_id_fkey(${selectIngredient(language)}), product: catalog_food_products!client_meal_ingredients_product_id_fkey(${selectFoodProduct})` as const;

export type CustomIngredient = NonNullable<
  ReturnType<typeof useFetchCustomIngredients>["data"]
>[number];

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
            .sort((a, b) => Number(b.unit?.symbol === "g") - Number(a.unit?.symbol === "g")),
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

/** Texto de cada unidad (catalog_units) por id: su símbolo y, si se cuenta, su nombre en el idioma actual */
export const useFetchUnitNames = () => {
  const language = useLanguageCode();

  return useQuery({
    queryKey: queryKeys({ language }).data.units,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("catalog_units")
        .select(`id, symbol, name: name->>${language}`);

      if (error) {
        throw error;
      }
      return new Map(data.map((unit) => [unit.id, unit.symbol ?? unit.name ?? ""]));
    },
    staleTime: 30 * 60 * 1000,
  });
};

/** Texto de una unidad (useFetchUnitNames) */
export const useUnitLabel = () => {
  const { data: names } = useFetchUnitNames();
  return (unitId: number | undefined) => names?.get(unitId ?? -1) ?? "";
};

/** Filas (receta y adicionales) de las comidas del cliente seleccionado, en la semana de `date` */
export const useFetchMealIngredientsForDate = ({ date }: { date?: FromDate } = {}) => {
  const selectedDay = useAppSelector((state) => state.config.selectedDay);
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const language = useLanguageCode();

  const { start, end } = (date ?? new FromDate(selectedDay)).weekRange();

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
      return data.map(({ product, ...row }) => ({
        ...row,
        product: product ? toFoodProduct(product, language) : null,
      }));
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
  /** Producto concreto: sus macros mandan sobre los del alimento; la cantidad no cambia */
  product: FoodProduct | null;
};

/** La fila guardada como fila del borrador */
export const toDraftIngredient = (row: MealIngredient): DraftMealIngredient => ({
  recipeId: row.recipe_id,
  ingredientId: row.ingredient_id,
  amount: row.amount,
  unitId: row.unit_id,
  product: row.product,
});

/** Nombre de una fila guardada, con su producto si lo lleva */
export const mealIngredientName = ({ ingredient, product }: Pick<MealIngredient, "ingredient" | "product">) => {
  const name = ingredient?.name ?? "-";
  return product ? `${name} (${product.label})` : name;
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
        return (
          !before ||
          before.amount !== row.amount ||
          before.unitId !== row.unitId ||
          before.product?.barcode !== row.product?.barcode
        );
      });
      const updates = await Promise.all(
        changedLines.map((row) =>
          supabase
            .from(MEAL_INGREDIENTS_TABLE)
            .update({ amount: row.amount, unit_id: row.unitId, product_id: row.product?.barcode ?? null })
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
          extras.map(({ ingredientId, amount, unitId, product }) => ({
            client_id: userId,
            date: day,
            meal_id: mealId,
            ingredient_id: ingredientId,
            amount,
            unit_id: unitId,
            product_id: product?.barcode ?? null,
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
