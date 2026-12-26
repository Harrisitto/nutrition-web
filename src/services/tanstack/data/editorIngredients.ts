import { useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import type { ContentStatus } from "@src/services/supabase/database";
import { useLanguageCode } from "@src/hooks/helpers/language";
import type { PartialTranslatedText, TranslatedText } from "@src/helpers/translatedText";
import { queryClient } from "../queryClient";
import { queryKeys } from "../keys";
import { toPartial } from "./editorRecipes";
import type { EditorCatalogItem } from "./editorCatalogs";

/*
 * Editor de ingredientes del catálogo, solo para los editores de la base de datos (public_users.database_editors).
 * - Nombre en los cinco idiomas, nutrientes por 100 g, estado de pesaje, fuente, unidades (gramos y cantidad mínima)
 *   y etiquetas. Se guarda todo de una vez con la RPC catalog_ingredients_upsert, que crea como borrador y no cambia
 *   el estado.
 * - Publicar y retirar son cambios de estado con la RPC ingredient_transition. No se borran.
 * Los permisos los comprueba la base de datos; estos hooks solo sirven a la página de editores.
 */

export type EditorIngredientNutrients = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  sugars: number | null;
  fat_saturated: number | null;
  fiber: number | null;
  salt: number | null;
};

export type EditorIngredient = EditorIngredientNutrients & {
  id: number;
  // Los cinco idiomas del jsonb; en datos antiguos puede faltar alguno
  name: PartialTranslatedText;
  weighingStateId: number | null;
  sourceId: number | null;
  status: ContentStatus;
};

export type EditorIngredientUnit = { unitId: number; grams: number | null; minScale: number };

export type EditorIngredientDetail = {
  units: EditorIngredientUnit[];
  tagIds: number[];
  // Recetas publicadas que lo usan
  recipeCount: number;
};

// PostgREST devuelve como mucho 1000 filas por petición
const PAGE_SIZE = 1000;

const fetchIngredients = async () => {
  const ingredients: EditorIngredient[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("catalog_ingredients")
      .select("id, name, kcal, protein, carbs, sugars, fat, fat_saturated, fiber, salt, source_id, weighing_state_id, status")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    ingredients.push(
      ...data.map((row) => ({
        id: row.id,
        name: toPartial(row.name),
        // La vista no marca los macros como NOT NULL
        kcal: row.kcal ?? 0,
        protein: row.protein ?? 0,
        carbs: row.carbs ?? 0,
        fat: row.fat ?? 0,
        sugars: row.sugars,
        fat_saturated: row.fat_saturated,
        fiber: row.fiber,
        salt: row.salt,
        weighingStateId: row.weighing_state_id,
        sourceId: row.source_id,
        status: row.status,
      })),
    );
    if (data.length < PAGE_SIZE) return ingredients;
  }
};

/** Todos los ingredientes, en todos los estados */
export const useEditorIngredients = () =>
  useQuery({
    queryKey: queryKeys().data.editorIngredients,
    queryFn: fetchIngredients,
    // Son compartidos: al volver a la lista o a la pestaña se ve lo que han cambiado otros editores
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

/**
 * Unidades y etiquetas de un ingrediente, y cuántas recetas publicadas lo usan. Se piden de uno en uno: las de todo
 * el catálogo pasarían de las 1000 filas
 */
export const useEditorIngredientDetail = (id: number | null) =>
  useQuery({
    queryKey: queryKeys().data.editorIngredient(id ?? 0),
    queryFn: async (): Promise<EditorIngredientDetail> => {
      const [units, tags, recipes] = await Promise.all([
        supabase.from("catalog_ingredient_units").select("unit_id, grams, min_scale").eq("ingredient_id", id!),
        supabase.from("catalog_ingredient_tag_assignments").select("tag_id").eq("ingredient_id", id!),
        supabase.from("catalog_recipe_ingredients").select("recipe_id", { count: "exact", head: true }).eq("ingredient_id", id!),
      ]);
      if (units.error) throw units.error;
      if (tags.error) throw tags.error;
      if (recipes.error) throw recipes.error;
      return {
        units: units.data
          .map((unit) => ({ unitId: unit.unit_id, grams: unit.grams, minScale: unit.min_scale }))
          .sort((a, b) => a.unitId - b.unitId),
        tagIds: tags.data.flatMap((tag) => (tag.tag_id === null ? [] : [tag.tag_id])),
        recipeCount: recipes.count ?? 0,
      };
    },
    enabled: id !== null,
    // Guardar envía las listas enteras: nunca se parte de una copia vieja
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

/**
 * Unidades, etiquetas, estados de pesaje y fuentes entre los que elige el formulario. Unidades y estados vienen en
 * todos los estados de publicación: quien los usa filtra
 */
export const useEditorIngredientOptions = () => {
  const language = useLanguageCode();
  return useQuery({
    queryKey: queryKeys({ language }).data.editorIngredientOptions,
    queryFn: async () => {
      const [units, tags, states, sources] = await Promise.all([
        supabase.from("catalog_units").select(`id, symbol, status, fullName: name, name: name->>${language}, es: name->>es`).order("id"),
        supabase.from("catalog_ingredient_tags").select(`id, name: ingredient_name->>${language}, es: ingredient_name->>es`),
        supabase.from("catalog_weighing_states").select(`id, status, fullName: name, name: name->>${language}, es: name->>es`).order("id"),
        supabase.from("catalog_sources").select("id, name").order("name"),
      ]);
      if (units.error) throw units.error;
      if (tags.error) throw tags.error;
      if (states.error) throw states.error;
      if (sources.error) throw sources.error;
      const label = (row: { id: number | null; name: string | null; es: string | null }) =>
        row.name || row.es || String(row.id);
      const item = (row: (typeof states.data)[number], symbol: string | null): EditorCatalogItem => ({
        id: row.id as number,
        symbol,
        name: label(row),
        fullName: toPartial(row.fullName),
        status: row.status,
      });
      return {
        units: units.data.map((unit) => item(unit, unit.symbol)),
        tags: tags.data
          .map((tag) => ({ id: tag.id as number, name: label(tag) }))
          .sort((a, b) => a.name.localeCompare(b.name)),
        weighingStates: states.data.map((state) => item(state, null)),
        sources: sources.data.map((source) => ({ id: source.id as number, name: source.name ?? String(source.id) })),
      };
    },
    staleTime: 30 * 60 * 1000,
    // Son compartidos: al abrir el formulario o la ventana se ve lo que han cambiado otros editores
    refetchOnMount: "always",
  });
};

// Sin devolver la promesa: la mutación no espera a las consultas, así los onSuccess de la pantalla se ejecutan antes
// de que el formulario se remonte con los datos nuevos
const invalidateIngredients = () => {
  const { data, user } = queryKeys();
  [
    data.editorIngredientsBase,
    data.customIngredientsBase,
    // Macros, cantidades y encaje por tipo de las recetas que lo usan
    data.editorRecipesBase,
    data.editorScaleDraftBase,
    // Claves sin idioma ni id: el prefijo de todas sus variantes
    data.recipesBase.slice(0, 2),
    data.singleRecipe(0).slice(0, 2),
    data.mealRecipe(0).slice(0, 2),
    data.recipeIngredientsForType(null, [], null).slice(0, 2),
    data.dietRecipeSearch(false).slice(0, 2),
    data.dietRecipesBase,
    data.topRecipesBase,
    data.recipeTypesBase,
    // Comidas planificadas de todos los clientes, que la base recalcula
    user.planingAllUsers,
    user.mealsAllUsers,
    user.mealIngredientsBase.slice(0, 2),
    user.macrosBase.slice(0, 2),
    user.mealRecipePreview("", 0, null).slice(0, 2),
    user.customRecipesAll,
    user.presetsBase,
  ].forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
};

export type SaveEditorIngredient = {
  id: number | null;
  name: TranslatedText;
  nutrients: EditorIngredientNutrients;
  weighingStateId: number | null;
  sourceId: number | null;
  units: { unit_id: number; grams: number; min_scale: number }[];
  tagIds: number[];
};

/** Crea (como borrador) o actualiza un ingrediente entero sin tocar su estado. Devuelve su id */
export const useSaveEditorIngredient = () =>
  useMutation({
    mutationFn: async (ingredient: SaveEditorIngredient) => {
      const { data, error } = await supabase.rpc("catalog_ingredients_upsert", {
        p_id: ingredient.id,
        p_name: ingredient.name,
        p_nutrients: ingredient.nutrients,
        p_weighing_state_id: ingredient.weighingStateId,
        p_source_id: ingredient.sourceId,
        p_units: ingredient.units,
        p_tag_ids: ingredient.tagIds,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => invalidateIngredients(),
  });

/** Publica o retira un ingrediente (RPC ingredient_transition) */
export const useTransitionEditorIngredient = () =>
  useMutation({
    mutationFn: async ({ id, to }: { id: number; to: Extract<ContentStatus, "published" | "retired"> }) => {
      const { error } = await supabase.rpc("ingredient_transition", { p_ingredient_id: id, p_to: to });
      if (error) throw error;
    },
    onSuccess: () => invalidateIngredients(),
  });
