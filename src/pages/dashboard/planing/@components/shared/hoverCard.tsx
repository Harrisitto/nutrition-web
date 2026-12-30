import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useCardPosition } from "./hooks/cardPosition";
import { useMealPreview } from "./hooks/mealPreview";
import { useShiftHeld } from "./hooks/shiftHeld";
import type FromDate from "@src/helpers/dates";
import MealIngredientLines from "./ingredientLines";
import MealMacrosLine from "./macrosLine";

const CARD_WIDTH = 256;

interface MealHoverCardProps {
  date: FromDate;
  mealId: number;
  /** Nombre de la receta, si no se lee entero en la celda */
  title?: string;
  /** Posición de la celda en la ventana */
  anchor: DOMRect;
  /** Se aparta mientras se aguanta Mayús: taparía la leyenda de la celda */
  hidesOnShift?: boolean;
}

/**
 * Cantidades de la comida (receta y adicionales) al lado de la celda. Va fuera de ella (y sin recibir el puntero) porque
 * dentro crecería tapando las comidas de arriba y de abajo, y no se podría pasar de una a otra
 */
const MealHoverCard = ({ date, mealId, title, anchor, hidesOnShift = false }: MealHoverCardProps) => {
  const { t } = useTranslation();
  const { recipeLines, extraLines, macros } = useMealPreview({ date, mealId });
  const lineCount = recipeLines.length + extraLines.length;
  const { ref, style } = useCardPosition(anchor, CARD_WIDTH, lineCount);

  const isShiftHeld = useShiftHeld();

  if (!lineCount || (hidesOnShift && isShiftHeld)) return null;

  return createPortal(
    // Por encima de ModalShell (z-[1200]): también sale sobre la tabla de clonar
    <div
      ref={ref}
      role="tooltip"
      style={style}
      className="pointer-events-none fixed z-[1300] space-y-2 rounded-xl border border-nutrition-green/30 bg-white-green p-3 shadow-xl"
    >
      {!!title && <p className="text-center text-xs font-bold text-dark-green">{title}</p>}
      {macros && <MealMacrosLine macros={macros} stacked />}
      {recipeLines.length > 0 && <MealIngredientLines lines={recipeLines} />}
      {extraLines.length > 0 && (
        <div className="border-t border-nutrition-green/30 pt-1.5">
          <p className="text-[11px] font-semibold text-text-muted">
            {t("data:dashboardTable.ingredients.added")}
          </p>
          <MealIngredientLines lines={extraLines} />
        </div>
      )}
    </div>,
    document.body,
  );
};

export default MealHoverCard;
