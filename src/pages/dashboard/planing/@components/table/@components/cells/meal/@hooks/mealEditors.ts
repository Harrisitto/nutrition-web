import { useEffect, useRef, useState } from "react";
import { useHoverAnchor } from "@src/pages/dashboard/planing/@components/shared/hooks/hoverAnchor";
import { useTableActions } from "@src/pages/dashboard/planing/@components/table/context/actions";
import type { MealCell } from "../data";

/** Qué está abierto en una celda de comida (ficha al pasar el ratón, cantidades y editor) y cómo se abre */
export const useMealEditors = (cell: MealCell, isEditing: boolean) => {
  const { open } = useTableActions();
  // Cantidades de la comida junto a la celda mientras el ratón está encima
  const { anchor: hoverAnchor, show: showHoverCard, hide: hideHoverCard } = useHoverAnchor();
  // Cantidades editables: posición de la celda mientras la ficha está abierta (lápiz)
  const cellRef = useRef<HTMLDivElement>(null);
  const [amountsAnchor, setAmountsAnchor] = useState<DOMRect | null>(null);
  const openAmounts = () => {
    hideHoverCard();
    setAmountsAnchor(cellRef.current?.getBoundingClientRect() ?? null);
  };
  const closeAmounts = () => setAmountsAnchor(null);
  // El clic derecho abre el editor en la lista de tipos; el izquierdo y el teclado, en las recetas del suyo
  const [startInTypes, setStartInTypes] = useState(false);
  useEffect(() => {
    if (!isEditing) setStartInTypes(false);
  }, [isEditing]);
  const openRecipes = () => {
    setStartInTypes(false);
    open(cell);
  };
  const openTypes = () => {
    hideHoverCard();
    setStartInTypes(true);
    open(cell);
  };

  return {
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
  };
};
