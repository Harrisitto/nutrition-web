import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMealPreview } from "../../hooks/mealPreview";
import type FromDate from "@src/helpers/dates";
import MealIngredientLines from "./ingredientLines";
import MealMacrosLine from "./macrosLine";

const CARD_WIDTH = 256;
const GAP = 20;
const MARGIN = 8;

interface MealHoverCardProps {
  date: FromDate;
  mealId: number;
  /** Posición de la celda en la ventana */
  anchor: DOMRect;
}

/**
 * Cantidades de la receta al lado de la celda. Va fuera de ella (y sin recibir el puntero) porque
 * dentro crecería tapando las comidas de arriba y de abajo, y no se podría pasar de una a otra
 */
const MealHoverCard = ({ date, mealId, anchor }: MealHoverCardProps) => {
  const { recipeLines, macros } = useMealPreview({ date, mealId });
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(anchor.top);

  // Centrada en la celda sin salirse de la ventana
  useLayoutEffect(() => {
    const height = ref.current?.offsetHeight ?? 0;
    const centered = anchor.top + anchor.height / 2 - height / 2;
    setTop(Math.max(MARGIN, Math.min(centered, window.innerHeight - height - MARGIN)));
  }, [anchor, recipeLines.length]);

  if (!recipeLines.length) return null;

  // A la derecha de la celda; si no cabe, a la izquierda
  const fitsRight = anchor.right + GAP + CARD_WIDTH + MARGIN <= window.innerWidth;
  const left = fitsRight ? anchor.right + GAP : anchor.left - GAP - CARD_WIDTH;

  return createPortal(
    <div
      ref={ref}
      role="tooltip"
      style={{ top, left, width: CARD_WIDTH }}
      className="pointer-events-none fixed z-[1100] space-y-2 rounded-xl border border-nutrition-green/30 bg-white-green p-3 shadow-xl"
    >
      {macros && <MealMacrosLine macros={macros} />}
      <MealIngredientLines lines={recipeLines} />
    </div>,
    document.body,
  );
};

export default MealHoverCard;
