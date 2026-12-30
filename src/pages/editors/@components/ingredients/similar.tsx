import { useTranslation } from "react-i18next";
import { useLanguageCode } from "@src/hooks/helpers/language";
import type { EditorNamedItem } from "@src/services/tanstack/data/editorCatalogs";
import type { EditorIngredient } from "@src/services/tanstack/data/editorIngredients";
import { localizedText } from "@src/services/tanstack/data/editorRecipeTypes";
import { contentStatusStyle } from "../catalog/status";

/** Ingredientes que ya existen y se parecen al que se escribe, con lo que hace falta para saber si es el mismo */
export const SimilarIngredients = ({
  ingredients,
  weighingStates,
}: {
  ingredients: EditorIngredient[];
  weighingStates: EditorNamedItem[];
}) => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  if (!ingredients.length) return null;

  return (
    <div className="rounded-lg bg-white-green/60 px-3 py-2 text-sm text-text-title">
      <p className="text-xs font-semibold text-text-muted">{t("data:databaseEditors.ingredients.editor.similarTitle")}</p>
      <ul className="divide-y divide-nutrition-green/10">
        {ingredients.map((ingredient) => (
          <li key={ingredient.id} className="flex flex-wrap items-baseline gap-x-3 py-1.5">
            <span className="font-medium">{localizedText(ingredient.name, language)}</span>
            <span className="text-xs text-text-muted">
              {weighingStates.find((state) => state.id === ingredient.weighingStateId)?.name}
            </span>
            {ingredient.status !== "published" && (
              <span className={contentStatusStyle[ingredient.status]}>
                {t(`data:databaseEditors.ingredients.status.${ingredient.status}`)}
              </span>
            )}
            <span className="ml-auto flex flex-wrap gap-x-3 text-xs tabular-nums text-text-muted">
              <span className="font-semibold text-text-title">
                {ingredient.kcal.toLocaleString(language)} {t("data:macronutrients.kcal")}
              </span>
              {(["carbs", "protein", "fat"] as const).map((key) => (
                <span key={key}>
                  {t(`data:databaseEditors.ingredients.${key}`)} {ingredient[key].toLocaleString(language)} g
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
