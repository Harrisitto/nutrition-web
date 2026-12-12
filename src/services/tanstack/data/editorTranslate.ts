import { FunctionsHttpError } from "@supabase/supabase-js";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import { useNotification } from "@src/store/slices/notification/hook";
import type { ContentLanguage, TranslatedText } from "@src/helpers/translatedText";

/*
 * Edge Functions de ayuda al editor de recetas del catálogo: traducir textos y adivinar grupos y etiquetas.
 * Solo funcionan para los editores de la base de datos (public_users.database_editors): la función comprueba
 * el JWT de la sesión (401 sin sesión, 403 si no es editor). Un 502 es un fallo del servicio y se puede
 * reintentar. Ninguna de las dos guarda nada.
 */

const MAX_TRANSLATE_ITEMS = 100;
const MAX_TRANSLATE_TEXT_LENGTH = 10_000;
const MAX_TRANSLATE_ID_LENGTH = 100;
const MAX_GUESS_NAME_LENGTH = 200;
const MAX_GUESS_PREPARATION_LENGTH = 10_000;
const MAX_GUESS_INGREDIENTS = 50;
const MAX_GUESS_INGREDIENT_LENGTH = 200;

export type TranslateRequestItem = {
  // Idioma del texto original
  language: ContentLanguage;
  // Clave propia, única en la petición (máx 100 caracteres). No se traduce
  id: string;
  text: string;
};

export type TranslatedItem = { id: string } & TranslatedText;

const validateTranslateItems = (items: TranslateRequestItem[]) => {
  if (items.length > MAX_TRANSLATE_ITEMS) {
    throw new Error(`translate_text: máximo ${MAX_TRANSLATE_ITEMS} textos por petición`);
  }
  const ids = new Set<string>();
  for (const item of items) {
    if (item.id.length > MAX_TRANSLATE_ID_LENGTH) {
      throw new Error(`translate_text: el id supera ${MAX_TRANSLATE_ID_LENGTH} caracteres`);
    }
    if (item.text.length > MAX_TRANSLATE_TEXT_LENGTH) {
      throw new Error(`translate_text: el texto "${item.id}" supera ${MAX_TRANSLATE_TEXT_LENGTH} caracteres`);
    }
    if (ids.has(item.id)) {
      throw new Error(`translate_text: id repetido "${item.id}"`);
    }
    ids.add(item.id);
  }
};

/**
 * Traduce textos a los cinco idiomas (edge function translate_text). Resuelve a un record indexado por id.
 * No filtra idiomas: devuelve los cinco aunque ya existieran.
 */
export const useTranslateText = () => {
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async (items: TranslateRequestItem[]): Promise<Record<string, TranslatedText>> => {
      validateTranslateItems(items);

      const { data, error } = await supabase.functions.invoke<TranslatedItem[]>("translate_text", {
        body: items,
      });
      if (error) throw error;
      if (!data) throw new Error("translate_text returned no data");

      const byId: Record<string, TranslatedText> = {};
      for (const { id, es, en, pt, fr, de } of data) {
        byId[id] = { es, en, pt, fr, de };
      }
      return byId;
    },
    onError: addMutationError,
  });
};

export type GuessRecipePropsRequest = {
  name: string;
  preparation: string;
  // Nombres de los ingredientes actuales de la receta (incluso sin guardar). La función los usa como evidencia:
  // lo que no esté en la lista no cuenta como presente (clave en las etiquetas de intolerancias), así que debe ser completa.
  // Se recortan y se quitan repetidos y vacíos; la clave solo se envía si queda alguno
  ingredients?: string[];
  // [0, 1). Si no viene no se envía la clave y la función usa su corte por defecto (0.9)
  min_confidence?: number;
};

/** min_confidence fuera de rango o no numérico (400 de la función o validación previa). La UI lo traduce. */
export class InvalidMinConfidenceError extends Error {
  constructor() {
    super("guess_recipe_props: min_confidence debe ser un número en [0, 1)");
    this.name = "InvalidMinConfidenceError";
  }
}

/** 400 de guess_recipe_props cuya causa no es el umbral (o no se pudo saber). La UI muestra un mensaje genérico. */
export class GuessRecipeBadRequestError extends Error {
  constructor() {
    super("guess_recipe_props: petición no válida (400)");
    this.name = "GuessRecipeBadRequestError";
  }
}

// Misma normalización que la función: recorta, descarta vacíos y repetidos
const normalizeGuessIngredients = (names: string[] | undefined): string[] => {
  const unique = [...new Set((names ?? []).map((name) => name.trim()).filter(Boolean))];
  if (unique.length > MAX_GUESS_INGREDIENTS) {
    throw new Error(`guess_recipe_props: máximo ${MAX_GUESS_INGREDIENTS} ingredientes`);
  }
  const tooLong = unique.find((name) => name.length > MAX_GUESS_INGREDIENT_LENGTH);
  if (tooLong !== undefined) {
    throw new Error(`guess_recipe_props: el ingrediente "${tooLong.slice(0, 30)}…" supera ${MAX_GUESS_INGREDIENT_LENGTH} caracteres`);
  }
  return unique;
};

export type GuessRecipePropsResponse = {
  // catalog_recipe_groups.id y catalog_recipe_tags.id con confianza estrictamente mayor que el umbral (lo aplica la función)
  group_ids: number[];
  tag_ids: number[];
};

/** Adivina grupos y etiquetas de una receta con Gemini (edge function guess_recipe_props). No guarda nada. */
export const useGuessRecipeProps = () => {
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async (body: GuessRecipePropsRequest): Promise<GuessRecipePropsResponse> => {
      if (body.name.length > MAX_GUESS_NAME_LENGTH) {
        throw new Error(`guess_recipe_props: el nombre supera ${MAX_GUESS_NAME_LENGTH} caracteres`);
      }
      if (body.preparation.length > MAX_GUESS_PREPARATION_LENGTH) {
        throw new Error(`guess_recipe_props: la preparación supera ${MAX_GUESS_PREPARATION_LENGTH} caracteres`);
      }

      const { min_confidence } = body;
      if (min_confidence !== undefined && !(Number.isFinite(min_confidence) && min_confidence >= 0 && min_confidence < 1)) {
        throw new InvalidMinConfidenceError();
      }

      const ingredients = normalizeGuessIngredients(body.ingredients);

      const { data, error } = await supabase.functions.invoke<GuessRecipePropsResponse>("guess_recipe_props", {
        // Sin clave si no se ha elegido umbral ni hay ingredientes
        body: {
          name: body.name,
          preparation: body.preparation,
          ...(ingredients.length ? { ingredients } : {}),
          ...(min_confidence === undefined ? {} : { min_confidence }),
        },
      });
      if (error instanceof FunctionsHttpError && error.context instanceof Response && error.context.status === 400) {
        // El 400 puede venir del umbral o de los ingredientes: se distingue por el cuerpo si se puede leer
        let detail = "";
        try {
          detail = JSON.stringify(await error.context.json()).toLowerCase();
        } catch {
          // Cuerpo ilegible: se queda en genérico
        }
        if (min_confidence !== undefined && detail.includes("min_confidence")) throw new InvalidMinConfidenceError();
        throw new GuessRecipeBadRequestError();
      }
      if (error) throw error;
      if (!data) throw new Error("guess_recipe_props returned no data");
      return data;
    },
    // El umbral inválido y el 400 genérico los muestra la UI junto al botón
    onError: (error) => {
      if (!(error instanceof InvalidMinConfidenceError || error instanceof GuessRecipeBadRequestError)) addMutationError(error);
    },
  });
};
