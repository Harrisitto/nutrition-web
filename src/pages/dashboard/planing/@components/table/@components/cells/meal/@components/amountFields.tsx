import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { useRef, type KeyboardEvent, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import { MealDraft, type MealDraftRow } from "@src/helpers/mealDraft";
import { matchesAmountCommand } from "../@hooks/amountCommands";
import { useUnitLabel, type CustomIngredient } from "@src/services/tanstack/data/ingredients";
import ProductField from "./productField";

interface MealAmountFieldsProps {
  draft: MealDraft;
  onChange: (draft: MealDraft) => void;
  foodOf: (ingredientId: number) => CustomIngredient | null | undefined;
  /** «Añadir alimento», debajo de las cantidades */
  onAdd: () => void;
  /** Código de barras de una fila (MealDraft.key): el selector de productos está en el editor de ingredientes */
  onPickProduct: (key: string) => void;
  /** Sin alimentos */
  emptyText?: string;
  /** Al abrirse, el foco va a la cantidad de esta fila (MealDraft.key) o, si no está o es null, a la primera */
  autoFocusKey?: string | null;
  /** La fila de la cantidad con el foco; null al salir de ella */
  onFocusRow?: (key: string | null) => void;
  /** Teclas que actúan sobre la fila de la cantidad con el foco; sin ellas, las letras no hacen nada */
  commands?: { toggleFood: string; openProduct: string };
}

const linkButtonStyle =
  "flex items-center gap-1 rounded-md px-1 py-1 text-xs font-semibold text-nutrition-green hover:bg-nutrition-green/10";
const rowButtonStyle = "shrink-0 rounded-md p-1 transition-colors";

// Fuera del tabulador, que va de cantidad en cantidad (escribir 0 también quita una línea), y sin quitar el foco al
// pulsar: Enter sigue guardando desde donde se estaba escribiendo
const keepFocus = (e: MouseEvent) => e.preventDefault();

/**
 * Alimentos de una comida con su cantidad editable y su papelera (un adicional sale; una línea de la receta se queda
 * a 0, quitada). Arriba y abajo pasan de una cantidad a otra. No guarda: el borrador lo lleva quien la usa
 */
const MealAmountFields = ({
  draft,
  onChange,
  foodOf,
  onAdd,
  onPickProduct,
  emptyText,
  autoFocusKey,
  onFocusRow,
  commands,
}: MealAmountFieldsProps) => {
  const { t } = useTranslation();
  const unitLabel = useUnitLabel();
  const { rows } = draft;
  const rootRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const focusIndex =
    autoFocusKey === undefined ? -1 : Math.max(0, rows.findIndex((row) => MealDraft.key(row) === autoFocusKey));

  const amountInputs = () => [...(rootRef.current?.querySelectorAll<HTMLInputElement>("[data-amount]") ?? [])];

  /** Quita la fila o recupera la que está quitada. Si con ella se va el foco, pasa a la siguiente o a la anterior */
  const toggleFood = (row: MealDraftRow, index: number) => {
    const hadFocus = !!rootRef.current?.contains(document.activeElement);
    // Pintado ya: el foco se mira y se mueve con la lista nueva
    flushSync(() => onChange(MealDraft.isRemoved(row) ? draft.restore(row) : draft.remove(row)));
    if (!hadFocus || rootRef.current?.contains(document.activeElement)) return;
    const inputs = amountInputs();
    (inputs[Math.min(index, inputs.length - 1)] ?? addRef.current)?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, row: MealDraftRow, index: number) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const inputs = amountInputs();
      const next = inputs[(index + (e.key === "ArrowDown" ? 1 : -1) + inputs.length) % inputs.length];
      next.focus();
      // Con una sola cantidad ya tiene el foco y onFocus no la selecciona
      next.select();
      return;
    }
    if (!commands) return;
    if (matchesAmountCommand(e, commands.toggleFood)) {
      e.preventDefault();
      if (e.repeat) return;
      const input = e.currentTarget;
      toggleFood(row, index);
      if (input.isConnected) input.select();
    } else if (matchesAmountCommand(e, commands.openProduct)) {
      e.preventDefault();
      if (!MealDraft.isRemoved(row)) onPickProduct(MealDraft.key(row));
    }
  };

  return (
    <div ref={rootRef} className="space-y-2">
      {rows.length > 0 ? (
        // Una rejilla para toda la lista (nombre, cantidad, unidad, producto, botón): la columna de la unidad mide lo
        // que la más larga de la lista, hasta 72 px ("Cacito (scoop)" pasa a dos líneas). Las cantidades quedan alineadas y la
        // papelera junto a la unidad, sin el hueco de un ancho fijo
        <ul className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto_auto] gap-x-1 divide-y divide-nutrition-green/10 text-xs text-text-body">
          {rows.map((row, index) => {
            const name = foodOf(row.ingredientId)?.name ?? "-";
            const isRemoved = MealDraft.isRemoved(row);
            return (
              <li key={MealDraft.key(row)} className="col-span-5 grid grid-cols-subgrid items-center py-1">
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
                    data-amount
                    data-shift-info={commands && ""}
                    autoFocus={index === focusIndex}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={row.text}
                    aria-label={t("data:dashboardTable.amountsCard.amountOf", { name })}
                    aria-invalid={!row.isValid}
                    onFocus={(e) => {
                      e.target.select();
                      onFocusRow?.(MealDraft.key(row));
                    }}
                    onBlur={() => onFocusRow?.(null)}
                    onKeyDown={(e) => handleKeyDown(e, row, index)}
                    onChange={(e) => onChange(draft.write(row, e.target.value))}
                    className={`w-16 rounded-md border px-2 py-1 text-right font-semibold tabular-nums text-dark-green outline-none ${
                      isRemoved ? "opacity-60" : ""
                    } ${
                      !row.isValid
                        ? "border-nutrition-red"
                        : "border-nutrition-green/30 focus:border-dark-green"
                    }`}
                  />
                  <span
                    className={`max-w-[4.5rem] break-words leading-tight text-text-muted ${isRemoved ? "opacity-60" : ""}`}
                  >
                    {unitLabel(row.unitId)}
                  </span>
                </label>
                {!isRemoved && (
                  <ProductField
                    product={row.product}
                    name={name}
                    onOpen={() => onPickProduct(MealDraft.key(row))}
                    onRemove={() => onChange(draft.setProduct(row, null))}
                    skipTab
                  />
                )}
                {isRemoved ? (
                      <button
                        type="button"
                        tabIndex={-1}
                        onMouseDown={keepFocus}
                        onClick={() => toggleFood(row, index)}
                        title={t("data:dashboardTable.ingredients.restore")}
                        aria-label={`${t("data:dashboardTable.ingredients.restore")}: ${name}`}
                        // Sin botón de producto, sigue en la última columna
                        className={`${rowButtonStyle} col-start-5 text-dark-green hover:bg-nutrition-green/10`}
                      >
                        <RotateCcw className="size-3.5" aria-hidden />
                      </button>
                    ) : (
                      <button
                        type="button"
                        tabIndex={-1}
                        onMouseDown={keepFocus}
                        onClick={() => toggleFood(row, index)}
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
          ref={addRef}
          type="button"
          autoFocus={autoFocusKey !== undefined && rows.length === 0}
          onClick={onAdd}
          className={linkButtonStyle}
        >
          <Plus className="size-3.5" aria-hidden />
          {t("data:dashboardTable.amountsCard.addFood")}
        </button>
        {/* Las cantidades del tipo, si las que hay son otras */}
        {draft.differsFromRecipe && (
          <button
            type="button"
            title={t("data:dashboardTable.amountsCard.typeAmountsHint")}
            onClick={() => onChange(draft.applyRecipe())}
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
