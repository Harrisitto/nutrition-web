import { useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import type { ContentStatus } from "@src/services/supabase/database";
import type { PartialTranslatedText, TranslatedText } from "@src/helpers/translatedText";
import { queryClient } from "../queryClient";
import { queryKeys } from "../keys";

/*
 * Unidades, estados de pesaje y métodos de cocinado del catálogo, tal como los gestionan los editores desde los
 * formularios de ingredientes y de recetas (las listas las dan useEditorIngredientOptions y useEditorCookingMethods).
 * Se crean como borrador, se renombran, y se publican o retiran con su RPC *_transition. No se borran. Los permisos
 * los comprueba la base de datos.
 */

export type CatalogKind = "units" | "weighingStates" | "cookingMethods";

/** Unidad, estado de pesaje o método. `name`: en el idioma de la interfaz; `symbol`: solo algunas unidades (g, ml) */
export type EditorCatalogItem = {
  id: number;
  name: string;
  fullName: PartialTranslatedText;
  status: ContentStatus;
  symbol: string | null;
};

const TABLES = {
  units: "catalog_units",
  weighingStates: "catalog_weighing_states",
  cookingMethods: "catalog_cooking_methods",
} as const;

// Devuelve la promesa de la lista para que la ventana siga con los datos nuevos cuando se ejecute su onSuccess
const invalidateCatalogs = (kind: CatalogKind) => {
  const { data } = queryKeys();
  // Claves sin idioma: el prefijo de todas sus variantes.
  // Los métodos, solo su lista: el formulario de la receta abierto tiene cambios sin guardar
  if (kind === "cookingMethods") {
    return queryClient.invalidateQueries({ queryKey: data.editorCookingMethods.slice(0, 2) });
  }
  // Sin la lista ni el detalle de ingredientes, por lo mismo
  queryClient.invalidateQueries({ queryKey: data.units.slice(0, 2) });
  queryClient.invalidateQueries({ queryKey: data.customIngredientsBase });
  return queryClient.invalidateQueries({ queryKey: data.editorIngredientOptions.slice(0, 2) });
};

/** Crea (id null, como borrador) o renombra. Devuelve su id */
export const useSaveCatalogItem = () =>
  useMutation({
    mutationFn: async ({ kind, id, name }: { kind: CatalogKind; id: number | null; name: TranslatedText }) => {
      const table = TABLES[kind];
      const { data, error } =
        id === null
          ? await supabase.from(table).insert({ name, status: "draft" }).select("id").single()
          : await supabase.from(table).update({ name }).eq("id", id).select("id").single();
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
    case "cookingMethods":
      return [
        supabase.from("catalog_recipe_ingredients").select("recipe_id", COUNT).eq("cooking_method_id", id),
        supabase.from("catalog_recipe_draft_ingredients").select("recipe_id", COUNT).eq("cooking_method_id", id),
      ];
  }
};

/** Cuántos ingredientes usan una unidad o un estado de pesaje, o cuántos ingredientes de recetas un método */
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
