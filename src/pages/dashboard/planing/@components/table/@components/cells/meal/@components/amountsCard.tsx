import { useState, type FormEvent, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Lock, LockOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import type FromDate from "@src/helpers/dates";
import { Macros } from "@src/helpers/macros";
import type { MealDraft } from "@src/helpers/mealDraft";
import { useCustomRecipeTypeId } from "@src/services/tanstack/data/catalogIds";
import {
  filterMealIngredients,
  useFetchMealIngredientsForDate,
  useSaveMealIngredients,
  toDraftIngredient,
  type MealIngredient,
} from "@src/services/tanstack/data/ingredients";
import { useFetchMealMacrosForDateRange } from "@src/services/tanstack/user/macros";
import {
  useFetchMealRecipeLines,
  useFetchPlaningMealsForDate,
  useMutatePlaningMeals,
} from "@src/services/tanstack/user/meals";
import { useAppSelector } from "@src/store/store";
import { useCardPosition } from "@src/pages/dashboard/planing/@components/shared/hooks/cardPosition";
import { savedMealTypeId, useMealGoal } from "../@hooks/mealGoal";
import { useMealDraft } from "../@hooks/mealDraft";
import { cancelButtonStyle, confirmButtonStyle } from "@src/pages/dashboard/planing/@components/shared/styles";
import IngredientsEditor from "./inputs/ingredientsSelectInput";
import LeaveWarning from "../../../inputs/default/leaveWarning";
import { useLeaveGuard } from "@src/pages/dashboard/planing/@components/table/hooks/leaveGuard";
import MealAmountFields from "./amountFields";
import MealTotals from "./mealTotals";

// Caben la fila del total con la diferencia y, en cada alimento, el nombre junto a la columna fija de la unidad
const CARD_WIDTH = 384;

interface MealAmountsCardProps {
  date: FromDate;
  mealId: number;
  /** Receta de la comida ("Comida libre" si no tiene) */
  mealLabel: string;
  /** Posición de la celda en la ventana */
  anchor: DOMRect;
  onClose: () => void;
}

const AmountsForm = ({
  date,
  mealId,
  mealLabel,
  anchor,
  onClose,
  ingredients,
  typeId,
  targetMacros,
  recipeId,
  wasFixed,
}: MealAmountsCardProps & {
  ingredients: MealIngredient[];
  /** Tipo más cercano a la pauta («Receta propia» sin pauta); null si ninguno lo está */
  typeId: number | null;
  targetMacros: Macros | null;
  /** null: comida sin receta, no hay nada que fijar */
  recipeId: number | null;
  wasFixed: boolean;
}) => {
  const { t } = useTranslation();
  const closeKey = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation.exitCell,
  );
  const { mutateAsync: saveIngredients, isPending: isSavingAmounts } = useSaveMealIngredients();
  const { mutateAsync: saveMeal, isPending: isSavingLock } = useMutatePlaningMeals({
    forDate: date,
  });
  const isPending = isSavingAmounts || isSavingLock;
  const { data: weekMacros } = useFetchMealMacrosForDateRange({
    startDate: date.thisMonday(),
    endDate: date.thisSunday(),
  });

  const [isFixed, setIsFixed] = useState(wasFixed);
  // Editor de ingredientes abierto, con el selector de producto de una fila si viene su clave; null: cerrado
  const [editor, setEditor] = useState<{ productKey?: string } | null>(null);

  const foods = new Map(ingredients.map((row) => [row.ingredient_id, row.ingredient]));
  const foodOf = (id: number) => foods.get(id);

  const { target } = useMealGoal({ typeId, macros: targetMacros });
  const { data: mealLines, isError: linesFailed } = useFetchMealRecipeLines({
    date,
    mealId,
    macros: target,
    recipeId,
  });
  // Las filas de la comida; lo cambiado va encima, así que un refresco de la semana no lo pierde
  const [draft, setDraft] = useMealDraft(ingredients.map(toDraftIngredient), { foodOf, mealLines });
  const isDirty = isFixed !== wasFixed || draft.isDirty;
  const leave = useLeaveGuard(isDirty, onClose);

  // Una comida sin receta cuenta sus macros pautadas, que no salen de ninguna fila
  const savedMacros = weekMacros?.find((el) => el.date === date.save() && el.meal_id === mealId);
  const macros = draft.macros(
    savedMacros &&
      Macros.from(savedMacros).subtract(
        Macros.from({
          kcal: savedMacros.extra_kcal,
          hc: savedMacros.extra_hc,
          prot: savedMacros.extra_prot,
          fat: savedMacros.extra_fat,
        }),
      ),
  );

  const { ref, style } = useCardPosition(anchor, CARD_WIDTH, draft.rows.length);

  const save = async (changed: MealDraft) => {
    try {
      // Con la misma receta la base de datos no toca las cantidades
      if (isFixed !== wasFixed) {
        await saveMeal([
          { meal_id: mealId, recipe_id: recipeId, is_fixed_recipe: isFixed },
        ]);
      }
      // Todas las filas, también las que no se ven: los adicionales que falten se borran
      if (changed.isDirty) {
        await saveIngredients({ date, mealId, ingredients: changed.toSave(), saved: [...changed.base] });
      }
    } catch {
      // El aviso lo dan las mutaciones; la ficha sigue abierta para reintentar
      return;
    }
    onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.isValid || isPending) return;
    if (isDirty) save(draft);
    else onClose();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    // Las teclas no llegan a la navegación de la tabla
    e.stopPropagation();
    if (e.key === closeKey || e.key === "Escape") {
      e.preventDefault();
      // Con el aviso abierto, Escape solo lo quita
      if (leave.isAsking) leave.stay();
      else leave.requestClose();
    }
  };

  const LockIcon = isFixed ? Lock : LockOpen;

  if (editor) {
    return (
      <div className="contents" onKeyDown={(e) => e.stopPropagation()}>
        <IngredientsEditor
          mealLabel={mealLabel}
          target={target}
          opened={draft}
          initialProductKey={editor.productKey}
          isSaving={isPending}
          onDone={(next) => {
            // Una cantidad mal escrita en la ficha sigue sin valer: se vuelve a ella en vez de guardar
            if (next.isValid) return save(next);
            setDraft(next);
            setEditor(null);
          }}
          onClose={() => setEditor(null)}
        />
      </div>
    );
  }

  return createPortal(
    <div onKeyDown={handleKeyDown}>
      {/* Clic fuera: cierra, o avisa si se pierde algo. preventDefault: el foco se queda en la ficha */}
      <div
        className="fixed inset-0 z-[1100]"
        onMouseDown={(e) => e.preventDefault()}
        onClick={leave.requestClose}
        onContextMenu={(e) => {
          e.preventDefault();
          leave.requestClose();
        }}
      />
      <div
        ref={ref}
        role="dialog"
        aria-label={t("data:dashboardTable.amountsCard.title")}
        style={style}
        className="fixed z-[1100] max-h-[calc(100vh-16px)] overflow-y-auto rounded-xl border border-nutrition-green/30 bg-white-green p-3 shadow-xl"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-2">
          <div>
            <p className="text-sm font-bold text-dark-green">{mealLabel}</p>
            <p className="text-[11px] text-text-muted">
              {t("data:dashboardTable.amountsCard.title")}
            </p>
          </div>
          <MealTotals
            total={macros}
            target={target}
            showDifference={draft.isModified}
          />
          {linesFailed && (
            <p role="alert" className="text-xs text-red-700">
              {t("system:messages.error")}
            </p>
          )}

          <MealAmountFields
            focusFirst
            draft={draft}
            onChange={setDraft}
            foodOf={foodOf}
            onAdd={() => setEditor({})}
            onPickProduct={(productKey) => setEditor({ productKey })}
            emptyText={t("data:dashboardTable.ingredients.empty")}
          />

          {/* Sin candado, si el cliente cambia la receta, la nueva se ajusta a lo que suman estos gramos */}
          {leave.isAsking && <LeaveWarning onStay={leave.stay} onLeave={onClose} />}
          {draft.differsFromRecipe && !isFixed && recipeId !== null && !leave.isAsking && (
            <p className="text-[11px] text-amber-700">
              {t("data:dashboardTable.recipePicker.handAmountsNote")}
            </p>
          )}

          <div className="flex justify-end gap-2">
            {recipeId !== null && (
              <button
                type="button"
                title={t(`data:dashboardTable.amountsCard.${isFixed ? "fixedHint" : "fixHint"}`)}
                onClick={() => setIsFixed((prev) => !prev)}
                className={`mr-auto flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
                  isFixed
                    ? "bg-dark-green/10 text-dark-green"
                    : "text-text-muted hover:bg-nutrition-green/10"
                }`}
              >
                <LockIcon className="size-3.5 shrink-0" aria-hidden />
                {t(`data:dashboardTable.amountsCard.${isFixed ? "fixed" : "fix"}`)}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={cancelButtonStyle}
            >
              {t("system:messages.cancel")}
            </button>
            <button
              type="submit"
              disabled={!draft.isValid || isPending}
              className={confirmButtonStyle}
            >
              {t("system:messages.save")}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
};

/**
 * Cantidades de una comida, editables al lado de su celda. Valen solo para ese día: se guardan en las filas de la
 * comida, no en la receta. El candado fija la receta, para que el cliente no la cambie. Los macros
 * cambian al escribir y no se guarda nada hasta pulsar «Guardar»
 */
const MealAmountsCard = (props: MealAmountsCardProps) => {
  const { date, mealId } = props;
  const { data: weekIngredients } = useFetchMealIngredientsForDate({ date });
  const { data: weekMeals } = useFetchPlaningMealsForDate({ date });
  const meal = weekMeals?.find((el) => el.date === date.save() && el.meal_id === mealId);
  const customRecipeTypeId = useCustomRecipeTypeId();
  // Hasta tener las filas no se abre: al guardar se sustituyen todos los adicionales
  if (!weekIngredients || !meal) return null;
  const targetMacros = Macros.prescribed(meal);
  return (
    <AmountsForm
      {...props}
      // Sin pauta ni tipo es de receta propia: con su tipo (sin macros), «Cantidades del tipo» vuelve a las de partida
      typeId={savedMealTypeId(meal, !!targetMacros, customRecipeTypeId ?? null)}
      targetMacros={targetMacros}
      recipeId={meal.recipe?.id ?? null}
      wasFixed={meal.is_fixed_recipe}
      ingredients={filterMealIngredients(weekIngredients, { date: date.save(), mealId })}
    />
  );
};

export default MealAmountsCard;
