import { useEffect, useRef, type KeyboardEvent } from "react";
import { Lock, LockOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import type FromDate from "@src/helpers/dates";
import { useAppSelector } from "@src/store/store";
import { useMealPreview } from "../../hooks/mealPreview";
import type { MealRecipeInfo } from "../../types";
import ModalShell from "../inputs/default/portal";
import RecipeSheet from "./recipeSheet";

interface MealQuickViewProps {
  date: FromDate;
  mealId: number;
  /** Nombre del tipo de la comida */
  typeName: string;
  recipe: MealRecipeInfo;
  comment?: string;
  onClose: () => void;
}

/** Ficha de solo lectura de la comida tal como le sale al cliente: foto, macros, cantidades y preparación */
const MealQuickView = ({ date, mealId, typeName, recipe, comment, onClose }: MealQuickViewProps) => {
  const { t } = useTranslation();
  const { recipeLines, extraLines, macros } = useMealPreview({ date, mealId });
  const closeKey = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation.exitCell,
  );

  // Con el foco dentro, las teclas no llegan a la navegación de la tabla
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const handleKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === closeKey || e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  const LockIcon = recipe.isFixed ? Lock : LockOpen;

  return (
    <ModalShell title={recipe.name} onClose={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="max-h-[75vh] overflow-y-auto outline-none"
      >
        <RecipeSheet
          recipeId={recipe.id}
          title={typeName}
          macros={macros}
          recipeLines={recipeLines}
          extraLines={extraLines}
        >
          {recipe.id !== null && (
            <p className="flex items-center gap-1.5 text-xs text-text-muted">
              <LockIcon className="size-3.5 shrink-0" aria-hidden />
              {t(`data:dashboardTable.quickView.${recipe.isFixed ? "fixed" : "changeable"}`)}
            </p>
          )}
          {!!comment && <p className="text-xs italic text-text-body">“{comment}”</p>}
        </RecipeSheet>
      </div>
    </ModalShell>
  );
};

export default MealQuickView;
