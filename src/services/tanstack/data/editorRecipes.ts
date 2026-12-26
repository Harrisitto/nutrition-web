import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import { useLanguageCode } from "@src/hooks/helpers/language";
import type { Json } from "@src/services/supabase/types";
import type { ContentStatus } from "@src/services/supabase/database";
import { queryClient } from "../queryClient";
import { queryKeys } from "../keys";
import { signRecipeImages } from "./recipes";
import type { EditorNamedItem } from "./editorCatalogs";
import { CONTENT_LANGUAGES, isFullyTranslated, missingLanguages, type ContentLanguage, type PartialTranslatedText, type TranslatedText } from "@src/helpers/translatedText";

/*
 * Editor de recetas del catálogo, solo para los editores de la base de datos (public_users.database_editors).
 * - Publicadas en catalog_recipes; borradores de los editores (sin autor) y peticiones de publicación de los
 *   nutricionistas (con autor) en catalog_recipe_drafts. Las privadas de un nutricionista no se ven.
 * - Se guarda todo de una vez con la RPC save_catalog_recipe (nombre y preparación en los cinco idiomas
 *   es, en, pt, fr y de, líneas, grupos y etiquetas; la base da 23514 si falta alguno). Publicar y retirar son cambios de estado con la RPC recipe_transition (la base comprueba tipo, foto y grupo,
 *   23514 si falta algo, y anota el cambio en public_content.events).
 * - La tabla por tipos sale de la base: scale_draft_recipe_by_type con las líneas sin guardar y
 *   scale_recipe_by_type con las guardadas.
 * - La foto subida a mano se anota con save_catalog_recipe_image, para que el generador de imágenes no la pise.
 * Los permisos los comprueba la base de datos; estos hooks solo sirven a la página de editores.
 */

export type EditorRecipeStatus = "published" | "draft" | "request";

export type EditorRecipeListItem = {
  id: number;
  name: string;
  status: EditorRecipeStatus;
  // null en las recetas de los editores; el nutricionista que pidió publicarla en las peticiones
  userId: string | null;
};

/** Escala: se mueve dentro de sus límites. Fija: no se mueve. Al gusto: no cuenta en el encaje */
export type EditorLineMode = "scale" | "fixed" | "toTaste";

/** Línea de la receta en el formulario: cantidades como texto, tal cual se escriben */
export type EditorLine = {
  ingredientId: number;
  amount: string;
  unitId: number;
  mode: EditorLineMode;
  // scale_factor guardado (> 0) de una línea que escala, para no cambiarlo al guardar. Nueva: 1
  scaleFactor: number;
  minGrams: string;
  maxGrams: string;
  // Método de cocinado (all_cooking_methods). Nueva: 2, «Sin cocinar»
  cookingMethodId: number;
  // Guardado en la línea; no se edita ni se reenvía: si no se envía, la base lo conserva o lo recalcula al cambiar el método
  weightFactor: number | null;
  // Comentario en los cinco idiomas; {} si no tiene
  comment: PartialTranslatedText;
};

/** Método de cocinado sin cocinar: el de las líneas nuevas */
export const DEFAULT_COOKING_METHOD_ID = 2;

export type EditorRecipe = {
  id: number;
  // Los cinco idiomas del jsonb; en datos antiguos puede faltar alguno
  name: PartialTranslatedText;
  description: PartialTranslatedText;
  status: EditorRecipeStatus;
  userId: string | null;
  lines: EditorLine[];
  groupIds: number[];
  tagIds: number[];
};

/** Línea con el formato de save_catalog_recipe y scale_draft_recipe_by_type */
export type RpcLine = {
  ingredient_id: number;
  amount: number;
  unit_id: number;
  scale_factor: number | null;
  min_grams: number | null;
  max_grams: number | null;
};

/** Línea de save_catalog_recipe: las claves nuevas son opcionales (ver la migración 20261211120000) */
export type SaveRpcLine = RpcLine & {
  cooking_method_id: number;
  // Ausente: la línea conserva el suyo. null: lo quita
  comment?: TranslatedText | null;
};

export type TypeFit = {
  type_id: number;
  fits: boolean;
  fits_carbs: boolean;
  fits_protein: boolean;
  fits_fat: boolean;
  carbs: number;
  protein: number;
  fat: number;
  kcal: number;
  // Gramos de cada línea en ese tipo, en el orden de las líneas. scaled = false en fijas y «al gusto»
  ingredients: { ingredient_id: number; grams: number; scaled: boolean }[];
};

/** Número de un campo de texto (admite coma decimal); null si está vacío o no es un número */
export const parseNumber = (value: string): number | null => {
  const text = value.trim().replace(",", ".");
  if (text === "") return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
};

/** Mínimo mayor que el máximo en una línea que escala (la base lo rechaza al guardar) */
export const minAboveMax = (line: EditorLine) => {
  if (line.mode !== "scale") return false;
  const minGrams = parseNumber(line.minGrams);
  const maxGrams = parseNumber(line.maxGrams);
  return minGrams !== null && maxGrams !== null && minGrams > maxGrams;
};

/**
 * Líneas para la base; null si alguna cantidad falta o no es mayor que 0, si un límite no es un número o si el
 * mínimo pasa del máximo
 */
export const toRpcLines = (lines: EditorLine[]): RpcLine[] | null => {
  const result: RpcLine[] = [];
  for (const line of lines) {
    const amount = parseNumber(line.amount);
    if (amount === null || amount <= 0) return null;
    const scales = line.mode === "scale";
    const minGrams = scales ? parseNumber(line.minGrams) : null;
    const maxGrams = scales ? parseNumber(line.maxGrams) : null;
    if (scales && ((line.minGrams.trim() !== "" && minGrams === null) || (line.maxGrams.trim() !== "" && maxGrams === null))) {
      return null;
    }
    if (minAboveMax(line)) return null;
    result.push({
      ingredient_id: line.ingredientId,
      amount,
      unit_id: line.unitId,
      scale_factor: line.mode === "fixed" ? 0 : line.mode === "toTaste" ? null : line.scaleFactor,
      min_grams: minGrams,
      max_grams: maxGrams,
    });
  }
  return result;
};

/** jsonb de idiomas a texto parcial; null o algo que no sea un objeto, sin idiomas */
export const toPartial = (value: Json | null | undefined): PartialTranslatedText => {
  const result: PartialTranslatedText = {};
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const lng of CONTENT_LANGUAGES) {
      const text = value[lng];
      if (typeof text === "string") result[lng] = text;
    }
  }
  return result;
};

/** Nombre en el idioma de la interfaz; si falta, en español, y si no, su id */
export const itemLabel = (row: { id: number; name: string | null; es: string | null }) =>
  row.name || row.es || String(row.id);

/** Fila de catalog_units, catalog_weighing_states o catalog_cooking_methods; `symbol` solo lo tienen las unidades */
export const toNamedItem = (
  row: Parameters<typeof itemLabel>[0] & { fullName: Json; status: ContentStatus; symbol?: string | null },
): EditorNamedItem => ({
  id: row.id,
  name: itemLabel(row),
  fullName: toPartial(row.fullName),
  status: row.status,
  symbol: row.symbol ?? null,
});

const trimmedComment = (comment: PartialTranslatedText) =>
  CONTENT_LANGUAGES.map((lng) => comment[lng]?.trim() ?? "");

/**
 * Líneas para guardar. `original` son las líneas tal como se cargaron: el comentario solo se envía si se ha tocado
 * (ausente = la base conserva el suyo); vaciado del todo, null; escrito, los cinco idiomas. weight_factor no se envía
 * nunca: lo conserva la base o lo recalcula si cambia el método.
 * `incomplete` lista las líneas con el comentario a medias y los idiomas que les faltan; en ese caso no se debe guardar
 */
export const toSaveLines = (
  lines: EditorLine[],
  original: EditorLine[],
): { lines: SaveRpcLine[]; incomplete: { ingredientId: number; languages: ContentLanguage[] }[] } | null => {
  const base = toRpcLines(lines);
  if (!base) return null;
  const before = new Map(original.map((line) => [line.ingredientId, line]));
  const incomplete: { ingredientId: number; languages: ContentLanguage[] }[] = [];
  const result = base.map((rpc, index): SaveRpcLine => {
    const line = lines[index];
    const saved = { ...rpc, cooking_method_id: line.cookingMethodId };
    const was = trimmedComment(before.get(line.ingredientId)?.comment ?? {});
    const now = trimmedComment(line.comment);
    if (now.every((text, i) => text === was[i])) return saved;
    const missing = missingLanguages(line.comment);
    if (missing.length === CONTENT_LANGUAGES.length) return { ...saved, comment: null };
    if (missing.length) {
      incomplete.push({ ingredientId: line.ingredientId, languages: missing });
      return saved;
    }
    return { ...saved, comment: Object.fromEntries(CONTENT_LANGUAGES.map((lng, i) => [lng, now[i]])) as TranslatedText };
  });
  return { lines: result, incomplete };
};

const lineFromRow = (row: {
  ingredient_id: number | null;
  amount: number | null;
  unit_id: number | null;
  scale_factor: number | null;
  min_grams: number | null;
  max_grams: number | null;
  cooking_method_id: number | null;
  weight_factor: number | null;
  comment: Json | null;
}): EditorLine => ({
  ingredientId: row.ingredient_id ?? 0,
  amount: String(row.amount ?? ""),
  unitId: row.unit_id ?? 1,
  mode: row.scale_factor === null ? "toTaste" : row.scale_factor === 0 ? "fixed" : "scale",
  scaleFactor: row.scale_factor && row.scale_factor > 0 ? row.scale_factor : 1,
  minGrams: row.min_grams === null ? "" : String(row.min_grams),
  maxGrams: row.max_grams === null ? "" : String(row.max_grams),
  cookingMethodId: row.cooking_method_id ?? DEFAULT_COOKING_METHOD_ID,
  weightFactor: row.weight_factor,
  comment: toPartial(row.comment),
});

/** Publicadas, borradores y peticiones, por nombre */
export const useEditorRecipes = () =>
  useQuery({
    queryKey: queryKeys().data.editorRecipes,
    queryFn: async (): Promise<EditorRecipeListItem[]> => {
      const [published, drafts] = await Promise.all([
        supabase.from("catalog_recipes").select("id, name: name->>es"),
        supabase.from("catalog_recipe_drafts").select("id, user_id, name: name->>es"),
      ]);
      if (published.error) throw published.error;
      if (drafts.error) throw drafts.error;
      return [
        ...published.data.map((recipe) => ({
          id: recipe.id ?? 0,
          name: recipe.name ?? "",
          status: "published" as const,
          userId: null,
        })),
        ...drafts.data.map((recipe) => ({
          id: recipe.id,
          name: recipe.name ?? "",
          status: recipe.user_id ? ("request" as const) : ("draft" as const),
          userId: recipe.user_id,
        })),
      ].sort((a, b) => a.name.localeCompare(b.name));
    },
    // Los borradores son compartidos: al volver a la lista o a la pestaña se ve lo que han cambiado otros editores
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

// PostgREST devuelve como mucho 1000 filas por petición
const PAGE_SIZE = 1000;

/** Ids de las recetas que encajan en el tipo (una fila por línea que escala en user_recipe_type_ingredients) */
export const useRecipeIdsOfType = (typeId: number | null) =>
  useQuery({
    queryKey: queryKeys().data.editorRecipeIdsOfType(typeId ?? 0),
    queryFn: async () => {
      const ids = new Set<number>();
      for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await supabase
          .from("user_recipe_type_ingredients")
          .select("recipe_id, ingredient_id")
          .eq("type_id", typeId!)
          .order("recipe_id")
          .order("ingredient_id")
          .range(from, from + PAGE_SIZE - 1);
        if (error) throw error;
        data.forEach((row) => row.recipe_id !== null && ids.add(row.recipe_id));
        if (data.length < PAGE_SIZE) return ids;
      }
    },
    enabled: typeId !== null,
  });

/** Una receta con sus líneas, grupos y etiquetas */
export const useEditorRecipe = (id: number | null) =>
  useQuery({
    queryKey: queryKeys().data.editorRecipe(id ?? 0),
    queryFn: async (): Promise<EditorRecipe> => {
      const published = await supabase
        .from("catalog_recipes")
        .select("id, name, description")
        .eq("id", id!)
        .maybeSingle();
      if (published.error) throw published.error;

      let header: { name: Json; description: Json | null; status: EditorRecipeStatus; userId: string | null };
      let lines: EditorLine[];
      if (published.data) {
        header = { name: published.data.name, description: published.data.description, status: "published", userId: null };
        const { data, error } = await supabase
          .from("catalog_recipe_ingredients")
          .select("ingredient_id, amount, unit_id, scale_factor, min_grams, max_grams, cooking_method_id, weight_factor, comment")
          .eq("recipe_id", id!);
        if (error) throw error;
        lines = data.map(lineFromRow);
      } else {
        const draft = await supabase
          .from("catalog_recipe_drafts")
          .select("id, user_id, name, description")
          .eq("id", id!)
          .single();
        if (draft.error) throw draft.error;
        header = {
          name: draft.data.name,
          description: draft.data.description,
          status: draft.data.user_id ? "request" : "draft",
          userId: draft.data.user_id,
        };
        const { data, error } = await supabase
          .from("catalog_recipe_draft_ingredients")
          .select("ingredient_id, amount, unit_id, scale_factor, min_grams, max_grams, cooking_method_id, weight_factor, comment")
          .eq("recipe_id", id!);
        if (error) throw error;
        lines = data.map(lineFromRow);
      }

      const [groups, tags] = await Promise.all([
        supabase.from("catalog_recipe_group_members").select("group_id").eq("recipe_id", id!),
        supabase.from("catalog_recipe_tag_assignments").select("tag_id").eq("recipe_id", id!),
      ]);
      if (groups.error) throw groups.error;
      if (tags.error) throw tags.error;

      return {
        id: id!,
        name: toPartial(header.name),
        description: toPartial(header.description),
        status: header.status,
        userId: header.userId,
        lines: lines.sort((a, b) => a.ingredientId - b.ingredientId),
        groupIds: groups.data.map((row) => row.group_id),
        tagIds: tags.data.map((row) => row.tag_id),
      };
    },
    enabled: id !== null,
  });

/** Tipos en los que encaja la receta guardada (para avisar si una publicada pierde alguno) */
export const useSavedRecipeFits = (id: number | null) =>
  useQuery({
    queryKey: queryKeys().data.editorSavedFits(id ?? 0),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("scale_recipe_by_type", { p_recipe_id: id! });
      if (error) throw error;
      return data.filter((row) => row.fits).map((row) => row.type_id);
    },
    enabled: id !== null,
  });

/** Valor que solo cambia cuando lleva `delay` ms quieto (no lanzar una RPC por tecla) */
const useDebounced = <T,>(value: T, delay: number) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timeout);
  }, [value, delay]);
  return debounced;
};

/**
 * Tabla por tipos de las líneas sin guardar. Sin líneas válidas no se pide (la RPC daría 22023).
 * pending: las líneas han cambiado y la tabla aún no las refleja (espera o petición en curso); mientras, data es la
 * anterior
 */
export const useScaleDraftByType = (lines: RpcLine[] | null) => {
  const current = lines && lines.length ? JSON.stringify(lines) : "";
  const key = useDebounced(current, 400);
  const query = useQuery({
    queryKey: queryKeys().data.editorScaleDraft(key),
    queryFn: async (): Promise<TypeFit[]> => {
      const { data, error } = await supabase.rpc("scale_draft_recipe_by_type", { p_ingredients: JSON.parse(key) });
      if (error) throw error;
      return data.map((row) => ({ ...row, ingredients: row.ingredients as TypeFit["ingredients"] }));
    },
    enabled: key !== "",
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
  });
  return { ...query, pending: key !== current || query.isFetching };
};

/** Tipos de ingesta con su nombre y sus macros objetivo. Se leen de la tabla y no de
 * scored_search_recipe_types_for_client, que solo responde a nutricionistas: un editor no tiene por qué serlo */
export const useEditorRecipeTypes = () => {
  const language = useLanguageCode();
  return useQuery({
    queryKey: queryKeys({ language }).data.editorRecipeTypes,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("recipe_type")
        .select(`id, name: name->>${language}, kcal, hc, prot, fat, status`)
        .order("id");
      if (error) throw error;
      return data
        .map((type) => ({ ...type, name: type.name ?? String(type.id) }))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    staleTime: 30 * 60 * 1000,
  });
};

export const useEditorRecipeGroups = () => {
  const language = useLanguageCode();
  return useQuery({
    queryKey: queryKeys({ language }).data.editorRecipeGroups,
    queryFn: async () => {
      const { data, error } = await supabase.from("catalog_recipe_groups").select(`id, name: name->>${language}`);
      if (error) throw error;
      return data.map((group) => ({ id: group.id, name: group.name ?? "" })).sort((a, b) => a.name.localeCompare(b.name));
    },
    staleTime: 30 * 60 * 1000,
  });
};

/**
 * Métodos de cocinado (catalog_cooking_methods) en todos los estados de publicación (quien los usa filtra), con el
 * nombre en el idioma de la interfaz, o en español si falta
 */
export const useEditorCookingMethods = () => {
  const language = useLanguageCode();
  return useQuery({
    queryKey: queryKeys({ language }).data.editorCookingMethods,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("catalog_cooking_methods")
        .select(`id, status, fullName: name, name: name->>${language}, es: name->>es`)
        .order("id");
      if (error) throw error;
      return data.map(toNamedItem);
    },
    staleTime: 30 * 60 * 1000,
    // Son compartidos: al abrir la receta o la ventana se ve lo que han cambiado otros editores
    refetchOnMount: "always",
  });
};

export const useEditorRecipeTags = () => {
  const language = useLanguageCode();
  return useQuery({
    queryKey: queryKeys({ language }).data.editorRecipeTags,
    queryFn: async () => {
      const { data, error } = await supabase.from("catalog_recipe_tags").select(`id, name: recipe_name->>${language}`);
      if (error) throw error;
      return data
        .flatMap((tag) => (tag.id === null ? [] : [{ id: tag.id, name: tag.name ?? "" }]))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    staleTime: 30 * 60 * 1000,
  });
};

/** URL firmada de la foto (receta_<id>.jpg); null si no tiene */
export const useEditorRecipePhoto = (id: number | null) =>
  useQuery({
    queryKey: queryKeys().data.editorRecipePhoto(id ?? 0),
    queryFn: async () => (await signRecipeImages([id!]))[0],
    enabled: id !== null,
    staleTime: 50 * 60 * 1000,
  });

const invalidateRecipe = (id: number) => {
  queryClient.invalidateQueries({ queryKey: queryKeys().data.editorRecipesBase });
  queryClient.invalidateQueries({ queryKey: queryKeys().data.editorRecipe(id) });
};

export type SaveCatalogRecipe = {
  id: number | null;
  name: TranslatedText;
  // null quita la descripción
  description: TranslatedText | null;
  lines: SaveRpcLine[];
  groupIds: number[];
  tagIds: number[];
};

/** Guarda la receta entera en una transacción. Devuelve su id (el nuevo si era una receta nueva) */
export const useSaveCatalogRecipe = () =>
  useMutation({
    mutationFn: async (recipe: SaveCatalogRecipe) => {
      if (!isFullyTranslated(recipe.name)) {
        throw new Error(`Falta el nombre en: ${missingLanguages(recipe.name).join(", ")}`);
      }
      if (recipe.description !== null && !isFullyTranslated(recipe.description)) {
        throw new Error(`Falta la descripción en: ${missingLanguages(recipe.description).join(", ")}`);
      }
      const { data, error } = await supabase.rpc("save_catalog_recipe", {
        p_id: recipe.id,
        p_name: recipe.name,
        p_description: recipe.description,
        p_ingredients: recipe.lines,
        p_group_ids: recipe.groupIds,
        p_tag_ids: recipe.tagIds,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (id) => invalidateRecipe(id),
  });

/** Cambia el estado de una receta con la RPC (la base anota quién y cuándo en public_content.events) */
const transitionRecipe = async (id: number, to: ContentStatus) => {
  const { error } = await supabase.rpc("recipe_transition", { p_recipe_id: id, p_to: to });
  if (error) throw error;
  return id;
};

/** Publica un borrador o una petición; la fecha la pone la base (23514 lista lo que falta) */
export const usePublishRecipe = () =>
  useMutation({
    mutationFn: (id: number) => transitionRecipe(id, "published"),
    onSuccess: (id) => invalidateRecipe(id),
  });

/** Retira la receta del catálogo (retired): deja de verse en las búsquedas, la autora la ve como privada */
export const useUnpublishRecipe = () =>
  useMutation({
    mutationFn: (id: number) => transitionRecipe(id, "retired"),
    onSuccess: (id) => invalidateRecipe(id),
  });

/**
 * Sube (o sustituye) la foto, recipe_images/receta_<id>.jpg, solo JPG, y la anota en all_recipe_images
 * (save_catalog_recipe_image): sin esa fila, el generador de imágenes la sobrescribiría
 */
export const useUploadRecipePhoto = () =>
  useMutation({
    mutationFn: async ({ id, file }: { id: number; file: File }) => {
      const { error } = await supabase.storage
        .from("recipe_images")
        .upload(`receta_${id}.jpg`, file, { upsert: true, contentType: "image/jpeg" });
      if (error) throw error;
      const saved = await supabase.rpc("save_catalog_recipe_image", { p_recipe_id: id });
      if (saved.error) throw saved.error;
      return id;
    },
    // También si falla al anotarla: la foto ya está subida
    onSettled: (_id, _error, { id }) => queryClient.invalidateQueries({ queryKey: queryKeys().data.editorRecipePhoto(id) }),
  });
