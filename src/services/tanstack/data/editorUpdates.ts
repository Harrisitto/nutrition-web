import { useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import { useNotification } from "@src/store/slices/notification/hook";
import type { Json } from "@src/services/supabase/types";
import { CONTENT_LANGUAGES, type ContentLanguage } from "@src/helpers/translatedText";
import { queryClient } from "../queryClient";
import { queryKeys } from "../keys";

/*
 * Novedades de la app para los editores de la base de datos (public_users.database_editors).
 * - catalog_updates (id, published_at), catalog_update_changes (cada cambio con el jsonb de los cinco idiomas
 *   { es, en, pt, fr, de: { title, body } }, validado por la base) y catalog_update_feedback (solo lectura:
 *   nota 1-100 y comentario de cada nutricionista).
 * - No hay RPC: guardar es una secuencia de escrituras (novedad, cambios, borrados), sin transacción.
 * Los permisos los comprueba la base de datos; estos hooks solo sirven a la página de editores.
 */

export type ChangeText = { title: string; body: string };
/** Un cambio en edición: puede faltar cualquier idioma o estar en blanco */
export type PartialChangeText = Partial<Record<ContentLanguage, Partial<ChangeText>>>;

export type EditorUpdateChange = { id: number; text: PartialChangeText };
export type EditorUpdateFeedback = {
  nutriId: string;
  rating: number | null;
  comment: string | null;
  seen: boolean;
  updatedAt: string;
};
export type EditorUpdate = {
  id: number;
  publishedAt: string;
  changes: EditorUpdateChange[];
  feedback: EditorUpdateFeedback[];
};

/** Cambio del formulario. `key` identifica su fila */
export type DraftChange = { key: string | number; text: PartialChangeText };

/** Idiomas en los que falta el título o el texto de un cambio */
const missingChangeLanguages = (text: PartialChangeText): ContentLanguage[] =>
  CONTENT_LANGUAGES.filter((lng) => !text[lng]?.title?.trim() || !text[lng]?.body?.trim());

/** Valoración media (1-100) y número de valoraciones de una novedad; null si nadie ha valorado */
export const ratingSummary = (feedback: EditorUpdateFeedback[]) => {
  const ratings = feedback.flatMap((f) => (f.rating === null ? [] : [f.rating]));
  if (!ratings.length) return null;
  return { count: ratings.length, average: ratings.reduce((a, b) => a + b, 0) / ratings.length };
};

const parseChange = (change: Json | null): PartialChangeText => {
  const result: PartialChangeText = {};
  if (!change || typeof change !== "object" || Array.isArray(change)) return result;
  for (const lng of CONTENT_LANGUAGES) {
    const value = change[lng];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      result[lng] = {
        title: typeof value.title === "string" ? value.title : "",
        body: typeof value.body === "string" ? value.body : "",
      };
    }
  }
  return result;
};

/** Todas las novedades (más recientes primero) con sus cambios y el feedback de los nutricionistas */
export const useEditorUpdates = () =>
  useQuery({
    queryKey: queryKeys().data.editorUpdates,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<EditorUpdate[]> => {
      const [updates, changes, feedback] = await Promise.all([
        supabase.from("catalog_updates").select("*").order("published_at", { ascending: false }),
        supabase.from("catalog_update_changes").select("*").order("id"),
        supabase.from("catalog_update_feedback").select("*").order("updated_at", { ascending: false }),
      ]);
      if (updates.error) throw updates.error;
      if (changes.error) throw changes.error;
      if (feedback.error) throw feedback.error;

      return updates.data.map((update) => ({
        id: update.id,
        publishedAt: update.published_at,
        changes: changes.data
          .filter((c) => c.update_id === update.id)
          .map((c) => ({ id: c.id, text: parseChange(c.change) })),
        feedback: feedback.data
          .filter((f) => f.update_id === update.id)
          .map((f) => ({
            nutriId: f.nutri_id,
            rating: f.rating,
            comment: f.comment,
            seen: f.seen,
            updatedAt: f.updated_at,
          })),
      }));
    },
  });

const invalidateUpdates = () =>
  queryClient.invalidateQueries({ queryKey: queryKeys().data.editorUpdatesBase });

/**
 * Lo que ya está en la base: el id de la novedad (null si es nueva) y el de cada cambio, por la key de su fila en el
 * formulario. Guardar lo actualiza con cada escritura, aunque falle después: así repetirlo no duplica nada.
 */
export type SavedUpdate = { id: number | null; changeIds: Map<DraftChange["key"], number> };

export type SaveEditorUpdate = {
  saved: SavedUpdate;
  publishedAt: string;
  // Los que están en `saved` y no aquí se borran
  changes: DraftChange[];
};

// Los cinco idiomas con título y texto, como exige el jsonschema de la base
const toJsonChange = (text: PartialChangeText): Json =>
  Object.fromEntries(
    CONTENT_LANGUAGES.map((lng) => [
      lng,
      { title: text[lng]?.title?.trim() ?? "", body: text[lng]?.body?.trim() ?? "" },
    ]),
  );

/** Guarda la novedad y sus cambios. Devuelve el id de la novedad (el nuevo si era nueva) */
export const useSaveEditorUpdate = () => {
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async ({ saved, ...update }: SaveEditorUpdate) => {
      if (!update.changes.length) throw new Error("La novedad necesita al menos un cambio");
      if (update.changes.some((c) => missingChangeLanguages(c.text).length)) {
        throw new Error("Falta título o texto en algún idioma");
      }

      let { id } = saved;
      if (id === null) {
        const { data, error } = await supabase
          .from("catalog_updates")
          .insert({ published_at: update.publishedAt })
          .select("id")
          .single();
        if (error) throw error;
        id = data.id;
        saved.id = id;
      } else {
        const { error } = await supabase
          .from("catalog_updates")
          .update({ published_at: update.publishedAt })
          .eq("id", id);
        if (error) throw error;
      }

      for (const change of update.changes) {
        const json = toJsonChange(change.text);
        const changeId = saved.changeIds.get(change.key);
        if (changeId === undefined) {
          const { data, error } = await supabase
            .from("catalog_update_changes")
            .insert({ update_id: id, change: json })
            .select("id")
            .single();
          if (error) throw error;
          saved.changeIds.set(change.key, data.id);
        } else {
          const { error } = await supabase.from("catalog_update_changes").update({ change: json }).eq("id", changeId);
          if (error) throw error;
        }
      }

      const deleted = [...saved.changeIds].filter(([key]) => !update.changes.some((change) => change.key === key));
      if (deleted.length) {
        const { error } = await supabase
          .from("catalog_update_changes")
          .delete()
          .in("id", deleted.map(([, changeId]) => changeId));
        if (error) throw error;
        deleted.forEach(([key]) => saved.changeIds.delete(key));
      }
      return id;
    },
    onSuccess: invalidateUpdates,
    // Si falla a medias, lo ya escrito se ve al recargar
    onError: (error) => {
      addMutationError(error);
      invalidateUpdates();
    },
  });
};

/** Borra una novedad; sus cambios y el feedback se borran en cascada */
export const useDeleteEditorUpdate = () => {
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from("catalog_updates").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidateUpdates,
    onError: addMutationError,
  });
};
