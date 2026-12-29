import { cleanAmount } from "@src/helpers/food";
import type PlannedMeal from "@src/helpers/plannedMeal";
import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { mealIngredientName, useUnitLabel } from "@src/services/tanstack/data/ingredients";
import { expandedRevealStyle, highlightRingStyle, overflowRevealStyle } from "@src/pages/dashboard/planing/@components/table/styles";
import { useMealTarget } from "../@hooks/mealTarget";

interface MealChipProps {
  meal?: PlannedMeal;
  isHighlighted: boolean;
  isExpanded: boolean;
  isDragging: boolean;
  onClick: () => void;
}

const getKcalColorClass = (kcal: number) => {
  if (kcal < 300) {
    return "bg-nutrition-green/15 text-dark-green hover:bg-nutrition-green/25";
  }
  if (kcal < 600) {
    return "bg-nutrition-blue/15 text-nutrition-blue hover:bg-nutrition-blue/25";
  }
  return "bg-nutrition-red/15 text-nutrition-red hover:bg-nutrition-red/25";
};

/** El botón de la comida: objetivo (tipo o macros) y receta, candado, adicionales y comentario */
const MealChip = ({ meal, isHighlighted, isExpanded, isDragging, onClick }: MealChipProps) => {
  const { t } = useTranslation();
  const unitLabel = useUnitLabel();
  // Solo los adicionales: las líneas de la receta se ven en el editor
  const extras = meal?.extras ?? [];
  const mealTarget = useMealTarget();
  const target = meal && mealTarget(meal);
  const recipeComment = meal?.comment;
  const ingredientLines = extras.map(
    (el) => `${mealIngredientName(el)} · ${cleanAmount(el.amount)} ${unitLabel(el.unit_id)}`,
  );
  const isFixedRecipe = !!meal?.isFixed;
  const colorClass = meal
    ? getKcalColorClass(meal.kcal)
    : "bg-fade-green/10 text-gray-blue-500 hover:bg-fade-green/25";
  const revealClass = isDragging
    ? "hidden"
    : isExpanded
      ? "block whitespace-normal"
      : "hidden group-hover:block";

  return (
    <button
      type="button"
      onClick={onClick}
      // group-hover: con el ratón en el lápiz el chip sigue desplegado
      className={`${overflowRevealStyle} group-hover:whitespace-normal group-hover:[overflow-wrap:anywhere] w-full cursor-pointer rounded-lg px-2 py-1.5 text-center text-xs font-semibold transition-colors ${colorClass} ${
        isHighlighted ? highlightRingStyle : ""
      } ${isExpanded ? expandedRevealStyle : ""}`}
    >
      {/* El hueco de la derecha es el del lápiz: que no tape el objetivo, el candado ni el +N */}
      <span
        className={`flex items-center justify-center gap-1 ${
          !meal ? "" : isExpanded ? "pr-9" : "group-hover:pr-9"
        }`}
      >
        {isFixedRecipe && <Lock className="size-3 shrink-0" aria-hidden />}
        <span className={`truncate ${target ? "font-extrabold" : ""}`}>
          {target || meal?.recipeName || "-"}
        </span>
        {extras.length > 0 && (
          <span
            aria-label={t("data:dashboardTable.ingredients.cellBadge", {
              count: extras.length,
            })}
            className="shrink-0 rounded-full bg-white-green/80 px-1 text-[10px] font-bold text-dark-green"
          >
            +{extras.length}
          </span>
        )}
      </span>
      {!!target && (
        <span className="block overflow-hidden text-ellipsis text-[10px] font-medium leading-3 opacity-80">
          {meal?.recipeName}
        </span>
      )}
      {ingredientLines.length > 0 && (
        <ul
          className={`mt-0.5 text-left text-[11px] font-normal opacity-80 ${revealClass}`}
        >
          {ingredientLines.map((line, index) => (
            <li key={extras[index].ingredient_id}>+ {line}</li>
          ))}
        </ul>
      )}
      {!!recipeComment && (
        <span
          className={`mt-0.5 text-left text-[11px] font-normal italic opacity-80 ${revealClass}`}
        >
          “{recipeComment}”
        </span>
      )}
    </button>
  );
};

export default MealChip;
