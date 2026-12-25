import { useLanguageCode } from "@src/hooks/helpers/language";
import { useAppSelector } from "@src/store/store";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../keys";
import { supabase } from "@src/services/supabase/client";

export type Tag = { id: number; name: string };

type TagRow = { tag_id: number; tag: { name: string | null } | null };

const toTag = ({ tag_id, tag }: TagRow): Tag => ({ id: tag_id, name: tag?.name ?? String(tag_id) });

/** Preferencias alimenticias del cliente seleccionado, con el nombre visto desde el cliente (user_name) */
export const useFetchFoodPreferences = () => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const language = useLanguageCode();

  return useQuery({
    queryKey: queryKeys({ userId, language }).user.foodPreferences,
    queryFn: async (): Promise<{ ingredients: Tag[]; recipes: Tag[] }> => {
      const [ingredients, recipes] = await Promise.all([
        supabase
          .from("user_ingredient_tags")
          .select(`tag_id, tag: catalog_ingredient_tags(name: user_name->>${language})`)
          .eq("client_id", userId!)
          .order("tag_id"),
        supabase
          .from("user_recipe_tags")
          .select(`tag_id, tag: catalog_recipe_tags(name: user_name->>${language})`)
          .eq("client_id", userId!)
          .order("tag_id"),
      ]);
      if (ingredients.error) throw ingredients.error;
      if (recipes.error) throw recipes.error;
      return { ingredients: ingredients.data.map(toTag), recipes: recipes.data.map(toTag) };
    },
    enabled: !!userId,
  });
};
