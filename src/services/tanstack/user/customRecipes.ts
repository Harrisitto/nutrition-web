import { useMemo } from "react";
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { CONTENT_LANGUAGES, type TranslatedText } from "@src/helpers/translatedText";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { supabase } from "@src/services/supabase/client";
import { useNotification } from "@src/store/slices/notification/hook";
import { useAppSelector } from "@src/store/store";
import { useGetAuthSession } from "../auth/get";
import { selectIngredient } from "../data/ingredients";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";

/*
 * Recetas propias (vistas user_recipes + user_recipe_ingredients, schemas/schema_recipes_user_recipes.sql
 * en nutrition-proton). Una receta es una lista de alimentos del catálogo (catalog_ingredients) con su
 * cantidad en una unidad del alimento (amount + unit_id), y su dueño (user_id) es un cliente o el
 * nutricionista. El nutricionista lee y escribe las suyas y las de sus clientes aceptados (escribir
 * requiere suscripción activa: 55000 sin ella, 42501 sin permiso).
 * Se guardan con la RPC upsert_custom_recipe con p_public_recipes (provisional, TODELETE.md en
 * nutrition-proton): receta y alimentos en una sola transacción.
 * Las recetas ya no tienen tipo: a qué tipos llega una receta lo decide la base de datos por sus macros.
 * Una receta aprobada (approved_at) no se borra: borrarla solo quita el autor y deja de verse.
 */

const RECIPES_TABLE = "user_recipes" as const;
const RECIPES_FOR_TYPE_PAGE_SIZE = 20;

const selectCustomRecipe = (language: ReturnType<typeof useLanguageCode>) =>
  `id, owner_id: user_id, name: name->>${language}, description: description->>${language},
  url, status,
  ingredients: user_recipe_ingredients(
    amount,
    unit_id,
    ingredient: catalog_ingredients(${selectIngredient(language)})
  )` as const;

export type CustomRecipe = NonNullable<
  ReturnType<typeof useFetchMyCustomRecipes>["data"]
>[number];

/**
 * Recetas propias de `ownerId`, ordenadas por nombre, sin las publicadas en el catálogo (is_global con
 * revised_at): esas se gestionan en el editor de recetas. Editarlas por user_recipes las despublica (quita
 * revised_at) y borrarlas les quita el autor. Las peticiones sin revisar sí salen. Mismo filtro que nutrition-app
 */
const useFetchCustomRecipesOf = (ownerId: string | null | undefined) => {
  const language = useLanguageCode();

  return useQuery({
    queryKey: queryKeys({ userId: ownerId, language }).user.customRecipes,
    queryFn: async () => {
      if (!ownerId) throw new Error("Owner ID is required to fetch custom recipes");
      const { data, error } = await supabase
        .from(RECIPES_TABLE)
        .select(selectCustomRecipe(language))
        .eq("user_id", ownerId)
        .or("is_global.is.false,revised_at.is.null");

      if (error) {
        throw error;
      }
      // Ordenado aquí: `order("name")` ordenaría por el JSON, no por el texto traducido
      return data
        .map((recipe) => ({ ...recipe, name: recipe.name ?? "" }))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    enabled: !!ownerId,
  });
};

/** Recetas propias del nutricionista autenticado */
export const useFetchMyCustomRecipes = () => {
  const { data: session } = useGetAuthSession();
  return useFetchCustomRecipesOf(session?.userId);
};

/** Recetas propias del cliente seleccionado */
export const useFetchClientCustomRecipes = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  return useFetchCustomRecipesOf(userId);
};

/** Lo que necesitan la lista y el gestor de recetas: una query o la unión de varias */
export type CustomRecipesQuery = {
  data: CustomRecipe[] | undefined;
  isLoading: boolean;
  isError: boolean;
};

/** Recetas del cliente seleccionado y del nutricionista juntas, ordenadas por nombre */
export const useFetchClientAndMyCustomRecipes = (): CustomRecipesQuery => {
  const client = useFetchClientCustomRecipes();
  const mine = useFetchMyCustomRecipes();

  const data = useMemo(
    () =>
      client.data && mine.data
        ? [...client.data, ...mine.data].sort((a, b) => a.name.localeCompare(b.name))
        : undefined,
    [client.data, mine.data],
  );

  return {
    data,
    isLoading: client.isLoading || mine.isLoading,
    isError: client.isError || mine.isError,
  };
};

/**
 * Recetas propias (RPC get_custom_recipes_for_type con p_public_recipes): las del nutricionista y las
 * del cliente seleccionado. Con `typeId`, solo las que se pueden escalar a ese tipo (llegan a sus macros,
 * según public.user_recipe_type_ingredients); con null, todas, con sus cantidades de
 * partida. Paginadas por cursor (id de la última). Solo traen los datos de la receta, sin alimentos
 */
export const useFetchCustomRecipesForType = ({
  typeId,
  search = "",
  enabled = true,
}: {
  typeId?: number | null;
  search?: string;
  enabled?: boolean;
}) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);

  return useInfiniteQuery({
    queryKey: queryKeys({ userId, searchStr: search }).user.customRecipesForType(typeId),
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase.rpc("get_custom_recipes_for_type", {
        p_user_id: userId!,
        p_type_id: typeId ?? null,
        p_public_recipes: true,
        p_search: search || undefined,
        p_page_size: RECIPES_FOR_TYPE_PAGE_SIZE,
        p_after_id: pageParam ?? undefined,
      });

      if (error) {
        throw error;
      }
      return data;
    },
    initialPageParam: null as number | null,
    // Página incompleta = no hay más
    getNextPageParam: (lastPage): number | undefined => {
      const last = lastPage.at(-1);
      if (!last || lastPage.length < RECIPES_FOR_TYPE_PAGE_SIZE) return undefined;
      return last.id;
    },
    enabled: enabled && !!userId && typeId !== undefined,
  });
};

/**
 * Crea (sin `id`) o actualiza una receta propia con la lista completa de sus alimentos: los que no
 * vienen se borran de la receta. `toClient`: la receta nueva es del cliente seleccionado; si no, del
 * nutricionista. Al actualizar, el dueño no cambia. Devuelve el id de la receta
 */
export const useUpsertCustomRecipe = ({ toClient = false }: { toClient?: boolean } = {}) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const { data: session } = useGetAuthSession();
  const nutriId = session?.userId;
  const ownerId = toClient ? userId : nutriId;

  return useMutation({
    mutationFn: async ({
      id,
      name,
      description,
      ingredients,
    }: {
      id?: number;
      name: string;
      description: string | null;
      ingredients: { ingredient_id: number; amount: number; unit_id: number }[];
    }) => {
      if (!id && !ownerId) throw new Error("Owner ID is required to save a custom recipe");
      const { data, error } = await supabase.rpc("upsert_custom_recipe", {
        // Los tipos generados no marcan los argumentos como nullables, pero la RPC acepta null:
        // p_id null crea la receta y p_description null la deja sin descripción
        p_id: (id ?? null) as number,
        // Al actualizar el dueño no cambia: null evita el error 22023 si la receta es de otro dueño
        // (p.ej. una del nutricionista editada desde la página del cliente)
        p_owner_id: (id ? null : ownerId) as string,
        p_name: name.trim(),
        p_description: (description?.trim() || null) as string,
        p_ingredients: ingredients,
        // Provisional (TODELETE.md): escribe en public_recipes por user_recipes y user_recipe_ingredients
        p_public_recipes: true,
      });

      if (error) {
        throw error;
      }
      return data;
    },
    onSuccess: () => {
      // Una receta editada puede ser de otro dueño que ownerId: se refrescan todas
      queryClient.invalidateQueries({
        queryKey: queryKeys().user.customRecipesAll,
      });
    },
  });
};

type RecipeLineSettings = {
  ingredient_id: number;
  scale_factor: number | null;
  weight_factor: number | null;
  cooking_method_id: number | null;
  comment: TranslatedText | null;
};

const selectRecipeSettings = "ingredient_id, scale_factor, weight_factor, cooking_method_id, comment" as const;

/** Alimento de una receta que se crea a partir de una comida */
export type NewRecipeLine = {
  ingredientId: number;
  /** El de la receta de partida, si se ha sustituido; si no, el mismo */
  originalIngredientId: number | null;
  amount: number;
  unitId: number;
  cookingMethodId: number;
};

/**
 * Crea una receta propia con los alimentos y las cantidades de una comida planificada, del cliente seleccionado o
 * (`toNutri`) del nutricionista. De la receta de partida (`baseId`) copia la descripción y cómo escala cada alimento;
 * la foto y las etiquetas no. Escribe en las vistas y no con upsert_custom_recipe, que pondría a todas las líneas la
 * cocción y el escalado por defecto
 */
export const useCreateRecipeFromMeal = () => {
  const clientId = useAppSelector((state) => state.config.selectedUserId);
  const nutriId = useGetAuthSession().data?.userId;
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async ({
      name,
      toNutri,
      baseId,
      lines,
    }: {
      name: string;
      toNutri: boolean;
      /** null: comida sin receta */
      baseId: number | null;
      lines: NewRecipeLine[];
    }) => {
      const ownerId = toNutri ? nutriId : clientId;
      if (!ownerId) throw new Error("Owner ID is required to create a recipe");

      const [catalog, own] = baseId
        ? await Promise.all([
            supabase
              .from("catalog_recipes")
              .select(`description, url, lines: catalog_recipe_ingredients(${selectRecipeSettings})`)
              .eq("id", baseId)
              .maybeSingle(),
            supabase
              .from(RECIPES_TABLE)
              .select(`description, url, lines: user_recipe_ingredients(${selectRecipeSettings})`)
              .eq("id", baseId)
              .maybeSingle(),
          ])
        : [];
      const readError = catalog?.error ?? own?.error;
      if (readError) throw readError;
      const base = catalog?.data ?? own?.data;
      const settings = new Map((base?.lines as RecipeLineSettings[] | undefined)?.map((line) => [line.ingredient_id, line]));

      const { data: created, error } = await supabase
        .from(RECIPES_TABLE)
        .insert({
          user_id: ownerId,
          name: Object.fromEntries(CONTENT_LANGUAGES.map((language) => [language, name])),
          description: base?.description,
          url: base?.url,
        })
        .select("id")
        .single();
      if (error) throw error;
      const { error: linesError } = await supabase.from("user_recipe_ingredients").insert(
        lines.map(({ ingredientId, originalIngredientId, amount, unitId, cookingMethodId }) => {
          const baseLine = settings.get(ingredientId);
          // Un alimento sustituido escala como el que había; el comentario y el peso eran del otro
          const scaling = baseLine ?? settings.get(originalIngredientId ?? ingredientId);
          return {
            recipe_id: created.id,
            ingredient_id: ingredientId,
            amount,
            unit_id: unitId,
            cooking_method_id: cookingMethodId,
            // Uno que no está en la receta de partida escala, como por defecto en una receta propia
            scale_factor: scaling ? scaling.scale_factor : 1,
            // El peso de la receta de partida solo vale con su cocción; null: el de la cocción de la comida
            weight_factor: baseLine?.cooking_method_id === cookingMethodId ? baseLine.weight_factor : null,
            comment: baseLine?.comment ?? null,
          };
        }),
      );
      if (linesError) {
        // Que no quede una receta vacía
        await supabase.from(RECIPES_TABLE).delete().eq("id", created.id);
        throw linesError;
      }
      return created.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys().user.customRecipesAll });
    },
    onError: addMutationError,
  });
};

/**
 * Borra una receta propia (sus alimentos se borran en cascada). Una aprobada no se borra: pierde el
 * autor y deja de verse igual. 42501 si es una receta que quedó al juntar duplicados
 */
export const useDeleteCustomRecipe = () => {
  return useMutation({
    mutationFn: async (recipeId: number) => {
      const { data, error } = await supabase
        .from(RECIPES_TABLE)
        .delete()
        .eq("id", recipeId)
        .select("id, owner_id: user_id")
        // Sin fila borrada (no existe o la RLS no deja) maybeSingle da null en vez de error
        .maybeSingle();

      if (error) {
        throw error;
      }
      if (!data) {
        throw new Error("Custom recipe not found");
      }
      return data;
    },
    onSuccess: ({ id, owner_id }) => {
      queryClient.setQueriesData<CustomRecipe[]>(
        { queryKey: queryKeys({ userId: owner_id }).user.customRecipesBase },
        (old) => old?.filter((recipe) => recipe.id !== id),
      );
      // Las listas por tipo son InfiniteData y mezclan dueños: se recargan
      queryClient.invalidateQueries({
        queryKey: queryKeys().user.customRecipesForTypeBase,
      });
    },
  });
};
