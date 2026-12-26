import { useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import type { ContentStatus } from "@src/services/supabase/database";
import type { PartialTranslatedText, TranslatedText } from "@src/helpers/translatedText";
import { queryClient } from "../queryClient";
import { queryKeys } from "../keys";

/*
 * Unidades, estados de pesaje, métodos de cocinado y fuentes del catálogo, tal como los gestionan los editores desde
 * los formularios de ingredientes y de recetas (las listas las dan useEditorIngredientOptions y
 * useEditorCookingMethods). Se crean como borrador, se editan, y se publican o retiran con su RPC *_transition. No se
 * borran. Los permisos los comprueba la base de datos.
 */

export type CatalogKind = "units" | "weighingStates" | "cookingMethods" | "sources";

type CatalogItemBase = { id: number; name: string; status: ContentStatus };

/** Unidad, estado de pesaje o método. `name`: en el idioma de la interfaz; `symbol`: solo algunas unidades (g, ml) */
export type EditorNamedItem = CatalogItemBase & { fullName: PartialTranslatedText; symbol: string | null };

/** Fuente de los datos nutricionales: nombre sin idiomas y enlace opcional */
export type EditorSourceItem = CatalogItemBase & { url: string | null };

export type EditorCatalogItem = EditorNamedItem | EditorSourceItem;

const TABLES = {
  units: "catalog_units",
  weighingStates: "catalog_weighing_states",
  cookingMethods: "catalog_cooking_methods",
} as const;

// Devuelve la promesa de la lista para que la ventana siga con los datos nuevos cuando se ejecute su onSuccess
const invalidateCatalogs = (kind: CatalogKind) => {
  const { data } = queryKeys();
  // Los métodos, solo su lista: el formulario de la receta abierto tiene cambios sin guardar
  if (kind === "cookingMethods") {
    return queryClient.invalidateQueries({ queryKey: data.editorCookingMethodsBase });
  }
  // Sin la lista ni el detalle de ingredientes, por lo mismo. El catálogo de alimentos (customIngredients) tampoco:
  // de las unidades solo lleva el símbolo, que aquí no se edita
  if (kind === "units") queryClient.invalidateQueries({ queryKey: data.unitsBase });
  return queryClient.invalidateQueries({ queryKey: data.editorIngredientOptionsBase });
};

type CatalogSave = { id: number | null } & (
  | { kind: Exclude<CatalogKind, "sources">; name: TranslatedText }
  | { kind: "sources"; name: string; url: string | null }
);

const saveItem = (item: CatalogSave) => {
  const { id } = item;
  if (item.kind === "sources") {
    const values = { name: item.name, url: item.url };
    const table = supabase.from("catalog_sources");
    return id === null
      ? table.insert({ ...values, status: "draft" }).select("id").single()
      : table.update(values).eq("id", id).select("id").single();
  }
  const table = supabase.from(TABLES[item.kind]);
  return id === null
    ? table.insert({ name: item.name, status: "draft" }).select("id").single()
    : table.update({ name: item.name }).eq("id", id).select("id").single();
};

/** Crea (id null, como borrador) o edita. Devuelve su id */
export const useSaveCatalogItem = () =>
  useMutation({
    mutationFn: async (item: CatalogSave) => {
      const { data, error } = await saveItem(item);
      if (error) throw error;
      return data.id as number;
    },
    onSuccess: (_, { kind }) => invalidateCatalogs(kind),
  });

const transitionItem = (kind: CatalogKind, id: number, to: "published" | "retired") => {
  switch (kind) {
    case "units":
      return supabase.rpc("catalog_units_transition", { p_unit_id: id, p_to: to });
    case "weighingStates":
      return supabase.rpc("catalog_weighing_states_transition", { p_weighing_state_id: id, p_to: to });
    case "cookingMethods":
      return supabase.rpc("catalog_cooking_methods_transition", { p_cooking_method_id: id, p_to: to });
    case "sources":
      return supabase.rpc("catalog_sources_transition", { p_source_id: id, p_to: to });
  }
};

export const useTransitionCatalogItem = () =>
  useMutation({
    mutationFn: async ({ kind, id, to }: { kind: CatalogKind; id: number; to: Extract<ContentStatus, "published" | "retired"> }) => {
      const { error } = await transitionItem(kind, id, to);
      if (error) throw error;
    },
    onSuccess: (_, { kind }) => invalidateCatalogs(kind),
  });

const COUNT = { count: "exact", head: true } as const;

// Consultas cuya suma es el uso. En los métodos, las líneas de publicadas y de borradores (vistas sin filas comunes)
const usageQueries = (kind: CatalogKind, id: number) => {
  switch (kind) {
    case "units":
      return [supabase.from("catalog_ingredient_units").select("ingredient_id", COUNT).eq("unit_id", id)];
    case "weighingStates":
      return [supabase.from("catalog_ingredients").select("id", COUNT).eq("weighing_state_id", id)];
    case "sources":
      return [supabase.from("catalog_ingredients").select("id", COUNT).eq("source_id", id)];
    case "cookingMethods":
      return [
        supabase.from("catalog_recipe_ingredients").select("recipe_id", COUNT).eq("cooking_method_id", id),
        supabase.from("catalog_recipe_draft_ingredients").select("recipe_id", COUNT).eq("cooking_method_id", id),
      ];
  }
};

/** Cuántos ingredientes usan una unidad, un estado de pesaje o una fuente, o cuántos ingredientes de recetas un método */
export const useCatalogUsage = (kind: CatalogKind, id: number | null) =>
  useQuery({
    queryKey: queryKeys().data.editorCatalogUsage(kind, id ?? 0),
    queryFn: async () => {
      const results = await Promise.all(usageQueries(kind, id!));
      return results.reduce((total, { count, error }) => {
        if (error) throw error;
        return total + (count ?? 0);
      }, 0);
    },
    enabled: id !== null,
    refetchOnMount: "always",
  });
