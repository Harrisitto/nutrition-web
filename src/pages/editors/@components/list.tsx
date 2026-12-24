import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader, Plus } from "lucide-react";
import { primaryButtonStyle } from "@src/components/styles";
import { normalizeSearch } from "@src/components/shared/recipes/helpers";
import {
  useEditorRecipes,
  useEditorRecipeTypes,
  useRecipeIdsOfType,
  type EditorRecipeStatus,
} from "@src/services/tanstack/data/editorRecipes";
import { fieldStyle, statusBadgeStyle } from "./styles";

const STATUSES: EditorRecipeStatus[] = ["published", "draft", "request"];

// Recetas del catálogo que gestionan los editores: publicadas, borradores y peticiones, con buscador por nombre
// y filtros por estado y por tipo en que encaja
export const RecipesList = ({
  onSelectRecipe,
  onNewRecipe,
}: {
  onSelectRecipe: (id: number) => void;
  onNewRecipe: () => void;
}) => {
  const { t } = useTranslation();
  const [searchStr, setSearchStr] = useState("");
  const [status, setStatus] = useState<EditorRecipeStatus | "">("");
  const [typeId, setTypeId] = useState<number | null>(null);
  const { data: recipes, isLoading } = useEditorRecipes();
  const { data: types } = useEditorRecipeTypes();
  const { data: idsOfType, isFetching: loadingType } = useRecipeIdsOfType(typeId);

  const filtered = useMemo(() => {
    const search = normalizeSearch(searchStr.trim());
    return (recipes ?? []).filter(
      (recipe) =>
        (!search || normalizeSearch(recipe.name).includes(search)) &&
        (!status || recipe.status === status) &&
        (typeId === null || idsOfType?.has(recipe.id)),
    );
  }, [recipes, searchStr, status, typeId, idsOfType]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={searchStr}
          onChange={(e) => setSearchStr(e.target.value)}
          placeholder={t("data:databaseEditors.recipes.search")}
          className={`${fieldStyle} flex-1`}
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as EditorRecipeStatus | "")}
          aria-label={t("data:databaseEditors.recipes.allStatuses")}
          className={fieldStyle}
        >
          <option value="">{t("data:databaseEditors.recipes.allStatuses")}</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {t(`data:databaseEditors.recipes.statusFilter.${value}`)}
            </option>
          ))}
        </select>
        <select
          value={typeId ?? ""}
          onChange={(e) => setTypeId(e.target.value ? Number(e.target.value) : null)}
          aria-label={t("data:databaseEditors.recipes.allTypes")}
          className={fieldStyle}
        >
          <option value="">{t("data:databaseEditors.recipes.allTypes")}</option>
          {types?.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
              {(type.status === "draft" || type.status === "retired") && ` ${t(`data:databaseEditors.types.suffix.${type.status}`)}`}
            </option>
          ))}
        </select>
        <button type="button" onClick={onNewRecipe} className={`${primaryButtonStyle} inline-flex items-center gap-1`}>
          <Plus size={16} />
          {t("data:databaseEditors.recipes.newRecipe")}
        </button>
      </div>

      {isLoading || (typeId !== null && loadingType && !idsOfType) ? (
        <div className="flex items-center justify-center p-8 text-nutrition-green">
          <Loader className="animate-spin" />
        </div>
      ) : !filtered.length ? (
        <p className="p-8 text-center text-sm text-text-muted">{t("data:databaseEditors.recipes.empty")}</p>
      ) : (
        <div className="w-full overflow-x-auto rounded-xl border border-nutrition-green/20 bg-white shadow-sm">
          <p className="px-3 pt-2 text-xs text-text-muted">
            {t("data:databaseEditors.recipes.count", { count: filtered.length })}
          </p>
          <table className="w-full text-sm">
            <thead className="bg-white-green/60 text-left text-xs font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-3 py-2">{t("data:databaseEditors.recipes.id")}</th>
                <th className="px-3 py-2">{t("data:databaseEditors.recipes.name")}</th>
                <th className="px-3 py-2 text-right">{t("data:databaseEditors.recipes.statusColumn")}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((recipe) => (
                <tr
                  key={recipe.id}
                  onClick={() => onSelectRecipe(recipe.id)}
                  className="cursor-pointer border-t border-nutrition-green/10 transition-colors hover:bg-white-green/50"
                >
                  <td className="px-3 py-2 tabular-nums text-text-muted">{recipe.id}</td>
                  <td className="px-3 py-2 font-medium text-text-title">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectRecipe(recipe.id);
                      }}
                      className="text-left hover:underline"
                    >
                      {recipe.name}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <span className={statusBadgeStyle[recipe.status]}>
                      {t(`data:databaseEditors.recipes.status.${recipe.status}`)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
