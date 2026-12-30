import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import { isUniqueViolation } from "@src/services/supabase/errors";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { useNotification } from "@src/store/slices/notification/hook";
import { useGetAuthSession } from "../auth/get";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";
import { signRecipeImages } from "./recipes";

/**
 * Los selectores del planing que dependen de la dieta del cliente: tipos (diet_fit, primero los que llegan) y
 * recetas (in_diet, primero las de la dieta). Se refrescan al cambiar la dieta o sus recetas: los de ese
 * cliente, o los de todos sin `clientId` (p.ej. al borrar una dieta que pueden tener varios)
 */
export const invalidateDietDependentSelectors = (clientId?: string | null) => {
  const keys = clientId ? queryKeys({ userId: clientId }).data : null;
  queryClient.invalidateQueries({ queryKey: keys?.recipeTypesForClient ?? queryKeys().data.recipeTypesBase });
  queryClient.invalidateQueries({ queryKey: keys?.topRecipesForClient ?? queryKeys().data.topRecipesBase });
};

// =====================================================================================================
// Dietas (plantillas) del nutricionista: nutri_diets
// =====================================================================================================

export type Diet = { id: number; name: string; created_at: string };

export const useFetchDiets = () => {
  const userId = useGetAuthSession().data?.userId;

  return useQuery({
    queryKey: queryKeys({ userId }).data.diets,
    queryFn: async (): Promise<Diet[]> => {
      const { data, error } = await supabase
        .from("nutri_diets")
        .select("id, name, created_at")
        .order("name");
      if (error) throw error;
      return data.map((diet) => ({ ...diet, name: diet.name ?? "" }));
    },
    enabled: !!userId,
  });
};

const useInvalidateDiets = () => {
  const userId = useGetAuthSession().data?.userId;
  return () => queryClient.invalidateQueries({ queryKey: queryKeys({ userId }).data.diets });
};

// Recetas de la plantilla (client_id null), sin las copias de los clientes
const fetchTemplateRows = async (dietId: number) => {
  const { data, error } = await supabase
    .from("nutri_diet_recipes")
    .select("meal_id, recipe_id")
    .eq("diet_id", dietId)
    .is("client_id", null);
  if (error) throw error;
  return data;
};

/** Crea una dieta: vacía o, con `fromDietId`, con las recetas de la plantilla de esa otra */
export const useInsertDiet = () => {
  const invalidate = useInvalidateDiets();
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async ({ name, fromDietId }: { name: string; fromDietId?: number }) => {
      const recipes = fromDietId ? await fetchTemplateRows(fromDietId) : [];
      // nutri_id lo pone la base de datos
      const { data: diet, error } = await supabase.from("nutri_diets").insert({ name }).select().single();
      if (error) throw error;
      if (!recipes.length) return diet;

      const { error: recipesError } = await supabase
        .from("nutri_diet_recipes")
        .insert(recipes.map((recipe) => ({ ...recipe, diet_id: diet.id })));
      if (recipesError) {
        // Que no quede una copia sin sus recetas
        await supabase.from("nutri_diets").delete().eq("id", diet.id);
        throw recipesError;
      }
      return diet;
    },
    onSuccess: invalidate,
    onError: addMutationError,
  });
};

export const useMutateDiet = () => {
  const invalidate = useInvalidateDiets();
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async ({ dietId, name }: { dietId: number; name: string }) => {
      const { error } = await supabase.from("nutri_diets").update({ name }).eq("id", dietId);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: addMutationError,
  });
};

export const useDeleteDiet = () => {
  const invalidate = useInvalidateDiets();
  const userId = useGetAuthSession().data?.userId;
  const { addMutationError } = useNotification();

  return useMutation({
    // Borra sus filas (plantilla y copias) y deja sin dieta a los clientes que la tenian
    mutationFn: async (dietId: number) => {
      const { error } = await supabase.from("nutri_diets").delete().eq("id", dietId);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: queryKeys().data.dietRecipesBase });
      // Sus clientes (cualquiera) se quedan sin dieta
      queryClient.invalidateQueries({ queryKey: queryKeys().user.singleBase });
      queryClient.invalidateQueries({ queryKey: queryKeys({ userId }).user.fromNutritionist });
      invalidateDietDependentSelectors();
    },
    onError: addMutationError,
  });
};

// =====================================================================================================
// Recetas por comida de una dieta: nutri_diet_recipes (clientId null = plantilla)
// =====================================================================================================

export type DietRecipe = {
  dietId: number;
  clientId: string | null;
  mealId: number;
  recipeId: number;
  // null = peticion del cliente pendiente de aprobar
  revisedAt: string | null;
  name: string;
  imageUrl: string | null;
};

/** Peticion del cliente desde la app, pendiente de aprobar (revised_at null): no la usa el recomendador */
export const isPendingRequest = (row: { revisedAt: string | null }) => row.revisedAt === null;

// Receta que se arrastra a una comida: lo que hace falta para pintarla antes de que vuelva la query
export type DietRecipeDraft = { id: number; name: string; imageUrl: string | null };

type DietRecipeTarget = { dietId: number; clientId: string | null };
type DietRecipeKey = DietRecipeTarget & { mealId: number; recipeId: number };

export const useFetchDietRecipes = ({ dietId, clientId }: { dietId?: number | null; clientId: string | null }) => {
  const language = useLanguageCode();

  return useQuery({
    queryKey: queryKeys({ language }).data.dietRecipes(dietId ?? 0, clientId),
    queryFn: async (): Promise<DietRecipe[]> => {
      let query = supabase
        .from("nutri_diet_recipes")
        // El nombre sale del catalogo o de las recetas propias (la receta esta en una de las dos)
        .select(
          `diet_id, client_id, meal_id, recipe_id, revised_at,
          catalog: catalog_recipes(name: name->>${language}),
          custom: user_recipes(name: name->>${language})`,
        )
        .eq("diet_id", dietId!);
      query = clientId ? query.eq("client_id", clientId) : query.is("client_id", null);

      const { data, error } = await query;
      if (error) throw error;

      // Solo las del catalogo tienen foto
      const catalogIds = data.filter((row) => row.catalog).map((row) => row.recipe_id);
      const urls = await signRecipeImages(catalogIds);
      const imageById = new Map(catalogIds.map((id, index) => [id, urls[index]]));
      return data
        .map((row) => ({
          dietId: row.diet_id,
          clientId: row.client_id,
          mealId: row.meal_id,
          recipeId: row.recipe_id,
          revisedAt: row.revised_at,
          name: row.catalog?.name ?? row.custom?.name ?? `#${row.recipe_id}`,
          imageUrl: imageById.get(row.recipe_id) ?? null,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    enabled: !!dietId,
  });
};

const sameRow = (row: { mealId: number; recipeId: number }, key: DietRecipeKey) =>
  row.mealId === key.mealId && row.recipeId === key.recipeId;

// Una fila de nutri_diet_recipes: la plantilla se busca con client_id IS NULL
const rowMatch = (key: DietRecipeKey) => ({ diet_id: key.dietId, meal_id: key.mealId, recipe_id: key.recipeId });

type RowsContext = { key: unknown[]; previous?: DietRecipe[] };

/** Cambia en cache las filas de una dieta antes de escribir; devuelve lo de antes para deshacerlo si falla */
const updateRowsOptimistically = async (
  target: DietRecipeTarget,
  language: string,
  update: (rows: DietRecipe[]) => DietRecipe[],
): Promise<RowsContext> => {
  const key = queryKeys({ language }).data.dietRecipes(target.dietId, target.clientId);
  await queryClient.cancelQueries({ queryKey: key });
  const previous = queryClient.getQueryData<DietRecipe[]>(key);
  queryClient.setQueryData<DietRecipe[]>(key, (rows) => update(rows ?? []));
  return { key, previous };
};

const rollbackRows = (context?: RowsContext) => {
  if (context) queryClient.setQueryData(context.key, context.previous);
};

// Las filas (con nombres y solo ids) y, si son de un cliente, los selectores de su planing
const settleRows = ({ dietId, clientId }: DietRecipeTarget) => {
  queryClient.invalidateQueries({ queryKey: queryKeys().data.dietRecipesFor(dietId, clientId) });
  if (clientId) invalidateDietDependentSelectors(clientId);
};

export const useInsertDietRecipe = () => {
  const language = useLanguageCode();
  const { add, addMutationError } = useNotification();

  return useMutation({
    // revised_at = now() por defecto: lo que pone el nutricionista ya esta aprobado
    mutationFn: async ({ dietId, clientId, mealId, recipe }: DietRecipeTarget & { mealId: number; recipe: DietRecipeDraft }) => {
      const { error } = await supabase
        .from("nutri_diet_recipes")
        .insert({ diet_id: dietId, client_id: clientId, meal_id: mealId, recipe_id: recipe.id });
      if (error) throw error;
    },
    onMutate: ({ recipe, ...vars }) =>
      updateRowsOptimistically(vars, language, (rows) =>
        rows.some((row) => sameRow(row, { ...vars, recipeId: recipe.id }))
          ? rows
          : [...rows, {
              ...vars,
              recipeId: recipe.id,
              revisedAt: new Date().toISOString(),
              name: recipe.name,
              imageUrl: recipe.imageUrl,
            }],
      ),
    onError: (error, _vars, context) => {
      rollbackRows(context);
      if (isUniqueViolation(error)) {
        add({ type: "error", message: "data:diets.errors.duplicate" });
      } else {
        addMutationError(error);
      }
    },
    onSettled: (_data, _error, vars) => settleRows(vars),
  });
};

/** Quita una receta (o rechaza la peticion de un cliente: es lo mismo, se borra) */
export const useDeleteDietRecipe = () => {
  const language = useLanguageCode();
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async (key: DietRecipeKey) => {
      const query = supabase.from("nutri_diet_recipes").delete().match(rowMatch(key));
      const { error } = await (key.clientId ? query.eq("client_id", key.clientId) : query.is("client_id", null));
      if (error) throw error;
    },
    onMutate: (key) => updateRowsOptimistically(key, language, (rows) => rows.filter((row) => !sameRow(row, key))),
    onError: (error, _vars, context) => {
      rollbackRows(context);
      addMutationError(error);
    },
    onSettled: (_data, _error, vars) => settleRows(vars),
  });
};

/** Aprueba la peticion de un cliente (revised_at = ahora). Es lo unico que se puede cambiar de una fila */
export const useApproveDietRecipe = () => {
  const language = useLanguageCode();
  const { addMutationError } = useNotification();

  return useMutation({
    // La misma fecha en cache y en la base de datos
    mutationFn: async ({ revisedAt, ...key }: DietRecipeKey & { revisedAt: string }) => {
      const query = supabase.from("nutri_diet_recipes").update({ revised_at: revisedAt }).match(rowMatch(key));
      const { error } = await (key.clientId ? query.eq("client_id", key.clientId) : query.is("client_id", null));
      if (error) throw error;
    },
    onMutate: ({ revisedAt, ...key }) =>
      updateRowsOptimistically(key, language, (rows) =>
        rows.map((row) => (sameRow(row, key) ? { ...row, revisedAt } : row)),
      ),
    onError: (error, _vars, context) => {
      rollbackRows(context);
      addMutationError(error);
    },
    onSettled: (_data, _error, vars) => settleRows(vars),
  });
};

// =====================================================================================================
// Busqueda de recetas para añadir (RPC scored_search_recipes_for_type sin tipo)
// =====================================================================================================

const SEARCH_PAGE_SIZE = 20;
type SearchCursor = { score: number; id: number } | null;
type SearchRecipe = DietRecipeDraft & { score: number };

/**
 * Recetas que se pueden añadir a una dieta, de cualquier tipo, ordenadas por score para `clientId`. La RPC
 * siempre necesita un cliente: para la plantilla se usa uno cualquiera del nutricionista y `showOwn` false,
 * para no ofrecer las recetas propias de ese cliente en una plantilla compartida
 */
export const useSearchDietRecipes = ({
  clientId,
  search,
  showOwn,
}: {
  clientId?: string | null;
  search: string;
  showOwn: boolean;
}) => {
  const language = useLanguageCode();

  return useInfiniteQuery({
    queryKey: queryKeys({ userId: clientId, language, searchStr: search }).data.dietRecipeSearch(showOwn),
    queryFn: async ({ pageParam }): Promise<SearchRecipe[]> => {
      const { data, error } = await supabase.rpc("scored_search_recipes_for_type", {
        p_client_id: clientId!,
        p_lang: language,
        p_search: search || undefined,
        p_page_size: SEARCH_PAGE_SIZE,
        p_after_score: pageParam?.score,
        p_after_id: pageParam?.id,
        p_show_own: showOwn,
      });
      if (error) throw error;
      const urls = await signRecipeImages(data.map((recipe) => recipe.id));
      return data.map(({ id, name, score }, index) => ({ id, name, score, imageUrl: urls[index] }));
    },
    initialPageParam: null as SearchCursor,
    // Cursor = (score, id) de la ultima receta. Pagina incompleta = no hay mas
    getNextPageParam: (lastPage): SearchCursor | undefined => {
      const last = lastPage.at(-1);
      if (!last || lastPage.length < SEARCH_PAGE_SIZE) return undefined;
      return { score: last.score, id: last.id };
    },
    enabled: !!clientId,
  });
};
