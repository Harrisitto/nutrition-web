import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useFetchMealRecipe } from "@src/services/tanstack/data/recipes";
import type { MealPreviewLine } from "../../hooks/mealPreview";
import MealIngredientLines from "./ingredientLines";
import MealMacrosLine, { type MealMacrosLineProps } from "./macrosLine";

interface RecipeSheetProps {
  /** null: comida sin receta */
  recipeId: number | null;
  title: string;
  macros?: MealMacrosLineProps["macros"];
  recipeLines: MealPreviewLine[];
  extraLines: MealPreviewLine[];
  /** Debajo de los macros: si el cliente puede cambiarla, el comentario... */
  children?: ReactNode;
}

const sectionTitleStyle = "text-xs font-bold uppercase tracking-wide text-nutrition-green";

/** Receta de una comida, solo lectura: foto, macros, cantidades y preparación */
const RecipeSheet = ({
  recipeId,
  title,
  macros,
  recipeLines,
  extraLines,
  children,
}: RecipeSheetProps) => {
  const { t } = useTranslation();
  const { data: info, isLoading } = useFetchMealRecipe({ recipeId });

  return (
    <div className="space-y-4">
      <div className="flex gap-4">
        {info?.url && (
          <img
            src={info.url}
            alt={info.name ?? ""}
            className="size-28 shrink-0 rounded-lg object-cover"
          />
        )}
        <div className="min-w-0 space-y-2">
          <p className="text-sm font-semibold text-dark-green">{title}</p>
          {macros && <MealMacrosLine macros={macros} />}
          {children}
        </div>
      </div>

      {recipeLines.length > 0 && (
        <section className="space-y-1">
          <h4 className={sectionTitleStyle}>{t("data:dashboardTable.quickView.amounts")}</h4>
          <MealIngredientLines lines={recipeLines} />
        </section>
      )}

      {extraLines.length > 0 && (
        <section className="space-y-1">
          <h4 className={sectionTitleStyle}>{t("data:dashboardTable.ingredients.added")}</h4>
          <MealIngredientLines lines={extraLines} />
        </section>
      )}

      {recipeId !== null && (isLoading || !!info?.description) && (
        <section className="space-y-1">
          <h4 className={sectionTitleStyle}>{t("data:dashboardTable.quickView.steps")}</h4>
          <p className="whitespace-pre-line text-xs leading-relaxed text-text-body">
            {isLoading ? t("system:messages.loading") : info?.description}
          </p>
        </section>
      )}
    </div>
  );
};

export default RecipeSheet;
