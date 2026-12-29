import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { useAppSelector } from "@src/store/store";
import {
  isSelectableIngredient,
  useFetchCustomIngredients,
  type CustomIngredient,
} from "@src/services/tanstack/data/ingredients";
import { UnitSelect } from "@src/components/shared/recipes/@components/ingredients";
import ModalShell from "@src/components/global/ModalShell";
import LeaveWarning from "@src/pages/dashboard/planing/@components/table/@components/inputs/default/leaveWarning";
import { useLeaveGuard } from "@src/pages/dashboard/planing/@components/table/hooks/leaveGuard";
import MealTotals from "../mealTotals";
import ProductField from "../productField";
import ProductPanel from "./productPanel";
import { useMealDraft } from "../../@hooks/mealDraft";
import { MealDraft, type MealDraftRow } from "@src/helpers/mealDraft";
import { normalizeSearch } from "@src/components/shared/recipes/helpers";
import { Food } from "@src/helpers/food";
import type { Macros } from "@src/helpers/macros";
import {
  cancelButtonStyle,
  confirmButtonStyle,
  sectionTitle,
} from "@src/pages/dashboard/planing/@components/shared/styles";

// Sin límite la lista del catálogo renderizaría cientos de filas a cada tecla
const MAX_RESULTS = 30;
// Lo que dura resaltado el alimento recién añadido
const HIGHLIGHT_MS = 1500;

const DraftIngredientRow = ({
  row,
  ingredient,
  isNew,
  isPicking,
  onChangeAmount,
  onChangeUnit,
  onPickProduct,
  onRemoveProduct,
  onRemove,
  onRestore,
  onEnter,
}: {
  row: MealDraftRow;
  ingredient?: CustomIngredient;
  /** Recién añadido: se resalta, baja la lista hasta él y el cursor va a su cantidad */
  isNew: boolean;
  onChangeAmount: (amount: string) => void;
  onChangeUnit: (unitId: number) => void;
  /** Su producto se está eligiendo a la derecha */
  isPicking: boolean;
  /** Abre el selector de productos para la fila o, si ya está, lo cierra */
  onPickProduct: () => void;
  onRemoveProduct: () => void;
  onRemove: () => void;
  onRestore: () => void;
  /** Enter en la cantidad: vuelta al buscador */
  onEnter: () => void;
}) => {
  const { t } = useTranslation();
  const itemRef = useRef<HTMLLIElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Línea de la receta a 0: quitada, se puede volver a poner
  const isRemovedLine = row.recipeId !== null && row.isValid && row.amount === 0;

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
      } ${isPicking ? "!border-dark-green ring-1 ring-dark-green" : ""} ${isRemovedLine ? "opacity-60" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-2">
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
          value={row.text}
          aria-label={t("data:dashboardTable.ingredients.amount")}
          aria-invalid={!row.isValid}
          onChange={(e) => onChangeAmount(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            // Ni la ficha ni la tabla la procesan: solo vuelve al buscador
            e.preventDefault();
            e.stopPropagation();
            onEnter();
          }}
          className={`w-20 shrink-0 rounded-md border px-2 py-1 text-right text-sm text-dark-green outline-none focus:border-dark-green ${
            row.isValid ? "border-nutrition-green/30" : "border-nutrition-red"
          }`}
        />
        {/* Ancho fijo: con una sola unidad sale su nombre, más estrecho que el desplegable */}
        <div className="flex w-24 shrink-0">
          <UnitSelect ingredient={ingredient} unitId={row.unitId} onChange={onChangeUnit} />
        </div>
        {!isRemovedLine && (
          <ProductField
            product={row.product}
            name={ingredient?.name ?? "-"}
            isActive={isPicking}
            onOpen={onPickProduct}
            onRemove={onRemoveProduct}
          />
        )}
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
  /** Objetivo de la comida (useMealGoal): se compara con el total */
  target: Macros | undefined;
  /** El borrador con el que se abre; las líneas de la receta solo cambian de cantidad */
  opened: MealDraft;
  /** Fila (MealDraft.key) cuyo producto se elige nada más abrir */
  initialProductKey?: string;
  isSaving?: boolean;
  /** "Hecho": el borrador de `opened` con lo tocado aquí */
  onDone: (draft: MealDraft) => void;
  /** Cerrar sin guardar */
  onClose: () => void;
}

/**
 * Borrador de las filas de una comida (user_planning_meal_ingredients): las líneas de su receta
 * (cantidad editable; quitar = ponerla a 0) y los ingredientes adicionales (se añaden y se quitan).
 * A la izquierda la comida y su total con la diferencia con el objetivo; a la derecha el buscador de alimentos o,
 * al pulsar el código de barras de una fila, el selector de su producto.
 * No guarda nada por sí mismo: al pulsar "Hecho" entrega el borrador al padre.
 */
const IngredientsEditor = ({
  mealLabel,
  target,
  opened,
  initialProductKey,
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
  // Clave del último añadido, resaltado un momento
  const [newKey, setNewKey] = useState<string | null>(null);
  // Fila cuyo producto se está eligiendo
  const [productKey, setProductKey] = useState(initialProductKey ?? null);

  useEffect(() => {
    if (newKey === null) return;
    const timeout = setTimeout(() => setNewKey(null), HIGHLIGHT_MS);
    return () => clearTimeout(timeout);
  }, [newKey]);

  const catalog = useFetchCustomIngredients();

  const catalogById = useMemo(
    () => new Map((catalog.data ?? []).map((el) => [el.id, el])),
    [catalog.data],
  );

  const foodOf = (id: number) => catalogById.get(id);
  // Sobre las filas con las que se abre: «Reponer» vuelve a ellas y los cambios se cuentan desde ellas
  const [draft, setDraft] = useMealDraft(opened.rows, { foodOf });

  const recipeLines = draft.rows.filter((row) => row.recipeId !== null);
  const extras = draft.rows.filter((row) => row.recipeId === null);
  // Un adicional puede repetir un ingrediente de la receta, pero no otro adicional
  const addedIds = new Set(extras.map((row) => row.ingredientId));

  const results = useMemo(() => {
    const query = normalizeSearch(search.trim());
    const all = (catalog.data ?? []).filter(isSelectableIngredient);
    const filtered = query
      ? all.filter((el) => normalizeSearch(el.name ?? "").includes(query))
      : all;
    return filtered.slice(0, MAX_RESULTS);
  }, [catalog.data, search]);

  // También con la línea a 0: al escribir «0.5» pasa por 0, y cerrar el selector llevaría el foco al buscador a mitad
  // de la cantidad. La papelera sí lo cierra (onRemove)
  const productRow = draft.rows.find((row) => MealDraft.key(row) === productKey);

  // Con cambios, cerrar con Esc o con el clic fuera avisa: se perdería lo escrito
  const leave = useLeaveGuard(draft.isDirty, onClose);

  // Se añade con su cantidad de partida (Food.serving) y luego se ajusta en la lista
  const addIngredient = (ingredient: CustomIngredient) => {
    const serving = new Food(ingredient).serving;
    if (addedIds.has(ingredient.id) || !serving) return;
    const row = { recipeId: null, ingredientId: ingredient.id, product: null, ...serving };
    setDraft(draft.add(row));
    setNewKey(MealDraft.key(row));
  };

  // Enter en el buscador: el primero de la lista que se pueda añadir
  const addFirstResult = () => {
    const first = results.find((el) => !addedIds.has(el.id) && new Food(el).serving);
    if (first) addIngredient(first);
  };

  const backToSearch = () => {
    // Con el selector de productos abierto se cierra: el buscador coge el foco al volver
    setProductKey(null);
    searchRef.current?.focus();
    searchRef.current?.select();
  };

  const renderRow = (row: MealDraftRow) => (
    <DraftIngredientRow
      key={MealDraft.key(row)}
      row={row}
      ingredient={catalogById.get(row.ingredientId)}
      isNew={MealDraft.key(row) === newKey}
      onChangeAmount={(text) => setDraft(draft.write(row, text))}
      onChangeUnit={(unitId) => setDraft(draft.setUnit(row, unitId))}
      isPicking={row === productRow}
      onPickProduct={() => setProductKey(row === productRow ? null : MealDraft.key(row))}
      onRemoveProduct={() => setDraft(draft.setProduct(row, null))}
      onRemove={() => {
        setDraft(draft.remove(row));
        // Si vuelve (reponer o añadir), sin el selector abierto
        if (row === productRow) setProductKey(null);
      }}
      onRestore={() => setDraft(draft.restore(row))}
      onEnter={backToSearch}
    />
  );

  const handleDone = () => {
    if (draft.isValid && !isSaving) onDone(opened.take(draft));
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
            <MealTotals
              total={draft.macros(target)}
              target={target}
              showDifference={opened.take(draft).isModified}
              framed
            />
          </div>

          {productRow ? (
            <ProductPanel
              // El nombre es lo primero que se busca: si llega después (catálogo sin cargar), se empieza de nuevo
              key={`${productKey}-${foodOf(productRow.ingredientId)?.name}`}
              name={foodOf(productRow.ingredientId)?.name ?? ""}
              onPick={(product) => {
                setDraft(draft.setProduct(productRow, product));
                setProductKey(null);
              }}
              onClose={() => setProductKey(null)}
            />
          ) : (
            // Buscador de alimentos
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
                  const serving = new Food(ingredient).serving;
                  return (
                    <li key={ingredient.id}>
                      <button
                        type="button"
                        onClick={() => addIngredient(ingredient)}
                        disabled={isAdded || !serving}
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
          )}
        </div>

        {leave.isAsking && <LeaveWarning onStay={leave.stay} onLeave={onClose} />}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={cancelButtonStyle}
          >
            {t("data:dashboardTable.ingredients.back")}
          </button>
          <button
            type="button"
            onClick={handleDone}
            disabled={!draft.isValid || isSaving}
            className={confirmButtonStyle}
          >
            {isSaving ? t("system:messages.loading") : t("data:dashboardTable.ingredients.done")}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

export default IngredientsEditor;
