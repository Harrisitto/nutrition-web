import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader, Plus } from "lucide-react";
import { primaryButtonStyle } from "@src/components/styles";
import { normalizeSearch } from "@src/components/shared/recipes/helpers";
import { useLanguageCode } from "@src/hooks/helpers/language";
import type { ContentStatus } from "@src/services/supabase/database";
import { useEditorIngredientOptions, useEditorIngredients } from "@src/services/tanstack/data/editorIngredients";
import { localizedText } from "@src/services/tanstack/data/editorRecipeTypes";
import { fieldStyle } from "../styles";
import { contentStatusStyle } from "../catalog/status";

// En revisión y rechazados solo salen en el filtro si hay alguno
const STATUSES: ContentStatus[] = ["published", "draft", "retired", "in_review", "rejected"];
const ALWAYS_SHOWN: ContentStatus[] = ["published", "draft", "retired"];

// Ingredientes del catálogo, con buscador por nombre y filtro por estado; un clic abre el editor
export const IngredientsList = ({ onSelect, onNew }: { onSelect: (id: number) => void; onNew: () => void }) => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  const [searchStr, setSearchStr] = useState("");
  const [status, setStatus] = useState<ContentStatus | "">("");
  const { data: ingredients, isLoading, isError } = useEditorIngredients();
  const { data: options } = useEditorIngredientOptions();
  const nameOf = (items: { id: number; name: string }[] | undefined, id: number | null) =>
    items?.find((item) => item.id === id)?.name ?? "—";

  const named = useMemo(
    () =>
      (ingredients ?? [])
        .map((ingredient) => ({ ...ingredient, label: localizedText(ingredient.name, language) || String(ingredient.id) }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [ingredients, language],
  );
  const filtered = useMemo(() => {
    const search = normalizeSearch(searchStr.trim());
    return named.filter(
      (ingredient) =>
        (!search || normalizeSearch(ingredient.label).includes(search)) && (!status || ingredient.status === status),
    );
  }, [named, searchStr, status]);
  const statuses = STATUSES.filter(
    (value) => ALWAYS_SHOWN.includes(value) || named.some((ingredient) => ingredient.status === value),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={searchStr}
          onChange={(e) => setSearchStr(e.target.value)}
          placeholder={t("data:databaseEditors.ingredients.search")}
          className={`${fieldStyle} flex-1`}
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as ContentStatus | "")}
          aria-label={t("data:databaseEditors.ingredients.allStatuses")}
          className={fieldStyle}
        >
          <option value="">{t("data:databaseEditors.ingredients.allStatuses")}</option>
          {statuses.map((value) => (
            <option key={value} value={value}>
              {t(`data:databaseEditors.ingredients.statusFilter.${value}`)}
            </option>
          ))}
        </select>
        <button type="button" onClick={onNew} className={`${primaryButtonStyle} inline-flex items-center gap-1`}>
          <Plus size={16} />
          {t("data:databaseEditors.ingredients.new")}
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-8 text-nutrition-green">
          <Loader className="animate-spin" />
        </div>
      ) : isError ? (
        <p className="p-8 text-center text-sm text-red-700" role="alert">
          {t("data:databaseEditors.ingredients.loadError")}
        </p>
      ) : !filtered.length ? (
        <p className="p-8 text-center text-sm text-text-muted">{t("data:databaseEditors.ingredients.empty")}</p>
      ) : (
        <div className="w-full overflow-x-auto rounded-xl border border-nutrition-green/20 bg-white shadow-sm">
          <p className="px-3 pt-2 text-xs text-text-muted">
            {t("data:databaseEditors.ingredients.count", { count: filtered.length })}
          </p>
          <table className="w-full text-sm">
            <thead className="bg-white-green/60 text-left text-xs font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-3 py-2">{t("data:databaseEditors.ingredients.id")}</th>
                <th className="px-3 py-2">{t("data:databaseEditors.ingredients.name")}</th>
                <th className="px-3 py-2">{t("data:databaseEditors.ingredients.weighingState")}</th>
                <th className="px-3 py-2 text-right">{t("data:databaseEditors.ingredients.carbs")}</th>
                <th className="px-3 py-2 text-right">{t("data:databaseEditors.ingredients.protein")}</th>
                <th className="px-3 py-2 text-right">{t("data:databaseEditors.ingredients.fat")}</th>
                <th className="px-3 py-2 text-right">{t("data:databaseEditors.ingredients.kcal")}</th>
                <th className="px-3 py-2">{t("data:databaseEditors.ingredients.source")}</th>
                <th className="px-3 py-2 text-right">{t("data:databaseEditors.ingredients.statusColumn")}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((ingredient) => (
                <tr
                  key={ingredient.id}
                  onClick={() => onSelect(ingredient.id)}
                  className="cursor-pointer border-t border-nutrition-green/10 transition-colors hover:bg-white-green/50"
                >
                  <td className="px-3 py-2 tabular-nums text-text-muted">{ingredient.id}</td>
                  <td className="px-3 py-2 font-medium text-text-title">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(ingredient.id);
                      }}
                      className="text-left hover:underline"
                    >
                      {ingredient.label}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-text-muted">{nameOf(options?.weighingStates, ingredient.weighingStateId)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{ingredient.carbs}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{ingredient.protein}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{ingredient.fat}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{ingredient.kcal}</td>
                  <td className="px-3 py-2 text-text-muted">{nameOf(options?.sources, ingredient.sourceId)}</td>
                  <td className="px-3 py-2 text-right">
                    <span className={contentStatusStyle[ingredient.status]}>
                      {t(`data:databaseEditors.ingredients.status.${ingredient.status}`)}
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
