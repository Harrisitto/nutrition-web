import { useTranslation } from "react-i18next";
import type PlannedMeal from "@src/helpers/plannedMeal";
import { ShortcutKey } from "@src/pages/dashboard/planing/@components/shared/shortcutKey";
import { useAppSelector } from "@src/store/store";
import { useMealTarget } from "../@hooks/mealTarget";

/**
 * Qué se copia al pegar una comida o, con `isDrop`, al soltarla: sin más, los mismos macros y la receta la elige la
 * base de datos; con Mayús, la misma receta. Igual con candado que sin él
 */
const MealPasteKeys = ({ meal, isDrop }: { meal: PlannedMeal; isDrop: boolean }) => {
  const { t } = useTranslation();
  const mealTarget = useMealTarget();
  const pasteKey = useAppSelector((state) => state.config.keyboardCommands.tableNavigation.pasteCell).toUpperCase();

  const shift = t("data:dashboardTable.actions.shift");
  const plain = isDrop ? t("data:dashboardTable.actions.drop") : pasteKey;

  const options = [
    {
      shortcut: plain,
      text: [t("data:dashboardTable.actions.pasteSameMacros"), mealTarget(meal)].filter(Boolean).join(" · "),
    },
    {
      shortcut: isDrop ? shift : `${shift} ${pasteKey}`,
      // Sin receta, "Comida libre"
      text: meal.recipeId === null ? meal.recipeName : t("data:dashboardTable.actions.pasteSameRecipe"),
    },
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
