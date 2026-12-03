import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { Search, Trash2 } from "lucide-react";
import { cardStyle } from "@src/components/styles";
import { SectionLoading } from "@src/components/global/Animations";
import { type DietRecipeDraft, useSearchDietRecipes } from "@src/services/tanstack/data/diets";
import { RecipeThumb } from "../recipeThumb";
import { inputStyle, recipeChipStyle, sectionTitleStyle } from "../styles";
import type { DragData, DropData } from "./types";

type Props = {
  clientId: string | null;
  showOwn: boolean;
  // Se esta arrastrando una receta de una comida: soltarla aqui la quita
  acceptsRemoval: boolean;
};

// Columna derecha: buscar recetas y arrastrarlas a una comida. Tambien es la zona para quitarlas
export const RecipeSearch = ({ clientId, showOwn, acceptsRemoval }: Props) => {
  const { t } = useTranslation();
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");

  // Sin debounce cada tecla seria una llamada a la RPC
  useEffect(() => {
    const id = setTimeout(() => setSearch(input.trim()), 300);
    return () => clearTimeout(id);
  }, [input]);

  const query = useSearchDietRecipes({ clientId, search, showOwn });
  const recipes = query.data?.pages.flat() ?? [];

  const { setNodeRef, isOver } = useDroppable({
    id: "diet-recipe-search",
    data: { kind: "search" } satisfies DropData,
  });

  return (
    <aside
      ref={setNodeRef}
      className={`${cardStyle} relative flex max-h-[80vh] flex-col gap-3 p-3 sticky top-4 ${
        acceptsRemoval ? (isOver ? "ring-2 ring-red-400" : "ring-1 ring-red-300") : ""
      }`}
    >
      <h2 className={sectionTitleStyle}>{t("data:diets.editor.searchTitle")}</h2>
      <label className="relative block">
        <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("data:diets.editor.searchPlaceholder")}
          className={`${inputStyle} pl-8`}
        />
      </label>
      <p className="text-xs text-text-muted">{t("data:diets.editor.dragHint")}</p>

      {acceptsRemoval && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-2xl bg-red-50/90 text-sm font-medium text-red-500">
          <Trash2 size={22} />
          {t("data:diets.editor.dropToRemove")}
        </div>
      )}

      {!clientId ? (
        <p className="text-sm text-text-muted">{t("data:diets.editor.noClient")}</p>
      ) : query.isLoading ? (
        <SectionLoading />
      ) : recipes.length === 0 ? (
        <p className="text-sm text-text-muted">{t("data:diets.editor.noResults")}</p>
      ) : (
        <ul className="flex flex-col gap-1.5 overflow-y-auto pr-1">
          {recipes.map((recipe) => (
            <SearchRecipe key={recipe.id} recipe={recipe} />
          ))}
          {query.hasNextPage && (
            <li>
              <button
                type="button"
                onClick={() => query.fetchNextPage()}
                disabled={query.isFetchingNextPage}
                className="w-full rounded-lg py-2 text-sm font-medium text-nutrition-green transition hover:bg-white-green/60 disabled:opacity-50"
              >
                {t("data:diets.editor.loadMore")}
              </button>
            </li>
          )}
        </ul>
      )}
    </aside>
  );
};

const SearchRecipe = ({ recipe }: { recipe: DietRecipeDraft }) => {
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: `search-recipe-${recipe.id}`,
    data: { from: "search", recipe } satisfies DragData,
  });

  return (
    <li
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={`${recipeChipStyle} cursor-grab touch-none hover:border-nutrition-green/50 ${isDragging ? "opacity-40" : ""}`}
    >
      <RecipeThumb url={recipe.imageUrl} />
      <span className="min-w-0 flex-1 truncate" title={recipe.name}>
        {recipe.name}
      </span>
    </li>
  );
};
