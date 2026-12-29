import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useHoverAnchor } from "@src/pages/dashboard/planing/@components/shared/hooks/hoverAnchor";
import { useTableActions } from "@src/pages/dashboard/planing/@components/table/context/actions";
import { MEAL_VIEWS, type MealCell } from "../data";

/** La ficha al pasar el ratón, la posición de la ficha de cantidades y cómo se abre cada cosa de una comida */
export const useMealEditors = (cell: MealCell, isAmountsOpen: boolean) => {
  const actions = useTableActions();
  // Cantidades de la comida junto a la celda mientras el ratón está encima
  const { anchor: hoverAnchor, show: showHoverCard, hide: hideHoverCard } = useHoverAnchor();
  // Cantidades editables: posición de la celda mientras su ficha está abierta (lápiz)
  const cellRef = useRef<HTMLDivElement>(null);
  const [amountsAnchor, setAmountsAnchor] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    setAmountsAnchor(isAmountsOpen ? (cellRef.current?.getBoundingClientRect() ?? null) : null);
  }, [isAmountsOpen]);
  // Sin las filas de la comida la ficha no se pinta: abierta sin verse, dejaría la tabla sin teclado
  const canShowAmounts = !!cell.meal?.ingredients;
  useEffect(() => {
    if (isAmountsOpen && !canShowAmounts) actions.close(cell, MEAL_VIEWS.amounts);
  }, [isAmountsOpen, canShowAmounts, actions, cell]);
  // El clic derecho abre el editor en la lista de tipos; el izquierdo y el teclado, en las recetas del suyo
  const openRecipes = () => actions.open(cell);
  const openTypes = () => {
    hideHoverCard();
    cell.openTypes(actions);
  };
  const openAmounts = () => {
    hideHoverCard();
    cell.openAmounts(actions);
  };

  return {
    hoverAnchor,
    showHoverCard,
    hideHoverCard,
    cellRef,
    amountsAnchor,
    openRecipes,
    openTypes,
    openAmounts,
  };
};
