import { useEffect, useRef, useState } from "react";
import type FromDate from "@src/helpers/dates";
import { Unit } from "@src/helpers/food";
import { Lock, Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  filterMealIngredients,
  useFetchMealIngredientsForDate,
} from "@src/services/tanstack/data/ingredients";
import { useAmountUnit } from "../../hooks/amountUnit";
import { useHoverAnchor } from "../../hooks/hoverAnchor";
import type { MealRowInfo } from "../../types";
import MealTypeEditor from "../inputs/mealSelectInput";
import MealAmountsCard from "../mealPreview/amountsCard";
import MealHoverCard from "../mealPreview/hoverCard";
import {
  cellIconButtonStyle,
  expandedRevealStyle,
  highlightRingStyle,
  overflowRevealStyle,
} from "../../styles";
import ExpandableCell from "./expandableCell";
import DraggableCell from "./draggableCell";

interface CellMealProps {
  rowInfo: MealRowInfo;
  date: FromDate;
  cellValue: string | number;
  isEditing: boolean;
  isHighlighted: boolean;
  openEditor: () => void;
  closeEditor: () => void;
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

const CellMeal = ({
  rowInfo,
  date,
  cellValue,
  isEditing,
  isHighlighted,
  openEditor,
  closeEditor,
}: CellMealProps) => {
  const { t } = useTranslation();
  const amountUnit = useAmountUnit();
  // Misma query semanal para todas las celdas: una sola petición por semana
  const { data: weekIngredients } = useFetchMealIngredientsForDate({ date });
  // Receta de la comida ("Comida libre" si no tiene); con candado si es fija. Sin comida, undefined
  const recipe = rowInfo.getRecipe(date.save());
  // Solo los adicionales (recipe_id NULL): las líneas de la receta se ven en el editor
  const extraIngredients = recipe
    ? filterMealIngredients(weekIngredients, {
        date: date.save(),
        mealId: rowInfo.mealId,
      }).filter((el) => el.recipe_id === null)
    : [];
  const recipeName = recipe?.name;
  const recipeComment = recipe
    ? rowInfo.getRecipeComment(date.save())
    : undefined;
  const ingredientLines = extraIngredients.map((el) => {
    const name = el.ingredient?.name ?? "-";
    return `${name} · ${Unit.round(el.amount, el.unit_id)} ${amountUnit(el.unit_id, name).label}`;
  });
  const isFixedRecipe = !!recipe?.isFixed;
  const colorClass = recipe
    ? getKcalColorClass(rowInfo.getKcal(date.save()))
    : "bg-fade-green/10 text-gray-blue-500 hover:bg-fade-green/25";

  // Cantidades de la comida junto a la celda mientras el ratón está encima
  const { anchor: hoverAnchor, show: showHoverCard, hide: hideHoverCard } = useHoverAnchor();
  // Cantidades editables: posición de la celda mientras la ficha está abierta (lápiz)
  const cellRef = useRef<HTMLDivElement>(null);
  const [amountsAnchor, setAmountsAnchor] = useState<DOMRect | null>(null);
  const openAmounts = () => {
    hideHoverCard();
    setAmountsAnchor(cellRef.current?.getBoundingClientRect() ?? null);
  };
  // El clic derecho abre el editor en la lista de tipos; el izquierdo y el teclado, en las recetas del suyo
  const [startInTypes, setStartInTypes] = useState(false);
  useEffect(() => {
    if (!isEditing) setStartInTypes(false);
  }, [isEditing]);

  return (
    <>
      {/* Arrastrar la comida sobre otra celda la copia allí (ver hooks/copyMeal.ts) */}
      <DraggableCell
        data={{ kind: "meal", date: date.save(), mealId: rowInfo.mealId }}
        canDrag={!!recipe}
      >
        {({ isDragging }) => {
          // Detalle visible con hover o con la celda seleccionada, nunca mientras se arrastra:
          // la celda sigue al puntero y se expandiría encima del destino
          const isExpanded = isHighlighted && !isDragging;
          const revealClass = isDragging
            ? "hidden"
            : isExpanded
              ? "block whitespace-normal"
              : "hidden group-hover:block";

          return (
            <ExpandableCell isExpanded={isExpanded}>
              <div
                ref={cellRef}
                className="group relative"
                onMouseEnter={(e) => recipe && showHoverCard(e.currentTarget)}
                onMouseLeave={hideHoverCard}
                onPointerDown={hideHoverCard}
                onContextMenu={(e) => {
                  e.preventDefault();
                  hideHoverCard();
                  setStartInTypes(true);
                  openEditor();
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setStartInTypes(false);
                    openEditor();
                  }}
                  // group-hover: con el ratón en el lápiz el chip sigue desplegado
                  className={`${overflowRevealStyle} group-hover:whitespace-normal group-hover:[overflow-wrap:anywhere] w-full cursor-pointer rounded-lg px-2 py-1.5 text-center text-xs font-semibold transition-colors ${colorClass} ${
                    isHighlighted ? highlightRingStyle : ""
                  } ${isExpanded ? expandedRevealStyle : ""}`}
                >
                  {/* El hueco de la derecha es el del lápiz: que no tape el tipo, el candado ni el +N */}
                  <span
                    className={`block overflow-hidden text-ellipsis ${
                      !recipe ? "" : isExpanded ? "pr-9" : "group-hover:pr-9"
                    }`}
                  >
                    {/* cellValue: el tipo más cercano a la pauta. Si ninguno lo está, la receta */}
                    {cellValue || recipeName || "-"}
                    {isFixedRecipe && (
                      <Lock
                        className="ml-1 inline size-3 shrink-0 align-[-2px]"
                        aria-hidden
                      />
                    )}
                    {extraIngredients.length > 0 && (
                      <span
                        aria-label={t("data:dashboardTable.ingredients.cellBadge", {
                          count: extraIngredients.length,
                        })}
                        className="ml-1 rounded-full bg-white-green/80 px-1 text-[10px] font-bold text-dark-green"
                      >
                        +{extraIngredients.length}
                      </span>
                    )}
                  </span>
                  {!!cellValue && !!recipeName && (
                    <span
                      className={`mt-0.5 text-[11px] font-normal italic opacity-80 ${revealClass}`}
                    >
                      {recipeName}
                    </span>
                  )}
                  {ingredientLines.length > 0 && (
                    <ul
                      className={`mt-0.5 text-left text-[11px] font-normal opacity-80 ${revealClass}`}
                    >
                      {ingredientLines.map((line, index) => (
                        <li key={extraIngredients[index].ingredient_id}>+ {line}</li>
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
                {!!recipe && (
                  <button
                    type="button"
                    onClick={openAmounts}
                    onKeyDown={(e) => {
                      // Que la tabla no abra además el editor (su tecla de abrir es Enter)
                      if (e.key === "Enter" || e.key === " ") e.stopPropagation();
                    }}
                    aria-label={t("data:dashboardTable.amountsCard.open")}
                    title={t("data:dashboardTable.amountsCard.open")}
                    className={`absolute right-5 top-1 transition-opacity focus:opacity-100 group-hover:opacity-100 ${cellIconButtonStyle} ${
                      isExpanded ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <Pencil className="size-3.5" aria-hidden />
                  </button>
                )}
              </div>
            </ExpandableCell>
          );
        }}
      </DraggableCell>

      {hoverAnchor && !isEditing && !amountsAnchor && (
        <MealHoverCard date={date} mealId={rowInfo.mealId} anchor={hoverAnchor} />
      )}

      {/* Fuera de DraggableCell: los eventos del portal suben por React y arrastrarían la celda */}
      {amountsAnchor && !!recipe && (
        <MealAmountsCard
          date={date}
          mealId={rowInfo.mealId}
          mealLabel={recipe.name}
          anchor={amountsAnchor}
          onClose={() => setAmountsAnchor(null)}
        />
      )}

      {isEditing && (
        <MealTypeEditor
          mealId={rowInfo.mealId}
          date={date}
          startInTypes={startInTypes}
          onClose={closeEditor}
        />
      )}
    </>
  );
};

export default CellMeal;
