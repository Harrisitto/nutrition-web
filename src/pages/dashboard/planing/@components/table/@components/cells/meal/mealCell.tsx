import { memo } from "react";
import { Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import MealTypeEditor from "./@components/inputs/mealSelectInput";
import MealAmountsCard from "./@components/amountsCard";
import MealHoverCard from "@src/pages/dashboard/planing/@components/shared/hoverCard";
import { cellIconButtonStyle } from "../../../styles";
import { useTableActions } from "../../../context/actions";
import ExpandableCell from "../expandableCell";
import DraggableCell from "../draggableCell";
import MealChip from "./@components/mealChip";
import { useMealEditors } from "./@hooks/mealEditors";
import type { CellProps } from "../@shared/data";
import type { MealCell } from "./data";

const CellMeal = ({ cell, isEditing, isHighlighted }: CellProps<MealCell>) => {
  const { t } = useTranslation();
  const { close } = useTableActions();
  const { meal, mealId } = cell;
  const date = cell.day;
  const {
    hoverAnchor,
    showHoverCard,
    hideHoverCard,
    cellRef,
    amountsAnchor,
    openAmounts,
    closeAmounts,
    startInTypes,
    openRecipes,
    openTypes,
  } = useMealEditors(cell, isEditing);

  return (
    <>
      {/* Arrastrar la comida sobre otra celda la copia allí (ver @hooks/copyMeal.ts) */}
      <DraggableCell cell={cell}>
        {({ isDragging }) => {
          // Detalle visible con hover o con la celda seleccionada, nunca mientras se arrastra:
          // la celda sigue al puntero y se expandiría encima del destino
          const isExpanded = isHighlighted && !isDragging;

          return (
            <ExpandableCell isExpanded={isExpanded}>
              <div
                ref={cellRef}
                className="group relative"
                onMouseEnter={(e) => {
                  // Con un botón pulsado se está arrastrando una celda (esta u otra): la ficha taparía el destino
                  if (meal && !e.buttons) showHoverCard(e.currentTarget);
                }}
                onMouseLeave={hideHoverCard}
                onPointerDown={hideHoverCard}
                onContextMenu={(e) => {
                  e.preventDefault();
                  openTypes();
                }}
              >
                <MealChip
                  meal={meal}
                  isHighlighted={isHighlighted}
                  isExpanded={isExpanded}
                  isDragging={isDragging}
                  onClick={openRecipes}
                />
                {!!meal && (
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
        <MealHoverCard date={date} mealId={mealId} anchor={hoverAnchor} />
      )}

      {/* Fuera de DraggableCell: los eventos del portal suben por React y arrastrarían la celda */}
      {amountsAnchor && !!meal && (
        <MealAmountsCard
          date={date}
          mealId={mealId}
          mealLabel={meal.recipeName}
          anchor={amountsAnchor}
          onClose={closeAmounts}
        />
      )}

      {isEditing && (
        <MealTypeEditor
          mealId={mealId}
          date={date}
          startInTypes={startInTypes}
          onClose={close}
        />
      )}
    </>
  );
};

export default memo(CellMeal);
