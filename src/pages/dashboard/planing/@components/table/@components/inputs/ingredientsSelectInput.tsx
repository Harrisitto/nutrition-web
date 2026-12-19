import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { useAppSelector } from "@src/store/store";
import {
  defaultIngredientUnit,
  ingredientGrams,
  ingredientUnit,
  mealIngredientMacros,
  referenceAmount,
  unitAmount,
  useFetchCustomIngredients,
  useUnitLabel,
  type CustomIngredient,
  type DraftMealIngredient,
} from "@src/services/tanstack/data/ingredients";
import { UnitSelect } from "@src/components/shared/recipes/@components/ingredients";
import ModalShell from "./default/portal";
import { draftMacros, parseAmount } from "@src/components/shared/recipes/helpers";
import type { Macros } from "@src/helpers/macros";

// Sin límite la lista del catálogo renderizaría cientos de filas a cada tecla
const MAX_RESULTS = 30;

const normalize = (str: string) =>
  str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const round = (value: number) => Math.round(value * 10) / 10;

// La cantidad se guarda como texto mientras se escribe ("" o "1." son válidos al teclear).
// recipeId: línea de la receta de la comida; null: adicional
type DraftRow = {
  recipeId: number | null;
  ingredientId: number;
  amount: string;
  unitId: number;
  /** Gramos de antes de cambiar de unidad: volver a la primera no arrastra el redondeo */
  grams?: number;
};

const rowKey = (row: Pick<DraftRow, "recipeId" | "ingredientId">) =>
  `${row.recipeId ?? "extra"}-${row.ingredientId}`;

/** Cantidad válida de la fila: un adicional > 0; una línea de la receta >= 0 (0 = quitada) */
const rowAmount = (row: DraftRow) =>
  row.recipeId !== null && row.amount !== "" && Number(row.amount) === 0 ? 0 : parseAmount(row.amount);


const MacrosLine = ({ macros }: { macros: Macros }) => {
  const { t } = useTranslation();
  return (
    <span className="text-[11px] text-text-muted">
      {Math.round(macros.kcal)} {t("data:macronutrients.kcal")} ·{" "}
      {t("data:macronutrients.shortCarbs")} {round(macros.hc)}g ·{" "}
      {t("data:macronutrients.shortProtein")} {round(macros.prot)}g ·{" "}
      {t("data:macronutrients.shortFats")} {round(macros.fat)}g
    </span>
  );
};

const DraftIngredientRow = ({
  row,
  ingredient,
  onChangeAmount,
  onChangeUnit,
  onRemove,
  onRestore,
}: {
  row: DraftRow;
  ingredient?: CustomIngredient;
  onChangeAmount: (amount: string) => void;
  onChangeUnit: (unitId: number) => void;
  onRemove: () => void;
  onRestore: () => void;
}) => {
  const { t } = useTranslation();
  const amount = rowAmount(row);
  // Línea de la receta a 0: quitada, se puede volver a poner
  const isRemovedLine = row.recipeId !== null && amount === 0;

  return (
    <li
      className={`flex items-center gap-3 rounded-lg border border-nutrition-green/20 bg-white-green/40 px-3 py-2 ${
        isRemovedLine ? "opacity-60" : ""
      }`}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold text-dark-green">
          {ingredient?.name ?? "-"}
        </span>
        {isRemovedLine ? (
          <span className="text-[11px] italic text-text-muted">
            {t("data:dashboardTable.ingredients.recipeLineRemoved")}
          </span>
        ) : (
          ingredient &&
          amount !== null && (
            <MacrosLine macros={mealIngredientMacros(ingredient, amount, row.unitId)} />
          )
        )}
      </div>
      <label className="flex shrink-0 items-center gap-1">
        <input
          type="number"
          min={0}
          step="any"
          value={row.amount}
          aria-label={t("data:dashboardTable.ingredients.amount")}
          aria-invalid={amount === null}
          onChange={(e) => onChangeAmount(e.target.value)}
          className={`w-20 rounded-md border px-2 py-1 text-right text-sm text-dark-green outline-none focus:border-dark-green ${
            amount === null ? "border-nutrition-red" : "border-nutrition-green/30"
          }`}
        />
        <UnitSelect ingredient={ingredient} unitId={row.unitId} onChange={onChangeUnit} />
      </label>
      {isRemovedLine ? (
        <button
          type="button"
          onClick={onRestore}
          title={t("data:dashboardTable.ingredients.restore")}
          className="shrink-0 rounded-md p-1 text-dark-green transition-colors hover:bg-nutrition-green/10"
        >
          <RotateCcw className="size-4" aria-hidden />
        </button>
      ) : (
        <button
          type="button"
          onClick={onRemove}
          title={t("data:dashboardTable.ingredients.remove")}
          className="shrink-0 rounded-md p-1 text-nutrition-red transition-colors hover:bg-nutrition-red/10"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      )}
    </li>
  );
};

interface IngredientsEditorProps {
  /** Nombre de la receta, para el título */
  mealLabel?: string;
  /**
   * Filas con las que empieza: los adicionales ("Hecho" los reemplaza por los del borrador) y las
   * líneas de la receta (solo se editan sus cantidades)
   */
  initialIngredients?: DraftMealIngredient[];
  isSaving?: boolean;
  /** "Hecho": el padre guarda tipo, receta y estos ingredientes */
  onDone: (ingredients: DraftMealIngredient[]) => void;
  /** Cerrar sin guardar */
  onClose: () => void;
}

/**
 * Borrador de las filas de una comida (user_planning_meal_ingredients): las líneas de su receta
 * (cantidad editable; quitar = ponerla a 0) y los ingredientes adicionales (se añaden y se quitan).
 * No guarda nada por sí mismo: al pulsar "Hecho" entrega la lista al padre.
 */
const IngredientsEditor = ({
  mealLabel,
  initialIngredients = [],
  isSaving = false,
  onDone,
  onClose,
}: IngredientsEditorProps) => {
  const { t } = useTranslation();
  const closeKey = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation.exitCell,
  );
  const [search, setSearch] = useState("");
  // Empieza con los guardados: "Hecho" sustituye los ingredientes por este borrador,
  // así que empezar vacío los borraría sin avisar
  const [draft, setDraft] = useState<DraftRow[]>(() =>
    initialIngredients.map((el) => ({
      recipeId: el.recipeId,
      ingredientId: el.ingredientId,
      amount: String(el.amount),
      unitId: el.unitId,
    })),
  );

  const catalog = useFetchCustomIngredients();
  const unitLabel = useUnitLabel();

  const catalogById = useMemo(
    () => new Map((catalog.data ?? []).map((el) => [el.id, el])),
    [catalog.data],
  );

  const recipeLines = draft.filter((row) => row.recipeId !== null);
  const extras = draft.filter((row) => row.recipeId === null);
  // Un adicional puede repetir un ingrediente de la receta, pero no otro adicional
  const addedIds = useMemo(
    () => new Set(draft.filter((row) => row.recipeId === null).map((row) => row.ingredientId)),
    [draft],
  );

  const results = useMemo(() => {
    const query = normalize(search.trim());
    const all = catalog.data ?? [];
    const filtered = query
      ? all.filter((el) => normalize(el.name ?? "").includes(query))
      : all;
    return filtered.slice(0, MAX_RESULTS);
  }, [catalog.data, search]);

  // Las líneas a 0 no suman (draftMacros solo cuenta cantidades > 0)
  const totals = useMemo(() => draftMacros(draft, catalogById), [draft, catalogById]);

  const hasInvalidAmount = draft.some((row) => rowAmount(row) === null);

  // Se añade con una ración (1 unidad, o 100 g o ml); luego se ajusta en la lista
  const addIngredient = (ingredient: CustomIngredient) => {
    const unit = defaultIngredientUnit(ingredient);
    if (addedIds.has(ingredient.id) || !unit) return;
    setDraft((prev) => [
      ...prev,
      {
        recipeId: null,
        ingredientId: ingredient.id,
        amount: String(referenceAmount(unit)),
        unitId: unit.unit_id,
      },
    ]);
  };

  const changeRow = (key: string, change: Partial<DraftRow>) =>
    setDraft((prev) => prev.map((row) => (rowKey(row) === key ? { ...row, ...change } : row)));

  // La misma cantidad de alimento en la unidad nueva. Si lo escrito no vale, solo cambia la unidad
  const changeUnit = (row: DraftRow, unitId: number) => {
    const ingredient = catalogById.get(row.ingredientId);
    const amount = rowAmount(row);
    if (!ingredient || amount === null) return changeRow(rowKey(row), { unitId });
    const grams = row.grams ?? ingredientGrams(ingredient, amount, row.unitId);
    const converted = unitAmount(ingredient, grams, unitId) ?? amount;
    changeRow(rowKey(row), { unitId, amount: String(converted), grams });
  };

  // Un adicional sale del borrador; una línea de la receta se queda a 0 (quitada)
  const removeRow = (row: DraftRow) =>
    row.recipeId === null
      ? setDraft((prev) => prev.filter((el) => rowKey(el) !== rowKey(row)))
      : changeRow(rowKey(row), { amount: "0", grams: undefined });

  // Al volver a poner una línea quitada, su cantidad guardada (con su unidad); si ya estaba a 0,
  // una ración de referencia en la unidad actual
  const restoreRow = (row: DraftRow) => {
    const saved = initialIngredients.find(
      (el) => el.recipeId === row.recipeId && el.ingredientId === row.ingredientId,
    );
    const units = catalogById.get(row.ingredientId)?.units ?? [];
    changeRow(rowKey(row), {
      grams: undefined,
      ...(saved && saved.amount > 0
        ? { amount: String(saved.amount), unitId: saved.unitId }
        : { amount: String(referenceAmount(ingredientUnit({ units }, row.unitId))) }),
    });
  };

  const renderRow = (row: DraftRow) => (
    <DraftIngredientRow
      key={rowKey(row)}
      row={row}
      ingredient={catalogById.get(row.ingredientId)}
      onChangeAmount={(amount) => changeRow(rowKey(row), { amount, grams: undefined })}
      onChangeUnit={(unitId) => changeUnit(row, unitId)}
      onRemove={() => removeRow(row)}
      onRestore={() => restoreRow(row)}
    />
  );

  const handleDone = () => {
    if (hasInvalidAmount || isSaving) return;
    onDone(
      draft.map((row) => ({
        recipeId: row.recipeId,
        ingredientId: row.ingredientId,
        amount: rowAmount(row)!,
        unitId: row.unitId,
      })),
    );
  };

  const title = mealLabel
    ? t("data:dashboardTable.ingredients.titleFor", { meal: mealLabel })
    : t("data:dashboardTable.ingredients.title");

  return (
    <ModalShell title={title} onClose={onClose}>
      <div
        className="space-y-4"
        onKeyDown={(e) => {
          if (e.key === closeKey) {
            // Consumida aquí para que la tabla no la procese otra vez
            e.preventDefault();
            onClose();
          }
        }}
      >
        {recipeLines.length > 0 && (
          <section className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
              {t("data:dashboardTable.ingredients.recipeLines")}
            </h4>
            <ul className="max-h-52 space-y-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
              {recipeLines.map(renderRow)}
            </ul>
          </section>
        )}

        <section className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
            {t("data:dashboardTable.ingredients.added")}
          </h4>
          {extras.length === 0 ? (
            <p className="rounded-lg bg-fade-green/10 p-3 text-center text-xs text-text-muted">
              {t("data:dashboardTable.ingredients.empty")}
            </p>
          ) : (
            <ul className="max-h-52 space-y-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
              {extras.map(renderRow)}
            </ul>
          )}
          {draft.length > 0 && (
            <div className="flex justify-end">
              <MacrosLine macros={totals} />
            </div>
          )}
        </section>

        <section className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
            {t("data:dashboardTable.ingredients.add")}
          </h4>
          <input
            autoFocus
            type="text"
            value={search}
            placeholder={t("data:dashboardTable.search")}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-nutrition-green/30 px-3 py-2 text-sm text-dark-green outline-none focus:border-dark-green"
          />
          <ul className="max-h-52 space-y-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
            {catalog.isLoading && (
              <li className="p-2 text-center text-xs text-text-muted">
                {t("system:messages.loading")}
              </li>
            )}
            {!catalog.isLoading && results.length === 0 && (
              <li className="p-2 text-center text-xs text-text-muted">
                {t("data:dashboardTable.ingredients.noResults")}
              </li>
            )}
            {results.map((ingredient) => {
              const isAdded = addedIds.has(ingredient.id);
              const unit = defaultIngredientUnit(ingredient);
              const reference = referenceAmount(unit);
              return (
                <li key={ingredient.id}>
                  <button
                    type="button"
                    onClick={() => addIngredient(ingredient)}
                    disabled={isAdded || !unit}
                    className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors hover:bg-nutrition-green/15 disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent"
                  >
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm text-dark-green">
                        {ingredient.name}{" "}
                        <span className="text-xs text-text-muted">
                          ({reference} {unitLabel(unit?.unit_id)})
                        </span>
                      </span>
                      <MacrosLine macros={mealIngredientMacros(ingredient, reference, unit?.unit_id)} />
                    </div>
                    {!isAdded && (
                      <Plus className="size-4 shrink-0 text-nutrition-green" aria-hidden />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-nutrition-green/30 px-3 py-2 text-xs font-semibold text-dark-green"
          >
            {t("data:dashboardTable.ingredients.back")}
          </button>
          <button
            type="button"
            onClick={handleDone}
            disabled={hasInvalidAmount || isSaving}
            className="rounded-md bg-dark-green px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {isSaving ? t("system:messages.loading") : t("data:dashboardTable.ingredients.done")}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

export default IngredientsEditor;
