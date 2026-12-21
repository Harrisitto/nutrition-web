import { Plus, RotateCcw, Trash2 } from "lucide-react";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import type { DraftMealIngredient } from "@src/services/tanstack/data/ingredients";
import { useAmountUnit } from "../../hooks/amountUnit";
import { amountKey, type AmountField } from "../../hooks/mealAmounts";

interface MealAmountFieldsProps {
  fields: AmountField[];
  nameOf: (ingredientId: number) => string;
  onChangeText: (row: DraftMealIngredient, text: string) => void;
  /** «Añadir alimento», debajo de las cantidades */
  onAdd: () => void;
  /** Volver a las cantidades del tipo; solo si las que hay son otras */
  onReset?: () => void;
  /** Papelera de cada alimento: un adicional sale; una línea de la receta se queda a 0 (quitada) */
  onRemove?: (row: DraftMealIngredient) => void;
  /** Vuelve a poner una línea de la receta quitada */
  onRestore?: (row: DraftMealIngredient) => void;
  /** Sin alimentos */
  emptyText?: string;
  /** Al abrirse, el foco va a la primera cantidad */
  focusFirst?: boolean;
}

const linkButtonStyle =
  "flex items-center gap-1 rounded-md px-1 py-1 text-xs font-semibold text-nutrition-green hover:bg-nutrition-green/10";
const rowButtonStyle = "shrink-0 rounded-md p-1 transition-colors";

// Fuera del tabulador, que va de cantidad en cantidad (escribir 0 también quita una línea), y sin quitar el foco al
// pulsar: Enter sigue guardando desde donde se estaba escribiendo
const keepFocus = (e: MouseEvent) => e.preventDefault();

/** Alimentos de una comida con su cantidad editable. No guarda: lo escrito lo lleva quien la usa */
const MealAmountFields = ({
  fields,
  nameOf,
  onChangeText,
  onAdd,
  onReset,
  onRemove,
  onRestore,
  emptyText,
  focusFirst = false,
}: MealAmountFieldsProps) => {
  const { t } = useTranslation();
  const amountUnit = useAmountUnit();

  return (
    <div className="space-y-2">
      {fields.length > 0 ? (
        // Una rejilla para toda la lista (nombre, cantidad, unidad, botón): la columna de la unidad mide lo que la más
        // larga de la lista, hasta 72 px ("Cacito (scoop)" pasa a dos líneas). Las cantidades quedan alineadas y la
        // papelera junto a la unidad, sin el hueco de un ancho fijo
        <ul className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-x-1 divide-y divide-nutrition-green/10 text-xs text-text-body">
          {fields.map(({ row, text, amount }, index) => {
            const name = nameOf(row.ingredientId);
            const unit = amountUnit(row.unitId, name);
            const isRemoved = row.recipeId !== null && amount === 0;
            return (
              <li key={amountKey(row)} className="col-span-4 grid grid-cols-subgrid items-center py-1">
                <span className="flex min-w-0 items-center gap-1.5 pr-2">
                  <span className={`min-w-0 truncate ${isRemoved ? "opacity-60" : ""}`}>{name}</span>
                  {isRemoved && (
                    <span className="shrink-0 text-[10px] font-semibold italic text-nutrition-red">
                      {t("data:dashboardTable.ingredients.recipeLineRemoved")}
                    </span>
                  )}
                  {/* Un alimento añadido no es de la receta: se queda aunque el cliente cambie de receta */}
                  {row.recipeId === null && (
                    <span className="shrink-0 rounded bg-nutrition-green/15 px-1.5 py-0.5 text-[10px] font-semibold text-nutrition-green">
                      {t("data:dashboardTable.amountsCard.added")}
                    </span>
                  )}
                </span>
                <label className="contents">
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
                      isRemoved ? "opacity-60" : ""
                    } ${
                      amount === null
                        ? "border-nutrition-red"
                        : "border-nutrition-green/30 focus:border-dark-green"
                    }`}
                  />
                  <span
                    title={unit.fullName}
                    className={`max-w-[4.5rem] break-words leading-tight text-text-muted ${isRemoved ? "opacity-60" : ""}`}
                  >
                    {unit.label}
                  </span>
                </label>
                {isRemoved
                  ? onRestore && (
                      <button
                        type="button"
                        tabIndex={-1}
                        onMouseDown={keepFocus}
                        onClick={() => onRestore(row)}
                        title={t("data:dashboardTable.ingredients.restore")}
                        aria-label={`${t("data:dashboardTable.ingredients.restore")}: ${name}`}
                        className={`${rowButtonStyle} text-dark-green hover:bg-nutrition-green/10`}
                      >
                        <RotateCcw className="size-3.5" aria-hidden />
                      </button>
                    )
                  : onRemove && (
                      <button
                        type="button"
                        tabIndex={-1}
                        onMouseDown={keepFocus}
                        onClick={() => onRemove(row)}
                        title={t("data:dashboardTable.ingredients.remove")}
                        aria-label={`${t("data:dashboardTable.ingredients.remove")}: ${name}`}
                        className={`${rowButtonStyle} text-nutrition-red hover:bg-nutrition-red/10`}
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                      </button>
                    )}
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
