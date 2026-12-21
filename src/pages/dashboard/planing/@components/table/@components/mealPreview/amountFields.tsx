import { Plus, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  GRAMS_UNIT_ID,
  MILLILITRES_UNIT_ID,
  useUnitLabel,
  type DraftMealIngredient,
} from "@src/services/tanstack/data/ingredients";
import { amountKey, type AmountField } from "../../hooks/mealAmounts";

interface MealAmountFieldsProps {
  fields: AmountField[];
  nameOf: (ingredientId: number) => string;
  onChangeText: (row: DraftMealIngredient, text: string) => void;
  /** «Añadir alimento», debajo de las cantidades */
  onAdd: () => void;
  /** Volver a las cantidades del tipo; solo si las que hay son otras */
  onReset?: () => void;
  /** Sin alimentos */
  emptyText?: string;
  /** Al abrirse, el foco va a la primera cantidad */
  focusFirst?: boolean;
}

const linkButtonStyle =
  "flex items-center gap-1 rounded-md px-1 py-1 text-xs font-semibold text-nutrition-green hover:bg-nutrition-green/10";

/**
 * Unidad que es una pieza del propio alimento: su nombre está en el del alimento (Kiwi, Huevo) o al revés (Pieza de
 * fruta, de Fruta fresca). Esas se escriben "ud."; las medidas (taza, cucharada, loncha...) conservan su nombre
 */
const isPieceOf = (unit: string, food: string) => {
  const unitName = unit.toLocaleLowerCase();
  const foodName = food.toLocaleLowerCase();
  const firstWord = foodName.split(/[\s(]/)[0];
  return !!unitName && (foodName.includes(unitName) || (firstWord.length >= 4 && unitName.includes(firstWord)));
};

/** Alimentos de una comida con su cantidad editable. No guarda: lo escrito lo lleva quien la usa */
const MealAmountFields = ({
  fields,
  nameOf,
  onChangeText,
  onAdd,
  onReset,
  emptyText,
  focusFirst = false,
}: MealAmountFieldsProps) => {
  const { t } = useTranslation();
  const unitLabel = useUnitLabel();

  return (
    <div className="space-y-2">
      {fields.length > 0 ? (
        <ul className="divide-y divide-nutrition-green/10 text-xs text-text-body">
          {fields.map(({ row, text, amount }, index) => {
            const name = nameOf(row.ingredientId);
            const unit = unitLabel(row.unitId);
            const isPiece =
              row.unitId !== GRAMS_UNIT_ID && row.unitId !== MILLILITRES_UNIT_ID && isPieceOf(unit, name);
            return (
              <li key={amountKey(row)} className="flex items-center justify-between gap-3 py-1">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="min-w-0 truncate">{name}</span>
                  {/* Un alimento añadido no es de la receta: se queda aunque el cliente cambie de receta */}
                  {row.recipeId === null && (
                    <span className="shrink-0 rounded bg-nutrition-green/15 px-1.5 py-0.5 text-[10px] font-semibold text-nutrition-green">
                      {t("data:dashboardTable.amountsCard.added")}
                    </span>
                  )}
                </span>
                <label className="flex shrink-0 items-center gap-1">
                  <input
                    autoFocus={focusFirst && index === 0}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={text}
                    aria-label={t("data:dashboardTable.amountsCard.amountOf", { name })}
                    aria-invalid={amount === null}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => onChangeText(row, e.target.value)}
                    className={`w-16 rounded-md border px-2 py-1 text-right font-semibold tabular-nums text-dark-green outline-none ${
                      amount === null
                        ? "border-nutrition-red"
                        : "border-nutrition-green/30 focus:border-dark-green"
                    }`}
                  />
                  {/* Ancho fijo: la cantidad no se mueve con unidades largas ("Cacito (scoop)" pasa a dos líneas) */}
                  <span
                    title={isPiece ? unit : undefined}
                    className="w-[4.5rem] break-words leading-tight text-text-muted"
                  >
                    {isPiece ? t("data:dashboardTable.amountsCard.pieceUnit") : unit}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        !!emptyText && <p className="text-xs text-text-muted">{emptyText}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <button
          type="button"
          autoFocus={focusFirst && fields.length === 0}
          onClick={onAdd}
          className={linkButtonStyle}
        >
          <Plus className="size-3.5" aria-hidden />
          {t("data:dashboardTable.amountsCard.addFood")}
        </button>
        {onReset && (
          <button
            type="button"
            title={t("data:dashboardTable.amountsCard.typeAmountsHint")}
            onClick={onReset}
            className={linkButtonStyle}
          >
            <RotateCcw className="size-3.5" aria-hidden />
            {t("data:dashboardTable.amountsCard.typeAmounts")}
          </button>
        )}
      </div>
    </div>
  );
};

export default MealAmountFields;
