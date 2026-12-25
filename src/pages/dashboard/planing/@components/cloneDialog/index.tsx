import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { useLanguageCode } from "@src/hooks/helpers/language";
import {
  filterMealIngredients,
  useFetchMealIngredientsForDate,
} from "@src/services/tanstack/data/ingredients";
import { useFetchMeals } from "@src/services/tanstack/data/meals";
import { useClonePlanning, type CloneRequest } from "@src/services/tanstack/user/clone";
import { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";
import ModalShell from "../table/@components/inputs/default/portal";
import CloneGrid from "./@components/cloneGrid";
import CloneEmptySource from "./@components/emptySource";
import CloneQuestion from "./@components/question";
import {
  CloneSelectionContext,
  mealCellId,
  useSelectionState,
  type CloneCell,
} from "./hooks/cloneSelection";

type CloneDialogProps = CloneRequest & {
  /** false: el origen no tiene ninguna receta y solo se avisa de lo que se pierde en el destino */
  hasRecipes: boolean;
  onClose: () => void;
};

/**
 * Antes de clonar una semana o un día: primero pregunta si se quiere mantener alguna receta y, si es que sí, enseña
 * la tabla para elegir cuáles. Sin recetas en el origen solo avisa de que el destino se sustituye. La base de datos no distingue una receta sin fijar puesta por el nutricionista de una
 * que eligió ella, y por eso se pregunta. Cerrar no clona nada
 */
const CloneDialog = ({ isWeek, from, to, hasRecipes, onClose }: CloneDialogProps) => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  const { data: weekMeals } = useFetchPlaningMealsForDate({ date: from });
  // La misma consulta semanal que la tabla: ya suele estar en caché
  const { data: weekIngredients } = useFetchMealIngredientsForDate({ date: from });
  const { data: mealSlots } = useFetchMeals({ onlyVisible: false });
  const [isChoosing, setIsChoosing] = useState(false);
  const { mutate: clone, isPending: isSaving } = useClonePlanning();

  const day = from.save();
  const cells = useMemo<CloneCell[]>(
    () =>
      (weekMeals ?? []).flatMap((meal) =>
        meal.recipe && (isWeek || meal.date === day)
          ? [
              {
                id: mealCellId(meal.date, meal.meal_id),
                date: meal.date,
                mealId: meal.meal_id,
                typeName: meal.type?.name ?? "",
                recipeName: meal.recipe.name ?? meal.type?.name ?? "",
                isFixed: meal.is_fixed_recipe,
                extraCount: filterMealIngredients(weekIngredients, {
                  date: meal.date,
                  mealId: meal.meal_id,
                }).filter((line) => line.recipe_id === null).length,
              },
            ]
          : [],
      ),
    [weekMeals, weekIngredients, isWeek, day],
  );
  const freeMeals = useMemo(
    () =>
      new Map(
        (weekMeals ?? [])
          .filter((meal) => !meal.recipe)
          .map((meal) => [mealCellId(meal.date, meal.meal_id), meal.type?.name ?? ""]),
      ),
    [weekMeals],
  );
  const days = isWeek ? from.weekDays() : [from];

  const formatDate = (date: FromDate) =>
    date.toLocaleDateString(language, { day: "numeric", month: "long" });
  const title = t(`data:dashboardTable.cloneDialog.${isWeek ? "weekTitle" : "dayTitle"}`, {
    from: formatDate(isWeek ? from.thisMonday() : from),
    // Marcadas al arrastrar, vienen en el orden en que se marcaron
    to: [...to]
      .sort((a, b) => a.getTime() - b.getTime())
      .map((date) => formatDate(isWeek ? date.thisMonday() : date))
      .join(", "),
  });

  const selection = useSelectionState(cells);
  const close = () => {
    if (!isSaving) onClose();
  };
  // Si falla, la ventana sigue abierta para no perder lo marcado
  const confirm = () => {
    // Sin las comidas del origen no se sabe qué candados hay
    if (isSaving || (hasRecipes && !weekMeals)) return;
    clone({ isWeek, from, to, keep: selection.kept }, { onSuccess: onClose });
  };

  // Al pasar a la tabla desaparece el botón pulsado: sin foco dentro, Escape no llegaría
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isChoosing) ref.current?.focus();
  }, [isChoosing]);
  const handleKeyDown = (e: KeyboardEvent) => {
    // Las teclas no llegan a la navegación de la tabla
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };

  return (
    <CloneSelectionContext.Provider
      value={{ ...selection, isWeek, from, to, cells, isSaving, confirm, close }}
    >
      <ModalShell title={title} onClose={close} wide={isChoosing && isWeek}>
        <div ref={ref} tabIndex={-1} className="space-y-3 outline-none" onKeyDown={handleKeyDown}>
          {!hasRecipes ? (
            <CloneEmptySource />
          ) : isChoosing && weekMeals && mealSlots ? (
            <CloneGrid days={days} mealSlots={mealSlots} freeMeals={freeMeals} />
          ) : (
            <CloneQuestion onKeepSome={() => setIsChoosing(true)} />
          )}
        </div>
      </ModalShell>
    </CloneSelectionContext.Provider>
  );
};

export default CloneDialog;
