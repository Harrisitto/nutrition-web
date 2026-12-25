import { useTranslation } from "react-i18next";
import type PlannedMeal from "@src/helpers/plannedMeal";
import { ShortcutKey } from "@src/pages/dashboard/planing/@components/shared/shortcutKey";
import { useAppSelector } from "@src/store/store";
import { useMealTarget } from "../hooks/mealTarget";

/**
 * Qué pega cada tecla de una comida copiada: sola, otra receta para el mismo objetivo; con Mayús, la misma. Con
 * candado la receta se mantiene siempre, así que solo hay una
 */
const MealPasteKeys = ({ meal }: { meal: PlannedMeal }) => {
  const { t } = useTranslation();
  const mealTarget = useMealTarget();
  const pasteKey = useAppSelector((state) => state.config.keyboardCommands.tableNavigation.pasteCell).toUpperCase();

  const sameRecipe = {
    shortcut: `${t("data:dashboardTable.actions.shift")} ${pasteKey}`,
    // Sin receta, "Comida libre"
    text: meal.recipeId === null ? meal.recipeName : t("data:dashboardTable.actions.pasteSameRecipe"),
  };
  const options = meal.isFixed
    ? [{ ...sameRecipe, shortcut: pasteKey }]
    : [
        {
          shortcut: pasteKey,
          text: [t("data:dashboardTable.actions.pasteOtherRecipe"), mealTarget(meal)].filter(Boolean).join(" · "),
        },
        sameRecipe,
      ];

  return (
    <span className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-1.5 gap-y-0.5">
      {options.map(({ shortcut, text }) => (
        <span key={shortcut} className="contents">
          <span className="whitespace-nowrap">
            <ShortcutKey shortcut={shortcut} />
          </span>
          <span className="truncate">{text}</span>
        </span>
      ))}
    </span>
  );
};

export default MealPasteKeys;
