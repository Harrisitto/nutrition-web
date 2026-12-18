import { createPortal } from "react-dom";
import { useCardPosition } from "../../hooks/cardPosition";
import { useMealPreview } from "../../hooks/mealPreview";
import type FromDate from "@src/helpers/dates";
import MealIngredientLines from "./ingredientLines";
import MealMacrosLine from "./macrosLine";

const CARD_WIDTH = 256;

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
  const { ref, style } = useCardPosition(anchor, CARD_WIDTH, recipeLines.length);

  if (!recipeLines.length) return null;

  return createPortal(
    // Por encima de ModalShell (z-[1200]): también sale sobre la tabla de clonar
    <div
      ref={ref}
      role="tooltip"
      style={style}
      className="pointer-events-none fixed z-[1300] space-y-2 rounded-xl border border-nutrition-green/30 bg-white-green p-3 shadow-xl"
    >
      {macros && <MealMacrosLine macros={macros} />}
      <MealIngredientLines lines={recipeLines} />
    </div>,
    document.body,
  );
};

export default MealHoverCard;
