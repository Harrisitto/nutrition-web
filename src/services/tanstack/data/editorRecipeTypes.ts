import { useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import type { ContentStatus } from "@src/services/supabase/database";
import { queryClient } from "../queryClient";
import { queryKeys } from "../keys";
import { customRecipeTypeIdOptions } from "./catalogIds";
import { Macros } from "@src/helpers/macros";
import { toPartial } from "./editorRecipes";
import type { PartialTranslatedText, TranslatedText } from "@src/helpers/translatedText";

/*
 * Editor de tipos de comida (recipe_type), solo para los editores de la base de datos (public_users.database_editors).
 * - Nombre y comentario en los cinco idiomas (es, en, pt, fr y de) y macros objetivo (hc, prot, fat y kcal).
 * - Se crean como borrador; publicar y retirar son cambios de estado con la RPC recipe_type_transition. No se borran.
 * - «Receta propia» no es un tipo que gestionen los editores y no sale.
 * - El nombre de tipo de una comida planificada lo calcula la base a partir de sus macros (closestPublishedType
 *   replica la regla para avisar antes de retirar).
 * Los permisos los comprueba la base de datos; estos hooks solo sirven a la página de editores.
 */

export type EditorTypeStatus = "published" | "draft" | "retired";

export type TypeMacros = { hc: number; prot: number; fat: number };

export type EditorType = TypeMacros & {
  id: number;
  // Los cinco idiomas del jsonb; en datos antiguos puede faltar alguno
  name: PartialTranslatedText;
  comment: PartialTranslatedText;
  kcal: number;
  status: EditorTypeStatus;
};

export const typeKcal = (hc: number, prot: number, fat: number) => new Macros(prot, fat, hc).kcal;

/** Texto en el idioma de la interfaz, con respaldo en español */
export const localizedText = (text: PartialTranslatedText, language: string) =>
  text[language as keyof PartialTranslatedText]?.trim() || text.es?.trim() || "";

/**
 * Réplica de public_planning.shared_closest_type con p_fits = true: el tipo publicado más cercano a `macros` entre
 * los que tienen cada macro a no más de max(10 % del macro del tipo, 2 g); a igualdad, el id menor. null si ninguno
 */
export const closestPublishedType = (macros: TypeMacros, types: EditorType[], exceptId?: number): EditorType | null => {
  let best: EditorType | null = null;
  let bestScore = Infinity;
  for (const type of types) {
    if (type.id === exceptId || type.status !== "published" || type.hc + type.prot + type.fat <= 0) continue;
    if (!Macros.from(macros).fits(Macros.from(type))) continue;
    const score = typeKcal(
      Math.abs(macros.hc - type.hc),
      Math.abs(macros.prot - type.prot),
      Math.abs(macros.fat - type.fat),
    );
    if (score < bestScore || (score === bestScore && best !== null && type.id < best.id)) {
      best = type;
      bestScore = score;
    }
  }
  return best;
};

/** Otro tipo publicado con exactamente los mismos macros; null si no hay */
export const sameMacrosType = (macros: TypeMacros, types: EditorType[], exceptId?: number): EditorType | null =>
  types.find(
    (type) =>
      type.id !== exceptId &&
      type.status === "published" &&
      type.hc === macros.hc &&
      type.prot === macros.prot &&
      type.fat === macros.fat,
  ) ?? null;

/** Todos los tipos, por id */
export const useEditorTypes = () =>
  useQuery({
    queryKey: queryKeys().data.editorTypes,
    queryFn: async (): Promise<EditorType[]> => {
      const customTypeId = await queryClient.ensureQueryData(customRecipeTypeIdOptions);
      const { data, error } = await supabase
        .from("recipe_type")
        .select("id, name, comment, kcal, hc, prot, fat, status")
        .order("id");
      if (error) throw error;
      return data
        .filter((type) => type.id !== customTypeId)
        .map((type) => ({
          ...type,
          name: toPartial(type.name),
          comment: toPartial(type.comment),
          // Los tipos de comida no pasan por revisión: solo estos tres estados
          status: type.status as EditorTypeStatus,
        }));
    },
    // Los tipos son compartidos: al volver a la lista o a la pestaña se ve lo que han cambiado otros editores
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

// Sin devolver la promesa: la mutación no espera a las consultas, así los onSuccess de la pantalla se ejecutan antes
// de que el formulario se remonte con los datos nuevos
const invalidateTypes = () => {
  const { data, user } = queryKeys();
  [
    data.editorTypes,
    data.editorRecipeTypesBase,
    data.editorRecipesBase,
    data.editorScaleDraftBase,
    data.recipeTypesBase,
    data.recipeTypeBase,
    data.allTypesBase,
    // El nombre del tipo de una comida planificada se calcula en la base
    user.planingAllUsers,
    user.mealsAllUsers,
    user.presetsBase,
  ].forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
};

export type SaveEditorType = TypeMacros & {
  id: number | null;
  name: TranslatedText;
  // null quita el comentario
  comment: TranslatedText | null;
  kcal: number;
};

/** Crea (como borrador) o actualiza un tipo sin tocar su estado. Devuelve su id */
export const useSaveEditorType = () =>
  useMutation({
    mutationFn: async ({ id, ...values }: SaveEditorType) => {
      const query =
        id === null
          ? supabase.from("recipe_type").insert({ ...values, status: "draft" })
          : supabase.from("recipe_type").update(values).eq("id", id);
      // single(): si no se ha escrito ninguna fila es un error
      const { data, error } = await query.select("id").single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: () => invalidateTypes(),
  });

/** Publica o retira un tipo (RPC recipe_type_transition) */
export const useTransitionEditorType = () =>
  useMutation({
    mutationFn: async ({ id, to }: { id: number; to: Extract<ContentStatus, "published" | "retired"> }) => {
      const { error } = await supabase.rpc("recipe_type_transition", { p_type_id: id, p_to: to });
      if (error) throw error;
    },
    onSuccess: () => invalidateTypes(),
  });
