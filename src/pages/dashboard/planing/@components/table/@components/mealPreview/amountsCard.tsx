import { useState, type FormEvent, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import type FromDate from "@src/helpers/dates";
import { Macros } from "@src/helpers/macros";
import {
  filterMealIngredients,
  mealIngredientMacros,
  useFetchMealIngredientsForDate,
  useSaveMealIngredients,
  useUnitLabel,
  type DraftMealIngredient,
  type MealIngredient,
} from "@src/services/tanstack/data/ingredients";
import { useFetchMealMacrosForDateRange } from "@src/services/tanstack/user/macros";
import { useAppSelector } from "@src/store/store";
import { useCardPosition } from "../../hooks/cardPosition";
import IngredientsEditor from "../inputs/ingredientsSelectInput";
import MealMacrosLine from "./macrosLine";

const CARD_WIDTH = 320;

interface MealAmountsCardProps {
  date: FromDate;
  mealId: number;
  /** Receta de la comida, o su tipo si no tiene */
  mealLabel?: string;
  /** Posición de la celda en la ventana */
  anchor: DOMRect;
  onClose: () => void;
}

const rowKey = (row: MealIngredient) => `${row.recipe_id ?? "extra"}-${row.ingredient_id}`;

const initialText = (row: MealIngredient) => String(Math.round(row.amount * 10) / 10);

/** Cantidad escrita, con coma o punto; null si no vale. Una línea de la receta puede ir a 0 (la quita) */
const parseText = (text: string, isRecipeLine: boolean) => {
  if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(text.trim())) return null;
  const value = Number(text.trim().replace(",", "."));
  return value > 0 || isRecipeLine ? value : null;
};

const toDraft = (row: MealIngredient, amount = row.amount): DraftMealIngredient => ({
  recipeId: row.recipe_id,
  ingredientId: row.ingredient_id,
  amount,
  unitId: row.unit_id,
});

const AmountsForm = ({
  date,
  mealId,
  mealLabel,
  anchor,
  onClose,
  ingredients,
}: MealAmountsCardProps & { ingredients: MealIngredient[] }) => {
  const { t } = useTranslation();
  const unitLabel = useUnitLabel();
  const closeKey = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation.exitCell,
  );
  const { mutateAsync: saveIngredients, isPending } = useSaveMealIngredients();
  const { data: weekMacros } = useFetchMealMacrosForDateRange({
    startDate: date.thisMonday(),
    endDate: date.thisSunday(),
  });

  // Las filas con las que se abrió: un refresco de la semana no cambia lo que se está escribiendo
  const [rows] = useState(ingredients);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [isAdding, setIsAdding] = useState(false);

  // Las líneas a 0 son las que se quitaron de la receta: no se ven, pero se guardan con las demás
  const visibleRows = rows.filter((row) => row.recipe_id === null || row.amount > 0);
  const textOf = (row: MealIngredient) => texts[rowKey(row)] ?? initialText(row);
  // Sin tocar, la cantidad guardada y no la redondeada que se enseña
  const amountOf = (row: MealIngredient) =>
    textOf(row) === initialText(row) ? row.amount : parseText(textOf(row), row.recipe_id !== null);

  const isDirty = rows.some((row) => textOf(row) !== initialText(row));
  const isInvalid = rows.some((row) => amountOf(row) === null);
  const draft = rows.map((row) => toDraft(row, amountOf(row) ?? row.amount));

  // Una comida sin receta cuenta los macros de su tipo, que no salen de ninguna fila
  const savedMacros = weekMacros?.find((el) => el.date === date.save() && el.meal_id === mealId);
  const typeMacros =
    savedMacros && rows.every((row) => row.recipe_id === null)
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
    ...rows.flatMap((row) =>
      row.ingredient
        ? [mealIngredientMacros(row.ingredient, amountOf(row) ?? 0, row.unit_id)]
        : [],
    ),
  ]);

  const { ref, style } = useCardPosition(anchor, CARD_WIDTH, visibleRows.length);

  const save = async (changed: DraftMealIngredient[]) => {
    try {
      // Todas las filas, también las que no se ven: los adicionales que falten se borran
      await saveIngredients({
        date,
        mealId,
        ingredients: changed,
        saved: rows.map((row) => toDraft(row)),
      });
    } catch {
      // El aviso lo da la mutación; la ficha sigue abierta para reintentar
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
      onClose();
    }
  };

  if (isAdding) {
    return (
      <div className="contents" onKeyDown={(e) => e.stopPropagation()}>
        <IngredientsEditor
          mealLabel={mealLabel}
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
      {/* Clic fuera: cierra solo si no se pierde nada. preventDefault: el foco se queda en la ficha */}
      <div
        className="fixed inset-0 z-[1100]"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => !isDirty && onClose()}
        onContextMenu={(e) => {
          e.preventDefault();
          if (!isDirty) onClose();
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
            <p className="text-sm font-semibold text-dark-green">
              {t("data:dashboardTable.amountsCard.title")}
            </p>
            {!!mealLabel && <p className="text-[11px] text-text-muted">{mealLabel}</p>}
          </div>
          <MealMacrosLine macros={macros} />

          {visibleRows.length === 0 ? (
            <p className="text-xs text-text-muted">{t("data:dashboardTable.ingredients.empty")}</p>
          ) : (
            <ul className="divide-y divide-nutrition-green/10 text-xs text-text-body">
              {visibleRows.map((row, index) => {
                const name = row.ingredient?.name ?? "-";
                const isRowInvalid = amountOf(row) === null;
                return (
                  <li key={rowKey(row)} className="flex items-center justify-between gap-3 py-1">
                    <span className="min-w-0">
                      {row.recipe_id === null && "+ "}
                      {name}
                    </span>
                    <label className="flex shrink-0 items-center gap-1">
                      <input
                        autoFocus={index === 0}
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        value={textOf(row)}
                        aria-label={t("data:dashboardTable.amountsCard.amountOf", { name })}
                        aria-invalid={isRowInvalid}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) =>
                          setTexts((prev) => ({ ...prev, [rowKey(row)]: e.target.value }))
                        }
                        className={`w-16 rounded-md border px-2 py-1 text-right font-semibold tabular-nums text-dark-green outline-none ${
                          isRowInvalid
                            ? "border-nutrition-red"
                            : "border-nutrition-green/30 focus:border-dark-green"
                        }`}
                      />
                      <span className="min-w-6 text-text-muted">{unitLabel(row.unit_id)}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          <button
            type="button"
            autoFocus={visibleRows.length === 0}
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-1 rounded-md px-1 py-1 text-xs font-semibold text-nutrition-green hover:bg-nutrition-green/10"
          >
            <Plus className="size-3.5" aria-hidden />
            {t("data:dashboardTable.amountsCard.addFood")}
          </button>

          <div className="flex justify-end gap-2">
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
 * comida, no en la receta. Los macros cambian al escribir y no se guarda nada hasta pulsar «Guardar»
 */
const MealAmountsCard = (props: MealAmountsCardProps) => {
  const { date, mealId } = props;
  const { data: weekIngredients } = useFetchMealIngredientsForDate({ date });
  // Hasta tener las filas no se abre: al guardar se sustituyen todos los adicionales
  if (!weekIngredients) return null;
  return (
    <AmountsForm
      {...props}
      ingredients={filterMealIngredients(weekIngredients, { date: date.save(), mealId })}
    />
  );
};

export default MealAmountsCard;
