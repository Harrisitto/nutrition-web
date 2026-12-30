import { useState, type FormEvent, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Lock, LockOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Macros } from "@src/helpers/macros";
import { trapTab } from "@src/helpers/focus";
import { MealDraft } from "@src/helpers/mealDraft";
import type PlannedMeal from "@src/helpers/plannedMeal";
import { useCustomRecipeTypeId } from "@src/services/tanstack/data/catalogIds";
import {
  toDraftIngredient,
  type MealIngredient,
} from "@src/services/tanstack/data/ingredients";
import { useFetchMealMacrosForDateRange } from "@src/services/tanstack/user/macros";
import { useFetchMealRecipeLines } from "@src/services/tanstack/user/meals";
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
import AmountsLegend from "./amountsLegend";
import { MoreInfoHint } from "../../../keyList";
import { matchesAmountCommand } from "../@hooks/amountCommands";
import { useTableActions } from "../../../../context/actions";
import type { MealCell } from "../data";

// Caben la fila del total con la diferencia y, en cada alimento, el nombre junto a la columna fija de la unidad
const CARD_WIDTH = 384;

interface MealAmountsCardProps {
  cell: MealCell;
  /** Posición de la celda en la ventana */
  anchor: DOMRect;
  onClose: () => void;
}

const AmountsForm = ({
  cell,
  anchor,
  onClose,
  meal,
  ingredients,
  typeId,
}: MealAmountsCardProps & {
  meal: PlannedMeal;
  ingredients: MealIngredient[];
  /** Tipo más cercano a la pauta («Receta propia» sin pauta); null si ninguno lo está */
  typeId: number | null;
}) => {
  const { t } = useTranslation();
  const actions = useTableActions();
  const closeKey = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation.exitCell,
  );
  const commands = useAppSelector((state) => state.config.keyboardCommands.amountsCard);
  const { mealId, day: date } = cell;
  // recipeId null: comida sin receta, no hay nada que fijar. mealLabel: la receta ("Comida libre" si no tiene)
  const { recipeId, isFixed: wasFixed, prescribed: targetMacros, recipeName: mealLabel } = meal;
  const [isPending, setIsPending] = useState(false);
  const { data: weekMacros } = useFetchMealMacrosForDateRange({
    startDate: date.thisMonday(),
    endDate: date.thisSunday(),
  });

  const [isFixed, setIsFixed] = useState(wasFixed);
  // Editor de ingredientes abierto, con el selector de producto de una fila si viene su clave; null: cerrado
  const [editor, setEditor] = useState<{ productKey?: string } | null>(null);

  // Última cantidad con el foco: al volver del editor de ingredientes se sigue en ella
  const [focus, setFocus] = useState<{ key: string | null; isActive: boolean }>({ key: null, isActive: false });
  const focusRow = (key: string | null) =>
    setFocus((prev) => (key === null ? { ...prev, isActive: false } : { key, isActive: true }));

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
    setIsPending(true);
    const saved = await cell.saveAmounts(
      {
        isFixed,
        // Todas las filas, también las que no se ven: los adicionales que falten se borran
        changes: changed.isDirty ? { ingredients: changed.toSave(), saved: [...changed.base] } : undefined,
      },
      actions,
    );
    setIsPending(false);
    // Si algo falla la ficha sigue abierta, para reintentar
    if (saved) onClose();
  };

  // Con el aviso de cambios o mientras se guarda, las teclas de la ficha no hacen nada
  const isBlocked = leave.isAsking || isPending;
  const focusedRow = focus.isActive ? draft.rows.find((row) => MealDraft.key(row) === focus.key) : undefined;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.isValid || isPending) return;
    if (isDirty) save(draft);
    else onClose();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    // Las teclas no llegan a la navegación de la tabla. Mayús sí sale: la oye useShiftHeld, en window
    if (e.key !== "Shift") e.stopPropagation();
    if (e.key === closeKey || e.key === "Escape") {
      e.preventDefault();
      // Con el aviso abierto, Escape solo lo quita
      if (leave.isAsking) leave.stay();
      else leave.requestClose();
      return;
    }
    trapTab(e, ref.current);
    // Las de una fila ya las ha atendido MealAmountFields
    if (e.defaultPrevented) return;
    const command = Object.values(commands).find((key) => matchesAmountCommand(e, key));
    if (command === undefined) return;
    // Aunque ahora no haga nada, no se escribe en la cantidad
    e.preventDefault();
    if (isBlocked || e.repeat) return;
    if (command === commands.addFood) setEditor({});
    else if (command === commands.toggleFixed && recipeId !== null) setIsFixed((prev) => !prev);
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
        // Con foco propio: tras pulsar su texto, Esc sigue pasando por el aviso de la ficha y no llega a la tabla
        tabIndex={-1}
        aria-label={t("data:dashboardTable.amountsCard.title")}
        style={style}
        className="fixed z-[1100] max-h-[calc(100vh-16px)] overflow-y-auto rounded-xl border border-nutrition-green/30 bg-white-green p-3 shadow-xl outline-none"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-2">
          <div>
            <p className="text-sm font-bold text-dark-green">{mealLabel}</p>
            <div className="flex items-center justify-between gap-2 text-[11px] text-text-muted">
              <p>{t("data:dashboardTable.amountsCard.title")}</p>
              <MoreInfoHint />
            </div>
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
            autoFocusKey={focus.key}
            onFocusRow={focusRow}
            commands={isBlocked ? undefined : commands}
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
      {!isBlocked && (
        <AmountsLegend
          card={style}
          row={focusedRow}
          hasManyRows={draft.rows.length > 1}
          canSave={draft.isValid}
          isFixed={recipeId === null ? null : isFixed}
        />
      )}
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
  const { meal } = props.cell;
  const customRecipeTypeId = useCustomRecipeTypeId();
  // Hasta tener las filas no se abre: al guardar se sustituyen todos los adicionales
  if (!meal?.ingredients) return null;
  return (
    <AmountsForm
      {...props}
      meal={meal}
      // Sin pauta ni tipo es de receta propia: con su tipo (sin macros), «Cantidades del tipo» vuelve a las de partida
      typeId={savedMealTypeId(meal, customRecipeTypeId ?? null)}
      ingredients={meal.ingredients}
    />
  );
};

export default MealAmountsCard;
