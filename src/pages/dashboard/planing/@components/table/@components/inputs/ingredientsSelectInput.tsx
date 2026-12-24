import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { useAppSelector } from "@src/store/store";
import {
  defaultIngredientUnit,
  GRAMS_UNIT_ID,
  ingredientGrams,
  ingredientUnit,
  isSelectableIngredient,
  referenceAmount,
  unitAmount,
  useFetchCustomIngredients,
  type CustomIngredient,
  type DraftMealIngredient,
} from "@src/services/tanstack/data/ingredients";
import { useFetchRecipeType } from "@src/services/tanstack/data/recipeTypes";
import { UnitSelect } from "@src/components/shared/recipes/@components/ingredients";
import ModalShell from "./default/portal";
import LeaveWarning from "./default/leaveWarning";
import { useLeaveGuard } from "../../hooks/leaveGuard";
import MealTotals from "../mealPreview/mealTotals";
import { toTypeAmounts } from "../../hooks/mealAmounts";
import type { MealRecipeLine } from "@src/services/tanstack/user/meals";
import { draftMacros, parseAmount } from "@src/components/shared/recipes/helpers";
import { Macros } from "@src/helpers/macros";

// Sin límite la lista del catálogo renderizaría cientos de filas a cada tecla
const MAX_RESULTS = 30;
// Lo que dura resaltado el alimento recién añadido
const HIGHLIGHT_MS = 1500;

const normalize = (str: string) =>
  str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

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

const sectionTitle = "text-xs font-semibold uppercase tracking-wide text-text-muted";

const DraftIngredientRow = ({
  row,
  ingredient,
  isNew,
  onChangeAmount,
  onChangeUnit,
  onRemove,
  onRestore,
  onEnter,
}: {
  row: DraftRow;
  ingredient?: CustomIngredient;
  /** Recién añadido: se resalta, baja la lista hasta él y el cursor va a su cantidad */
  isNew: boolean;
  onChangeAmount: (amount: string) => void;
  onChangeUnit: (unitId: number) => void;
  onRemove: () => void;
  onRestore: () => void;
  /** Enter en la cantidad: vuelta al buscador */
  onEnter: () => void;
}) => {
  const { t } = useTranslation();
  const itemRef = useRef<HTMLLIElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const amount = rowAmount(row);
  // Línea de la receta a 0: quitada, se puede volver a poner
  const isRemovedLine = row.recipeId !== null && amount === 0;

  useEffect(() => {
    if (!isNew) return;
    itemRef.current?.scrollIntoView({ block: "nearest" });
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [isNew]);

  return (
    <li
      ref={itemRef}
      className={`rounded-lg border px-3 py-2 transition-colors duration-700 ${
        isNew ? "border-nutrition-green bg-nutrition-green/20" : "border-nutrition-green/20 bg-white-green/40"
      } ${isRemovedLine ? "opacity-60" : ""}`}
    >
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold text-dark-green">
            {ingredient?.name ?? "-"}
          </span>
          {isRemovedLine && (
            <span className="text-[11px] font-semibold italic text-nutrition-red">
              {t("data:dashboardTable.ingredients.recipeLineRemoved")}
            </span>
          )}
        </div>
        <input
          ref={inputRef}
          type="number"
          min={0}
          step="any"
          value={row.amount}
          aria-label={t("data:dashboardTable.ingredients.amount")}
          aria-invalid={amount === null}
          onChange={(e) => onChangeAmount(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            // Ni la ficha ni la tabla la procesan: solo vuelve al buscador
            e.preventDefault();
            e.stopPropagation();
            onEnter();
          }}
          className={`w-20 shrink-0 rounded-md border px-2 py-1 text-right text-sm text-dark-green outline-none focus:border-dark-green ${
            amount === null ? "border-nutrition-red" : "border-nutrition-green/30"
          }`}
        />
        {/* Ancho fijo: con una sola unidad sale su nombre, más estrecho que el desplegable */}
        <div className="flex w-24 shrink-0">
          <UnitSelect ingredient={ingredient} unitId={row.unitId} onChange={onChangeUnit} />
        </div>
        {isRemovedLine ? (
          <button
            type="button"
            onClick={onRestore}
            title={t("data:dashboardTable.ingredients.restore")}
            aria-label={t("data:dashboardTable.ingredients.restore")}
            className="shrink-0 rounded-md p-1 text-dark-green transition-colors hover:bg-nutrition-green/10"
          >
            <RotateCcw className="size-4" aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            onClick={onRemove}
            title={t("data:dashboardTable.ingredients.remove")}
            aria-label={t("data:dashboardTable.ingredients.remove")}
            className="shrink-0 rounded-md p-1 text-nutrition-red transition-colors hover:bg-nutrition-red/10"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </li>
  );
};

interface IngredientsEditorProps {
  /** Nombre de la receta, para el título */
  mealLabel?: string;
  /** Tipo de la comida: su objetivo se compara con el total */
  typeId: number;
  /** Cantidades de la receta en ese tipo: dicen si hay gramos cambiados a mano */
  typeLines?: MealRecipeLine[];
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
 * A la izquierda la comida y su total con la diferencia con el tipo; a la derecha el buscador.
 * No guarda nada por sí mismo: al pulsar "Hecho" entrega la lista al padre.
 */
const IngredientsEditor = ({
  mealLabel,
  typeId,
  typeLines,
  initialIngredients = [],
  isSaving = false,
  onDone,
  onClose,
}: IngredientsEditorProps) => {
  const { t } = useTranslation();
  const closeKey = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation.exitCell,
  );
  const searchRef = useRef<HTMLInputElement>(null);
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
  // Clave del último añadido, resaltado un momento
  const [newKey, setNewKey] = useState<string | null>(null);

  useEffect(() => {
    if (newKey === null) return;
    const timeout = setTimeout(() => setNewKey(null), HIGHLIGHT_MS);
    return () => clearTimeout(timeout);
  }, [newKey]);

  const catalog = useFetchCustomIngredients();
  const { data: type } = useFetchRecipeType(typeId);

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
    const all = (catalog.data ?? []).filter(isSelectableIngredient);
    const filtered = query
      ? all.filter((el) => normalize(el.name ?? "").includes(query))
      : all;
    return filtered.slice(0, MAX_RESULTS);
  }, [catalog.data, search]);

  const target = useMemo(
    () =>
      type
        ? Macros.from({ prot: type.prot ?? 0, fat: type.fat ?? 0, hc: type.hc ?? 0, kcal: type.kcal })
        : undefined,
    [type],
  );
  // Las líneas a 0 no suman (draftMacros solo cuenta cantidades > 0). Sin receta, la comida cuenta
  // los macros de su tipo, como en la ficha de cantidades
  const totals = useMemo(() => {
    const rows = draftMacros(draft, catalogById);
    return recipeLines.length === 0 && target ? rows.add(target) : rows;
  }, [draft, catalogById, recipeLines.length, target]);

  const hasInvalidAmount = draft.some((row) => rowAmount(row) === null);
  // Con cambios, cerrar con Esc o con el clic fuera avisa: se perdería lo escrito
  const isDirty =
    draft.length !== initialIngredients.length ||
    draft.some((row, i) => {
      const el = initialIngredients[i];
      return (
        el.recipeId !== row.recipeId ||
        el.ingredientId !== row.ingredientId ||
        el.unitId !== row.unitId ||
        String(el.amount) !== row.amount
      );
    });
  const leave = useLeaveGuard(isDirty, onClose);

  // La diferencia con el tipo sale cuando la comida no es la receta tal cual: gramos cambiados o alimentos añadidos
  const isModified =
    extras.length > 0 ||
    toTypeAmounts(
      recipeLines.map((row) => ({ ...row, amount: rowAmount(row) ?? 0 })),
      typeLines,
      (id) => catalogById.get(id),
    ) !== null;

  // Se añade en gramos, los de una ración (1 unidad o 100 g o ml), y luego se ajusta en la lista. Un alimento sin
  // gramos va en su unidad de referencia
  const addIngredient = (ingredient: CustomIngredient) => {
    const unit = defaultIngredientUnit(ingredient);
    if (addedIds.has(ingredient.id) || !unit) return;
    const reference = referenceAmount(unit);
    const grams = ingredient.units.some((el) => el.unit_id === GRAMS_UNIT_ID)
      ? unitAmount(ingredient, ingredientGrams(ingredient, reference, unit.unit_id), GRAMS_UNIT_ID)
      : undefined;
    const row: DraftRow =
      grams !== undefined && grams > 0
        ? { recipeId: null, ingredientId: ingredient.id, amount: String(grams), unitId: GRAMS_UNIT_ID }
        : { recipeId: null, ingredientId: ingredient.id, amount: String(reference), unitId: unit.unit_id };
    setDraft((prev) => [...prev, row]);
    setNewKey(rowKey(row));
  };

  // Enter en el buscador: el primero de la lista que se pueda añadir
  const addFirstResult = () => {
    const first = results.find((el) => !addedIds.has(el.id) && defaultIngredientUnit(el));
    if (first) addIngredient(first);
  };

  const backToSearch = () => {
    searchRef.current?.focus();
    searchRef.current?.select();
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
      isNew={rowKey(row) === newKey}
      onChangeAmount={(amount) => changeRow(rowKey(row), { amount, grams: undefined })}
      onChangeUnit={(unitId) => changeUnit(row, unitId)}
      onRemove={() => removeRow(row)}
      onRestore={() => restoreRow(row)}
      onEnter={backToSearch}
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
    <ModalShell title={title} onClose={leave.requestClose} wide>
      <div
        className="space-y-4"
        onKeyDown={(e) => {
          if (e.key === closeKey || e.key === "Escape") {
            // Consumida aquí para que la tabla no la procese otra vez. Con el aviso abierto, solo lo quita
            e.preventDefault();
            if (leave.isAsking) leave.stay();
            else leave.requestClose();
          }
        }}
      >
        <div className="grid gap-4 md:h-[62vh] md:grid-cols-2">
          {/* La comida: receta, añadidos y total */}
          <div className="flex min-h-0 flex-col gap-3">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1 [scrollbar-width:thin]">
              {recipeLines.length > 0 && (
                <section className="space-y-2">
                  <h4 className={sectionTitle}>{t("data:dashboardTable.ingredients.recipeLines")}</h4>
                  <ul className="space-y-1.5">{recipeLines.map(renderRow)}</ul>
                </section>
              )}
              <section className="space-y-2">
                <h4 className={sectionTitle}>{t("data:dashboardTable.ingredients.added")}</h4>
                {extras.length === 0 ? (
                  <p className="rounded-lg bg-fade-green/10 p-3 text-center text-xs text-text-muted">
                    {t("data:dashboardTable.ingredients.empty")}
                  </p>
                ) : (
                  <ul className="space-y-1.5">{extras.map(renderRow)}</ul>
                )}
              </section>
            </div>
            <MealTotals total={totals} target={target} showDifference={isModified} framed />
          </div>

          {/* Buscador */}
          <section className="flex min-h-0 flex-col gap-2">
            <h4 className={sectionTitle}>{t("data:dashboardTable.ingredients.add")}</h4>
            <input
              ref={searchRef}
              autoFocus
              type="text"
              value={search}
              placeholder={t("data:dashboardTable.ingredients.searchHint")}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                e.stopPropagation();
                addFirstResult();
              }}
              className="w-full rounded-lg border border-nutrition-green/30 px-3 py-2 text-sm text-dark-green outline-none focus:border-dark-green"
            />
            <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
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
                return (
                  <li key={ingredient.id}>
                    <button
                      type="button"
                      onClick={() => addIngredient(ingredient)}
                      disabled={isAdded || !unit}
                      className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors hover:bg-nutrition-green/15 disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent"
                    >
                      <span className="min-w-0 flex-1 truncate text-sm text-dark-green">
                        {ingredient.name}{" "}
                        {ingredient.kcal !== null && (
                          <span className="text-xs text-text-muted">
                            {Math.round(ingredient.kcal)} {t("data:macronutrients.kcal")}/100 g
                          </span>
                        )}
                      </span>
                      {!isAdded && (
                        <Plus className="size-4 shrink-0 text-nutrition-green" aria-hidden />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {leave.isAsking && <LeaveWarning onStay={leave.stay} onLeave={onClose} />}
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
