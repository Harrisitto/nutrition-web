import { useState, type FormEvent, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Lock, LockOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import type FromDate from "@src/helpers/dates";
import { Food } from "@src/helpers/food";
import { Macros } from "@src/helpers/macros";
import { useCustomRecipeTypeId } from "@src/services/tanstack/data/catalogIds";
import {
  filterMealIngredients,
  useFetchMealIngredientsForDate,
  useSaveMealIngredients,
  type DraftMealIngredient,
  type MealIngredient,
} from "@src/services/tanstack/data/ingredients";
import { useFetchMealMacrosForDateRange } from "@src/services/tanstack/user/macros";
import { useFetchPlaningMealsForDate, useMutatePlaningMeals } from "@src/services/tanstack/user/meals";
import { useAppSelector } from "@src/store/store";
import { useCardPosition } from "../../hooks/cardPosition";
import {
  amountKey,
  dropTexts,
  readAmounts,
  sameAmounts,
  toTypeAmounts,
  withRestoredRow,
  withoutRow,
  type AmountTexts,
} from "../../hooks/mealAmounts";
import { useMealGoal } from "../../hooks/mealGoal";
import { useTypeLines } from "../../hooks/typeLines";
import IngredientsEditor from "../inputs/ingredientsSelectInput";
import LeaveWarning from "../inputs/default/leaveWarning";
import { useLeaveGuard } from "../../hooks/leaveGuard";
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

const toDraft = (row: MealIngredient): DraftMealIngredient => ({
  recipeId: row.recipe_id,
  ingredientId: row.ingredient_id,
  amount: row.amount,
  unitId: row.unit_id,
});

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

  // Las filas con las que se abrió: un refresco de la semana no cambia lo que se está escribiendo
  const [saved] = useState(() => ingredients.map(toDraft));
  const [rows, setRows] = useState(saved);
  const [texts, setTexts] = useState<AmountTexts>({});
  const [isFixed, setIsFixed] = useState(wasFixed);
  const [isAdding, setIsAdding] = useState(false);

  const { fields, isInvalid, draft } = readAmounts(rows, texts);
  const isDirty = isInvalid || isFixed !== wasFixed || !sameAmounts(draft, saved);
  const leave = useLeaveGuard(isDirty, onClose);
  const [foods] = useState(
    () => new Map(ingredients.map((row) => [row.ingredient_id, row.ingredient])),
  );

  const { target, rpcTypeId } = useMealGoal({ typeId, macros: targetMacros });
  const typeLines = useTypeLines({ date, mealId, typeId, macros: targetMacros, rpcTypeId, recipeId });
  const typeRows = toTypeAmounts(draft, typeLines, (id) => foods.get(id));
  const resetToType = (reset: DraftMealIngredient[]) => {
    setRows(reset);
    setTexts((prev) => dropTexts(prev, reset.filter((row) => row.recipeId !== null)));
  };
  // La papelera y «Volver a poner»: cambian esa fila y quitan lo escrito en ella
  const changeRow = (
    row: DraftMealIngredient,
    next: (rows: DraftMealIngredient[]) => DraftMealIngredient[],
  ) => {
    setRows(next);
    setTexts((prev) => dropTexts(prev, [row]));
  };

  // La diferencia con el objetivo sale cuando la comida no es la receta tal cual: gramos cambiados o alimentos añadidos
  const isModified =
    typeRows !== null || draft.some((row) => row.recipeId === null && row.amount > 0);

  // Una comida sin receta cuenta sus macros pautadas, que no salen de ninguna fila
  const savedMacros = weekMacros?.find((el) => el.date === date.save() && el.meal_id === mealId);
  const typeMacros =
    savedMacros && rows.every((row) => row.recipeId === null)
      ? Macros.from(savedMacros).subtract(
          Macros.from({
            kcal: savedMacros.extra_kcal,
            hc: savedMacros.extra_hc,
            prot: savedMacros.extra_prot,
            fat: savedMacros.extra_fat,
          }),
        )
      : new Macros(0, 0, 0);
  const macros = Macros.sum([
    typeMacros,
    ...fields.flatMap(({ row, amount }) => {
      const food = foods.get(row.ingredientId);
      return food ? [new Food(food).macros(amount ?? 0, row.unitId)] : [];
    }),
  ]);

  const { ref, style } = useCardPosition(anchor, CARD_WIDTH, fields.length);

  const save = async (changed: DraftMealIngredient[]) => {
    try {
      // Con la misma receta la base de datos no toca las cantidades
      if (isFixed !== wasFixed) {
        await saveMeal([
          { meal_id: mealId, recipe_id: recipeId, is_fixed_recipe: isFixed },
        ]);
      }
      // Todas las filas, también las que no se ven: los adicionales que falten se borran
      if (!sameAmounts(changed, saved)) {
        await saveIngredients({ date, mealId, ingredients: changed, saved });
      }
    } catch {
      // El aviso lo dan las mutaciones; la ficha sigue abierta para reintentar
      return;
    }
    onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isInvalid || isPending) return;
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

  if (isAdding) {
    return (
      <div className="contents" onKeyDown={(e) => e.stopPropagation()}>
        <IngredientsEditor
          mealLabel={mealLabel}
          target={target}
          typeLines={typeLines}
          initialIngredients={draft}
          isSaving={isPending}
          onDone={save}
          onClose={() => setIsAdding(false)}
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
          <MealTotals total={macros} target={target} showDifference={isModified} />

          <MealAmountFields
            focusFirst
            fields={fields}
            nameOf={(id) => foods.get(id)?.name ?? "-"}
            onChangeText={(row, text) => setTexts((prev) => ({ ...prev, [amountKey(row)]: text }))}
            onAdd={() => setIsAdding(true)}
            onReset={typeRows ? () => resetToType(typeRows) : undefined}
            onRemove={(row) => changeRow(row, (prev) => withoutRow(prev, row))}
            onRestore={(row) =>
              changeRow(row, (prev) => withRestoredRow(prev, row, saved, typeLines, (id) => foods.get(id)))
            }
            emptyText={t("data:dashboardTable.ingredients.empty")}
          />

          {/* Sin candado, si el cliente cambia la receta, la nueva se ajusta a lo que suman estos gramos */}
          {leave.isAsking && <LeaveWarning onStay={leave.stay} onLeave={onClose} />}
          {typeRows && !isFixed && recipeId !== null && !leave.isAsking && (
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
              className="rounded-md border border-nutrition-green/30 px-3 py-1.5 text-xs font-semibold text-dark-green"
            >
              {t("system:messages.cancel")}
            </button>
            <button
              type="submit"
              disabled={isInvalid || isPending}
              className="rounded-md bg-dark-green px-3 py-1.5 text-xs font-semibold text-white-green disabled:opacity-50"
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
      // Sin pauta ni tipo es de receta propia: con su tipo, «Cantidades del tipo» tiene de dónde sacarlas
      typeId={meal.type?.id ?? (targetMacros ? null : (customRecipeTypeId ?? null))}
      targetMacros={targetMacros}
      recipeId={meal.recipe?.id ?? null}
      wasFixed={meal.is_fixed_recipe}
      ingredients={filterMealIngredients(weekIngredients, { date: date.save(), mealId })}
    />
  );
};

export default MealAmountsCard;
