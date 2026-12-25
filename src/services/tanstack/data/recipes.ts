import { useLanguageCode } from "@src/hooks/helpers/language"
import { useInfiniteQuery, useMutation, useQueries, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { queryKeys } from "../keys";
import { useEffect, useState } from "react";
import { supabase } from "@src/services/supabase/client";
import type { SupportedLanguage } from "@src/services/i18n/config";
import type { TargetMacros } from "@src/services/supabase/database";
import { Macros } from "@src/helpers/macros";
import { queryClient } from "../queryClient";
import { useGetAuthSession } from "../auth/get";
import { useAppSelector } from "../../../store/store";
import { mealIngredientMacros } from "./ingredients";

/*
 * Recetas del catálogo (vista catalog_recipes: publicadas y revisadas, las globales de los editores y las
 * recetas por defecto) y la valoración del nutricionista (nutri_recipe_ratings, 0-100).
 * Las recetas ya no tienen tipo: a qué tipos llega una la decide la base de datos por sus macros, moviendo
 * cada ingrediente entre su mínimo y su máximo. Las macros que se muestran aquí son las de la receta con
 * sus cantidades tal cual (catalog_recipe_ingredients).
 */

type RecipeInfo = NonNullable<ReturnType<typeof useFetchRecipeInfo>["data"]>;

const TOP_RECIPES_PAGE_SIZE = 20;

// Lo justo de cada alimento para calcular las macros de la receta
const selectIngredientMacros = `
    amount,
    unit_id,
    ingredient: catalog_ingredients(kcal, prot: protein, hc: carbs, fat, units: catalog_ingredient_units(unit_id, grams))
` as const;

export const selectRecipes = (lang: SupportedLanguage) => {
    return `
    id,
    url,
    name: name->>${lang},
    ingredients: catalog_recipe_ingredients(${selectIngredientMacros}),
    nutri_recipe: nutri_recipe_ratings(rating)
    ` as const;
}

export const selectRecipeInfo = (lang: SupportedLanguage) => {
    return `
    id,
    url,
    name: name->>${lang},
    description: description->>${lang},
    ingredients: catalog_recipe_ingredients(
        amount,
        unit_id,
        ingredient_id,
        comment: comment->>${lang},
        ingredient: catalog_ingredients(name: name->>${lang}, kcal, prot: protein, hc: carbs, fat, units: catalog_ingredient_units(unit_id, grams))
    ),
    nutri_recipe: nutri_recipe_ratings(rating)
` as const;
}

/** Macros de una receta con las cantidades de sus alimentos */
const recipeMacros = (
    ingredients: {
        amount: number;
        unit_id: number;
        ingredient: Parameters<typeof mealIngredientMacros>[0] | null;
    }[],
) =>
    Macros.sum(
        ingredients.flatMap(({ amount, unit_id, ingredient }) =>
            ingredient ? [mealIngredientMacros(ingredient, amount, unit_id)] : [],
        ),
    );

export const useFetchRecipes = ({
    searchStr = '',
}: {
    searchStr: string;
}) => {
    const langCode = useLanguageCode();
    const [search, setSearch] = useState(searchStr);

    useEffect(() => {
        const timeout = setTimeout(() => setSearch(searchStr), 500);
        return () => clearTimeout(timeout);
    }, [searchStr]);

    return useQuery({
        queryKey: queryKeys({
            language: langCode,
            searchStr: search,
        }).data.recipes([]),
        queryFn: async () => {
            const { data, error } = await supabase
                .from("catalog_recipes")
                .select(selectRecipes(langCode))
                .ilike("name->>" + langCode, `%${search}%`);

            if (error) {
                throw error;
            }

            // Las recetas por defecto (id negativo) no tienen ingredientes ni foto
            const recipes = data.filter((recipe) => recipe.id > 0);

            const signedUrls = await supabase.storage.from('recipe_images').createSignedUrls(
                recipes.map(recipe => `receta_${recipe.id}.jpg`),
                60 * 60 // 1 hour
            );

            return recipes.map(({ ingredients, ...recipe }, index) => ({
                ...recipe,
                macros: recipeMacros(ingredients),
                url: signedUrls.data ? signedUrls.data[index]?.signedUrl : recipe.url,
            }));
        },
        placeholderData: [],
    });
}

/** URL firmada (1 h) de la foto de cada receta (receta_<id>.jpg), en el mismo orden; null si no tiene */
export const signRecipeImages = async (recipeIds: number[]): Promise<(string | null)[]> => {
    if (!recipeIds.length) return [];
    const { data } = await supabase.storage
        .from('recipe_images')
        .createSignedUrls(recipeIds.map((id) => `receta_${id}.jpg`), 60 * 60);
    return recipeIds.map((_, index) => data?.[index]?.signedUrl ?? null);
};

type TopRecipesCursor = { inDiet: boolean; score: number; id: number } | null;

/**
 * Recetas que el cliente puede planificar en un tipo, ordenadas por score (RPC
 * scored_search_recipes_for_type) y paginadas por cursor: del catálogo, del cliente y de su
 * nutricionista que llegan a las macros del tipo, o a `macros` (el objetivo de la comida) si vienen.
 * En el tipo de receta propia, cualquiera de ellas.
 * Con `mealId`, primero las de la dieta del cliente para esa comida (in_diet)
 */
export const useFetchTopRecipesForUser = ({
    typeId,
    mealId,
    macros = null,
    search = '',
    enabled = true,
}: {
    /** null: solo por `macros` */
    typeId?: number | null;
    mealId?: number;
    macros?: TargetMacros | null;
    search?: string;
    enabled?: boolean;
}) => {
    const langCode = useLanguageCode();
    const userId = useAppSelector(state => state.config.selectedUserId);

    return useInfiniteQuery({
        queryKey: queryKeys({
            language: langCode,
            userId,
            searchStr: search,
        }).data.topRecipesForUser(typeId, mealId, macros),
        queryFn: async ({ pageParam }) => {
            const { data, error } = await supabase.rpc("scored_search_recipes_for_type", {
                p_client_id: userId!,
                p_type_id: typeId ?? undefined,
                p_macros: macros ?? undefined,
                p_lang: langCode,
                p_search: search || undefined,
                p_page_size: TOP_RECIPES_PAGE_SIZE,
                p_after_score: pageParam?.score,
                p_after_id: pageParam?.id,
                p_meal_id: mealId,
                p_after_in_diet: pageParam?.inDiet,
            });

            if (error) {
                throw error;
            }

            const urls = await signRecipeImages(data.map((recipe) => recipe.id));
            return data.map((recipe, index) => ({ ...recipe, url: urls[index] }));
        },
        initialPageParam: null as TopRecipesCursor,
        // Cursor = (in_diet, score, id) de la ultima receta. Pagina incompleta = no hay mas
        getNextPageParam: (lastPage): TopRecipesCursor | undefined => {
            const last = lastPage.at(-1);
            if (!last || lastPage.length < TOP_RECIPES_PAGE_SIZE) return undefined;
            return { inDiet: last.in_diet, score: last.score, id: last.id };
        },
        enabled: enabled && !!userId && typeId !== undefined,
    });
};

/** Alimento de una receta con la cantidad que llevaría al planificarla (amount en unit_id) */
export type RecipeIngredientLine = {
    ingredientId: number;
    name: string;
    amount: number;
    unitId: number;
};

type RecipeIngredientsPage = [recipeId: number, lines: RecipeIngredientLine[]][];

const selectRecipeLine = (lang: SupportedLanguage) =>
    `recipe_id, ingredient_id, amount, unit_id, ingredient: catalog_ingredients(name: name->>${lang})` as const;

const toLine = (row: {
    ingredient_id: number;
    amount: number | null;
    unit_id: number;
    ingredient: { name: string | null } | null;
}): RecipeIngredientLine => ({
    ingredientId: row.ingredient_id,
    name: row.ingredient?.name ?? "",
    amount: row.amount ?? 0,
    unitId: row.unit_id,
});

// Fuera del hook para que useQueries no recalcule el Map en cada render
const combineRecipeIngredients = (results: UseQueryResult<RecipeIngredientsPage>[]) =>
    new Map(results.flatMap((result) => result.data ?? []));

/**
 * Alimentos de varias recetas con las cantidades que se copiarían al planificarlas (selector de recetas
 * de la tabla). Con `macros` (objetivo de la comida), las de la RPC preview_recipes_for_macros para el
 * cliente seleccionado; si no, las del tipo `typeId` (vista user_recipe_type_ingredients). Las recetas sin
 * filas (no encajan, o el tipo no se escala, p.ej. Receta propia) salen con sus cantidades de partida:
 * catalog_recipe_ingredients (`source` "catalog") o user_recipe_ingredients ("custom").
 * Una query por página de recetas, para no repetir las ya cargadas al paginar. Devuelve un Map por id
 */
export const useFetchRecipesIngredientsForType = ({
    typeId,
    macros = null,
    recipeIdPages,
    source,
    enabled = true,
}: {
    /** null: solo por `macros` */
    typeId: number | null;
    macros?: TargetMacros | null;
    recipeIdPages: number[][];
    source: "catalog" | "custom";
    enabled?: boolean;
}) => {
    const lang = useLanguageCode();
    const userId = useAppSelector(state => state.config.selectedUserId);

    /** Líneas escaladas de las recetas que encajan, con su recipe_id */
    const fetchScaled = async (recipeIds: number[]) => {
        if (macros) {
            const { data, error } = await supabase
                .rpc("preview_recipes_for_macros", {
                    p_client_id: userId!,
                    p_recipe_ids: recipeIds,
                    p_macros: macros,
                    p_lang: lang,
                })
                .order("ingredient_id");

            if (error) {
                throw error;
            }
            return data.map((row) => ({ ...row, ingredient: { name: row.name } }));
        }

        if (typeId === null) return [];

        const { data, error } = await supabase
            .from("user_recipe_type_ingredients")
            .select(selectRecipeLine(lang))
            .eq("type_id", typeId)
            .in("recipe_id", recipeIds)
            .order("ingredient_id");

        if (error) {
            throw error;
        }
        return data;
    };

    return useQueries({
        queries: recipeIdPages.map((recipeIds) => ({
            queryKey: source === "catalog"
                ? queryKeys({ language: lang, userId }).data.recipeIngredientsForType(typeId, recipeIds, macros)
                : queryKeys({ language: lang, userId }).user.customRecipeIngredientsForType(typeId, recipeIds, macros),
            queryFn: async (): Promise<RecipeIngredientsPage> => {
                const scaled = await fetchScaled(recipeIds);

                const byRecipe = new Map<number, RecipeIngredientLine[]>();
                scaled.forEach((row) => {
                    byRecipe.set(row.recipe_id, [...(byRecipe.get(row.recipe_id) ?? []), toLine(row)]);
                });

                // Las que no encajan no tienen filas: se muestran con sus cantidades de partida
                const missing = recipeIds.filter((id) => !byRecipe.has(id));
                if (missing.length) {
                    const { data: base, error: baseError } = source === "catalog"
                        ? await supabase
                            .from("catalog_recipe_ingredients")
                            .select(selectRecipeLine(lang))
                            .in("recipe_id", missing)
                            .order("ingredient_id")
                        : await supabase
                            .from("user_recipe_ingredients")
                            .select(selectRecipeLine(lang))
                            .in("recipe_id", missing)
                            .order("ingredient_id");

                    if (baseError) {
                        throw baseError;
                    }
                    base.forEach((row) => {
                        byRecipe.set(row.recipe_id, [...(byRecipe.get(row.recipe_id) ?? []), toLine(row)]);
                    });
                }

                return recipeIds.map((id) => [id, byRecipe.get(id) ?? []]);
            },
            enabled: enabled && recipeIds.length > 0 && (!macros || !!userId),
            staleTime: 5 * 60 * 1000,
        })),
        combine: combineRecipeIngredients,
    });
};

export const useFetchRecipeInfo = ({
    recipeId,
}: {
    recipeId: number;
}) => {
    const langCode = useLanguageCode();

    return useQuery({
        queryKey: queryKeys({
            language: langCode,
        }).data.singleRecipe(recipeId),
        queryFn: async () => {
            const { data, error } = await supabase
                .from("catalog_recipes")
                .select(selectRecipeInfo(langCode))
                .eq("id", recipeId)
                .single();

            if (error) {
                throw error;
            }

            const signedUrl = await supabase.storage.from('recipe_images').createSignedUrl(`receta_${recipeId}.jpg`, 60 * 60);

            if (signedUrl.error) {
                console.error("Error fetching signed URL:", signedUrl.error);
            }

            return {
                ...data,
                macros: recipeMacros(data.ingredients),
                url: signedUrl.data ? signedUrl.data?.signedUrl : null,
            };
        },
        enabled: !!recipeId,
    });
}

/**
 * Foto y preparación de la receta de una comida planificada (vista rápida de la tabla). Puede ser del
 * catálogo o propia del cliente o de su nutricionista; null si no se puede ver (p. ej. de un nutricionista
 * anterior). Las cantidades no salen de aquí: son las de la comida (user_planning_meal_ingredients)
 */
export const useFetchMealRecipe = ({ recipeId }: { recipeId: number | null }) => {
    const langCode = useLanguageCode();

    return useQuery({
        queryKey: queryKeys({ language: langCode }).data.mealRecipe(recipeId ?? 0),
        queryFn: async () => {
            const select = `id, name: name->>${langCode}, description: description->>${langCode}` as const;
            const [catalog, own, [url]] = await Promise.all([
                supabase.from("catalog_recipes").select(select).eq("id", recipeId!).maybeSingle(),
                supabase.from("user_recipes").select(select).eq("id", recipeId!).maybeSingle(),
                signRecipeImages([recipeId!]),
            ]);
            const error = catalog.error ?? own.error;
            if (error) {
                throw error;
            }
            const recipe = catalog.data ?? own.data;
            return recipe ? { ...recipe, url } : null;
        },
        enabled: recipeId !== null,
        staleTime: 5 * 60 * 1000,
    });
};

/**
 * Valoración del nutricionista (0-100). nutri_recipe_ratings no admite upsert (INSTEAD OF): se cambia la
 * suya y, si aún no tenía, se crea
 */
export const useMutateNutriRecipe = ({
    recipeId,
}: {
    recipeId: number;
}) => {
    const langCode = useLanguageCode();
    const { data: sessionData } = useGetAuthSession();
    const nutriId = sessionData?.userId ?? '';

    return useMutation({
        mutationKey: queryKeys({
            language: langCode,
        }).data.singleRecipe(recipeId),
        mutationFn: async (rating: number) => {
            const { data: updated, error: updateError } = await supabase
                .from("nutri_recipe_ratings")
                .update({ rating })
                .eq("recipe_id", recipeId)
                .eq("nutri_id", nutriId)
                .select("*");
            if (updateError) {
                throw updateError;
            }
            if (updated.length) {
                return updated[0];
            }

            const { data, error } = await supabase
                .from("nutri_recipe_ratings")
                .insert({ recipe_id: recipeId, rating })
                .select("*")
                .single();
            if (error) {
                throw error;
            }
            return data;
        },
        onMutate: (newRating) => {
            // Optimistically update the cache
            queryClient.setQueryData(
                queryKeys({
                    language: langCode,
                }).data.singleRecipe(recipeId),
                (oldData: RecipeInfo) => {
                    if (!oldData) return oldData;
                    return {
                        ...oldData,
                        nutri_recipe: [{ rating: newRating }],
                    };
                }
            );

            // Todas las busquedas cacheadas que puedan contener la receta
            queryClient.setQueriesData(
                {
                    queryKey: queryKeys({
                        language: langCode,
                    }).data.recipesBase,
                },
                (oldData: RecipeInfo[] | undefined) => {
                    if (!oldData) return oldData;
                    return oldData.map(recipe =>
                        recipe.id === recipeId
                            ? { ...recipe, nutri_recipe: [{ rating: newRating }] }
                            : recipe,
                    );
                }
            );
        },
        onSettled: () => {
            // El rating cambia el orden del top: refetch en vez de parchear las paginas
            queryClient.invalidateQueries({
                queryKey: queryKeys().data.topRecipesBase,
            });
        },
    });
}
