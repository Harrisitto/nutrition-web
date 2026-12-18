import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type FromDate from "@src/helpers/dates";
import { Eye, Lock, Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  filterMealIngredients,
  useFetchMealIngredientsForDate,
  useUnitLabel,
} from "@src/services/tanstack/data/ingredients";
import type { MealRowInfo } from "../../types";
import MealTypeEditor from "../inputs/mealSelectInput";
import MealAmountsCard from "../mealPreview/amountsCard";
import MealHoverCard from "../mealPreview/hoverCard";
import MealQuickView from "../mealPreview/quickView";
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

// Espera antes de mostrar las cantidades: pasar el ratón por la tabla no las va abriendo
const HOVER_DELAY_MS = 300;

const round = (value: number) => Math.round(value * 10) / 10;

/** En los iconos de la celda: que la tabla no abra además el editor (su tecla de abrir es Enter) */
const stopOpenKeys = (e: KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") e.stopPropagation();
};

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
  const unitLabel = useUnitLabel();
  // Misma query semanal para todas las celdas: una sola petición por semana
  const { data: weekIngredients } = useFetchMealIngredientsForDate({ date });
  // Solo los adicionales (recipe_id NULL): las líneas de la receta se ven en el editor
  const extraIngredients = cellValue
    ? filterMealIngredients(weekIngredients, {
        date: date.save(),
        mealId: rowInfo.mealId,
      }).filter((el) => el.recipe_id === null)
    : [];
  // Receta de la comida ("Comida libre" si no tiene); con candado si es fija
  const recipe = cellValue ? rowInfo.getRecipe(date.save()) : undefined;
  const recipeName = recipe?.name;
  const recipeComment = cellValue
    ? rowInfo.getRecipeComment(date.save())
    : undefined;
  const ingredientLines = extraIngredients.map(
    (el) =>
      `${el.ingredient?.name ?? "-"} · ${round(el.amount)} ${unitLabel(el.unit_id)}`,
  );
  const isFixedRecipe = !!recipe?.isFixed;
  const colorClass = cellValue
    ? getKcalColorClass(rowInfo.getKcal(date.save()))
    : "bg-fade-green/10 text-gray-blue-500 hover:bg-fade-green/25";

  // Cantidades de la receta junto a la celda: posición de la celda mientras el ratón está encima
  const [hoverAnchor, setHoverAnchor] = useState<DOMRect | null>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const showHoverCard = (cell: HTMLElement) => {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(
      () => setHoverAnchor(cell.getBoundingClientRect()),
      HOVER_DELAY_MS,
    );
  };
  const hideHoverCard = () => {
    window.clearTimeout(hoverTimer.current);
    setHoverAnchor(null);
  };
  // Cantidades editables: posición de la celda mientras la ficha está abierta (lápiz o clic derecho)
  const cellRef = useRef<HTMLDivElement>(null);
  const [amountsAnchor, setAmountsAnchor] = useState<DOMRect | null>(null);
  const openAmounts = () => {
    hideHoverCard();
    setAmountsAnchor(cellRef.current?.getBoundingClientRect() ?? null);
  };
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);
  // Al desplazar la página la celda se mueve y la tarjeta se quedaría suelta
  useEffect(() => {
    if (!hoverAnchor) return;
    const hide = () => setHoverAnchor(null);
    window.addEventListener("scroll", hide, { capture: true, passive: true });
    return () => window.removeEventListener("scroll", hide, { capture: true });
  }, [hoverAnchor]);

  return (
    <>
      {/* Arrastrar la comida sobre otra celda la copia allí (ver hooks/copyMeal.ts) */}
      <DraggableCell
        data={{ kind: "meal", date: date.save(), mealId: rowInfo.mealId }}
        canDrag={!!cellValue}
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
                onMouseEnter={(e) => cellValue && showHoverCard(e.currentTarget)}
                onMouseLeave={hideHoverCard}
                onPointerDown={hideHoverCard}
                onContextMenu={(e) => {
                  // Vacía no hay nada que editar: sale el menú del navegador
                  if (!cellValue) return;
                  e.preventDefault();
                  openAmounts();
                }}
              >
                <button
                  type="button"
                  onClick={openEditor}
                  // group-hover: con el ratón en el icono de la ficha el chip sigue desplegado
                  className={`${overflowRevealStyle} group-hover:whitespace-normal group-hover:[overflow-wrap:anywhere] w-full cursor-pointer rounded-lg px-2 py-1.5 text-center text-xs font-semibold transition-colors ${colorClass} ${
                    isHighlighted ? highlightRingStyle : ""
                  } ${isExpanded ? expandedRevealStyle : ""}`}
                >
                  {cellValue ? String(cellValue) : "-"}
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
                  {!!recipeName && (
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
                {!!cellValue && (
                  <div
                    className={`absolute right-5 top-1 flex gap-0.5 transition-opacity focus-within:opacity-100 group-hover:opacity-100 ${
                      isExpanded ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    {!!recipe && (
                      <button
                        type="button"
                        onClick={() => setIsQuickViewOpen(true)}
                        onKeyDown={stopOpenKeys}
                        aria-label={t("data:dashboardTable.quickView.open")}
                        title={t("data:dashboardTable.quickView.open")}
                        className={cellIconButtonStyle}
                      >
                        <Eye className="size-3.5" aria-hidden />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openAmounts}
                      onKeyDown={stopOpenKeys}
                      aria-label={t("data:dashboardTable.amountsCard.open")}
                      title={t("data:dashboardTable.amountsCard.open")}
                      className={cellIconButtonStyle}
                    >
                      <Pencil className="size-3.5" aria-hidden />
                    </button>
                  </div>
                )}
              </div>
            </ExpandableCell>
          );
        }}
      </DraggableCell>

      {hoverAnchor && !isEditing && !isQuickViewOpen && !amountsAnchor && (
        <MealHoverCard date={date} mealId={rowInfo.mealId} anchor={hoverAnchor} />
      )}

      {/* Fuera de DraggableCell: los eventos del portal suben por React y arrastrarían la celda */}
      {isQuickViewOpen && recipe && (
        <MealQuickView
          date={date}
          mealId={rowInfo.mealId}
          typeName={String(cellValue)}
          recipe={recipe}
          comment={recipeComment}
          onClose={() => setIsQuickViewOpen(false)}
        />
      )}

      {amountsAnchor && !!cellValue && (
        <MealAmountsCard
          date={date}
          mealId={rowInfo.mealId}
          mealLabel={recipe?.name ?? String(cellValue)}
          anchor={amountsAnchor}
          onClose={() => setAmountsAnchor(null)}
        />
      )}

      {isEditing && (
        <MealTypeEditor
          mealId={rowInfo.mealId}
          date={date}
          onClose={closeEditor}
        />
      )}
    </>
  );
};

export default CellMeal;
