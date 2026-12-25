import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type UIEvent,
} from "react";
import { useTranslation } from "react-i18next";
import { Lock, Shuffle } from "lucide-react";
import type FromDate from "@src/helpers/dates";
import { useFetchMeals } from "@src/services/tanstack/data/meals";
import {
  useFetchMealRecipe,
  useFetchRecipesIngredientsForType,
  useFetchTopRecipesForUser,
} from "@src/services/tanstack/data/recipes";
import {
  useFetchCustomIngredients,
  type DraftMealIngredient,
} from "@src/services/tanstack/data/ingredients";
import { useFetchCustomRecipesForType } from "@src/services/tanstack/user/customRecipes";
import { useFetchMealRecipeLines, useFetchMealRecipePreview } from "@src/services/tanstack/user/meals";
import InputComponent from "@src/components/input";
import { draftMacros } from "@src/components/shared/recipes/helpers";
import { useAppSelector } from "@src/store/store";
import { InDietBadge } from "@src/components/shared/diet/dietBadges";
import { useFetchClientDietRows } from "@src/services/tanstack/user/diet";
import { isPendingRequest } from "@src/services/tanstack/data/diets";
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
import { useTypeLines } from "../../hooks/typeLines";
import MealAmountFields from "../mealPreview/amountFields";
import RecipeSheet from "../mealPreview/recipeSheet";
import ModalShell from "./default/portal";
import LeaveWarning from "./default/leaveWarning";
import { useLeaveGuard } from "../../hooks/leaveGuard";
import { useMealGoal } from "../../hooks/mealGoal";
import IngredientsEditor from "./ingredientsSelectInput";
import type { Macros } from "@src/helpers/macros";
import { useCustomRecipeTypeId } from "@src/services/tanstack/data/catalogIds";

const NO_RECIPE_ID = -1;
const RECIPE_COMMENT_MAX_LENGTH = 200;

const paneStyle = "h-[56vh] overflow-y-auto rounded-lg border border-nutrition-green/20 [scrollbar-width:thin]";
const secondaryButtonStyle =
  "rounded-md border border-nutrition-green/30 px-3 py-2 text-xs font-semibold text-dark-green transition-colors hover:bg-nutrition-green/10 disabled:opacity-50";
const primaryButtonStyle =
  "rounded-md bg-dark-green px-3 py-2 text-xs font-semibold text-white-green disabled:opacity-50";

interface RecipeOption {
  id: number;
  name: string;
  url?: string | null;
  /** Dueño de la receta propia (cliente o nutricionista) */
  ownerId?: string;
  /** En la dieta del cliente para esta comida: sale primero y marcada */
  inDiet?: boolean;
}

/** Ingredientes de la comida cambiados a mano */
export type MealIngredientChanges = {
  ingredients: DraftMealIngredient[];
  /** Los que tendría sin tocarlos: de las líneas de la receta solo se guardan las que cambian */
  saved: DraftMealIngredient[];
};

interface RecipeSelectEditorProps {
  /** Tipo que se planifica; null = solo `targetMacros` (la comida no tiene un tipo cercano) */
  typeId: number | null;
  /** Comida que se planifica: primero las recetas de la dieta del cliente para ella */
  mealId: number;
  /** Macros pautadas en la comida; null = se planifica `typeId`: las recetas se escalan a sus macros */
  targetMacros: Macros | null;
  date: FromDate;
  /** Receta que ya tiene la comida con este tipo: la primera de la lista */
  current: { id: number; name: string; isFixed: boolean } | null;
  /** Filas guardadas de la comida: líneas de su receta y adicionales */
  savedIngredients: DraftMealIngredient[];
  comment: string;
  onChangeComment: (comment: string) => void;
  /** El comentario no es el guardado: cuenta como cambio al cerrar */
  hasCommentChanges?: boolean;
  /**
   * recipeId null: sin receta, la elige la base de datos. `changes` solo si se han tocado los ingredientes.
   * Guarda y cierra el editor; si falla, sigue abierto
   */
  onSave: (
    recipeId: number | null,
    isFixed: boolean,
    changes?: MealIngredientChanges,
  ) => Promise<unknown>;
  /** Quitar la comida; sin ella no hay nada que quitar */
  onClear?: () => void;
  onChangeType: () => void;
  onClose: () => void;
}

/**
 * Recetas de un tipo: la lista a la izquierda y la ficha de la seleccionada a la derecha, con las cantidades que
 * le saldrían al cliente, editables para ese día. Ni seleccionar ni escribir guarda: se guarda todo abajo, fijando
 * la receta o dejando que el cliente la cambie
 */
const RecipeSelectEditor = ({
  typeId,
  mealId,
  targetMacros,
  date,
  current,
  savedIngredients,
  comment,
  onChangeComment,
  hasCommentChanges = false,
  onSave,
  onClear,
  onChangeType,
  onClose,
}: RecipeSelectEditorProps) => {
  const { t } = useTranslation();
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const { saveData: saveKey, exitCell: closeKey } = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation,
  );
  // Se abre con lo elegido en la configuración de la tabla; el toggle solo cambia este selector
  const defaultShowCustom = useAppSelector(
    (state) => state.config.defaults.displayDefaultNutritionistRecipes,
  );
  const [showCustomSetting, setShowCustom] = useState(defaultShowCustom);
  // «Receta propia» (macros a cero) no tiene recetas del catálogo que escalen: solo se ofrecen las propias,
  // todas, con sus cantidades de partida
  const isCustomRecipeType = typeId === useCustomRecipeTypeId();
  const showCustom = isCustomRecipeType || showCustomSetting;

  const [search, setSearch] = useState("");
  // Se abre en lo que ya tiene: guardar sin tocar nada no cambia la comida
  const initialId = current?.isFixed ? current.id : NO_RECIPE_ID;
  // null: la primera de la lista
  const [selectedId, setSelectedId] = useState<number | null>(initialId);
  // Lo cambiado a mano, que se guarda con la comida. Las líneas van por receta; los adicionales son de la comida
  // y siguen al mirar otra receta
  const [texts, setTexts] = useState<AmountTexts>({});
  // Abierta, la preparación sigue abierta al pasar de una receta a otra
  const [showSteps, setShowSteps] = useState(false);
  const [lineDrafts, setLineDrafts] = useState<Record<number, DraftMealIngredient[]>>({});
  const [extrasDraft, setExtrasDraft] = useState<DraftMealIngredient[] | null>(null);
  const [isEditingIngredients, setIsEditingIngredients] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // Receta (id de la opción) en la que se ha pedido soltar la fijada y se está confirmando; al elegir otra se va
  const [confirmFor, setConfirmFor] = useState<number | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const { type, target, rpcTypeId } = useMealGoal({ typeId, macros: targetMacros });
  const { data: mealSlots } = useFetchMeals({ onlyVisible: false });
  const goalName = typeId === null ? t("data:dashboardTable.currentMacros") : type?.name;
  const title = [mealSlots?.find((slot) => slot.id === mealId)?.name, goalName]
    .filter(Boolean)
    .join(" · ");

  // Receta que saldría sin elegir ninguna. Con una sin fijar es la misma: guardar no la cambia
  const keepsCurrent = current !== null && !current.isFixed;
  const preview = useFetchMealRecipePreview({ date, mealId, typeId: rpcTypeId, enabled: !keepsCurrent });
  const previewId = keepsCurrent ? current.id : (preview.data ?? null);
  const { data: previewRecipe } = useFetchMealRecipe({ recipeId: previewId });

  // Solo se pide la lista visible: catálogo o recetas propias, las dos solo con las recetas que se
  // pueden escalar: las del catálogo, al objetivo de la comida (o al tipo que se planifica); las
  // propias, filtradas por el tipo (su RPC no recibe macros). Sin tipo cercano, o en «Receta propia»: todas las
  // propias (typeId null)
  const topRecipes = useFetchTopRecipesForUser({ typeId, mealId, macros: targetMacros, enabled: !showCustom });
  const customRecipesForType = useFetchCustomRecipesForType({
    typeId: isCustomRecipeType ? null : typeId,
    enabled: showCustom,
  });
  const { fetchNextPage, hasNextPage, isFetching, isFetchingNextPage } = showCustom
    ? customRecipesForType
    : topRecipes;
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Ids de cada página cargada: una query de alimentos por página
  const recipeIdPages = useMemo(
    () =>
      (showCustom ? customRecipesForType.data?.pages : topRecipes.data?.pages)?.map((page) =>
        page.map((recipe) => recipe.id),
      ) ?? [],
    [showCustom, customRecipesForType.data, topRecipes.data],
  );
  // Cantidades del objetivo (o del tipo) de la comida, las que se copian al elegir la receta
  const listLines = useFetchRecipesIngredientsForType({
    typeId,
    macros: targetMacros,
    recipeIdPages,
    source: showCustom ? "custom" : "catalog",
  });

  const { data: catalog } = useFetchCustomIngredients();
  const catalogById = useMemo(() => new Map(catalog?.map((el) => [el.id, el])), [catalog]);

  // Recetas propias de la dieta del cliente en esta comida: su RPC no dice in_diet, sale de las filas de la dieta
  // (las mismas que ve la ficha de dieta, ya en cache). Solo marca, no reordena
  const dietRows = useFetchClientDietRows();
  const customInDiet = useMemo(
    () =>
      new Set(
        (dietRows.data ?? [])
          .filter((row) => row.mealId === mealId && !isPendingRequest(row))
          .map((row) => row.recipeId),
      ),
    [dietRows.data, mealId],
  );

  const options = useMemo<RecipeOption[]>(() => {
    const recipes: RecipeOption[] = showCustom
      ? (customRecipesForType.data?.pages.flat() ?? []).map((recipe) => ({
          id: recipe.id,
          name: recipe.name,
          ownerId: recipe.owner_id,
          inDiet: customInDiet.has(recipe.id),
        }))
      : (topRecipes.data?.pages.flat() ?? []).map((recipe) => ({
          id: recipe.id,
          name: recipe.name,
          url: recipe.url,
          inDiet: recipe.in_diet,
        }));
    // La actual arriba: la lista va paginada por puntuación y podría quedar lejos
    const currentOption = recipes.find((recipe) => recipe.id === current?.id) ?? current;
    return [
      { id: NO_RECIPE_ID, name: t("data:dashboardTable.noFixedRecipe") },
      ...(currentOption ? [currentOption] : []),
      ...recipes.filter((recipe) => recipe.id !== current?.id),
    ];
  }, [showCustom, customRecipesForType.data, topRecipes.data, customInDiet, current, t]);

  const visibleOptions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query ? options.filter((opt) => opt.name.toLowerCase().includes(query)) : options;
  }, [options, search]);
  const selectedIndex = Math.max(
    0,
    visibleOptions.findIndex((opt) => opt.id === selectedId),
  );
  const selected = visibleOptions.at(selectedIndex);
  const isNoRecipe = selected?.id === NO_RECIPE_ID;
  const recipeId = isNoRecipe ? previewId : (selected?.id ?? null);
  // La previsualizada y la actual pueden no estar en las páginas cargadas
  const isUnlisted =
    (recipeId === previewId || recipeId === current?.id) &&
    recipeId !== null &&
    !listLines.has(recipeId);
  const unlistedLines = useTypeLines({
    date,
    mealId,
    typeId,
    macros: targetMacros,
    rpcTypeId,
    recipeId: isUnlisted ? recipeId : null,
  });
  // Las que va a guardar la base en esta comida, en la unidad con la que el cliente tomó cada alimento por última vez
  const mealLines = useFetchMealRecipeLines({ date, mealId, typeId: rpcTypeId, recipeId });

  // Cerca del final, con el teclado o porque la búsqueda deja pocas, se piden más
  useEffect(() => {
    if (selectedIndex >= visibleOptions.length - 3) loadMore();
  }, [selectedIndex, visibleOptions.length, loadMore]);

  const handleScroll = (e: UIEvent<HTMLElement>) => {
    const { scrollTop, clientHeight, scrollHeight } = e.currentTarget;
    if (scrollTop + clientHeight >= scrollHeight - 40) loadMore();
  };

  const moveSelection = (step: number) => {
    const { length } = visibleOptions;
    if (!length) return;
    const next = (selectedIndex + step + length) % length;
    setSelectedId(visibleOptions[next].id);
    listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
  };

  // Con la misma receta siguen sus líneas, con los ajustes hechos a mano. Si cambia, la base de datos copia las
  // del objetivo al guardar: las de mealLines y, mientras llegan, las de la lista. Los adicionales se quedan siempre
  const isSameRecipe = current !== null && recipeId === current.id;
  const typeLines = mealLines ?? (recipeId === null ? undefined : listLines.get(recipeId)) ?? unlistedLines;
  const savedLines = isSameRecipe
    ? savedIngredients.filter((el) => el.recipeId !== null)
    : (typeLines ?? []).map(({ ingredientId, amount, unitId }) => ({
        recipeId,
        ingredientId,
        amount,
        unitId,
      }));
  const savedExtras = savedIngredients.filter((el) => el.recipeId === null);
  const lineDraft = recipeId === null ? undefined : lineDrafts[recipeId];
  const { fields, isInvalid, draft } = readAmounts(
    [...(lineDraft ?? savedLines), ...(extrasDraft ?? savedExtras)],
    texts,
  );
  const saved = [...savedLines, ...savedExtras];
  const hasChanges = isInvalid || !sameAmounts(draft, saved);
  // Al cerrar se avisa si se pierde algo escrito a mano: cantidades, alimentos o comentario. Mirar otra receta no
  // cuenta, para no preguntar cada vez que se recorre la lista
  const leave = useLeaveGuard(hasChanges || hasCommentChanges, onClose);
  const requestClose = () => {
    setConfirmFor(null);
    leave.requestClose();
  };
  const typeRows = toTypeAmounts(draft, typeLines, (id) => catalogById.get(id));
  const rowsMacros = draftMacros(
    fields.map(({ row, amount }) => ({ ...row, amount: String(amount ?? 0) })),
    catalogById,
  );
  // Sin líneas de receta (no encaja ninguna), la comida cuenta los macros de su objetivo, como en el lápiz
  const macros =
    target && !fields.some(({ row }) => row.recipeId !== null) ? rowsMacros.add(target) : rowsMacros;

  // Los gramos cambiados a mano en las líneas pautan lo que suman: sin fijar, si el cliente cambia la receta, la nueva
  // se ajusta a esas macros. Se avisa sin bloquear
  const hasHandAmounts = typeRows !== null;
  // La diferencia con el objetivo sale cuando la comida no es la receta tal cual: gramos cambiados o alimentos añadidos
  const isModified = hasHandAmounts || draft.some((row) => row.recipeId === null && row.amount > 0);
  // Guardar sin fijar suelta el candado: se confirma, porque Enter guarda sin fijar. Elegir «Sin receta fija» ya es
  // soltarla
  const needsUnfixConfirm = !!current?.isFixed && !isNoRecipe;
  const isConfirming = needsUnfixConfirm && selected !== undefined && confirmFor === selected.id;

  const save = (isFixed: boolean, confirmed = false) => {
    if (!selected || isSaving || isInvalid) return;
    if (!isFixed && !confirmed && needsUnfixConfirm) {
      setConfirmFor(selected.id);
      return;
    }
    setIsSaving(true);
    // Sin receta fija se guarda la previsualizada, sin fijar: queda la que se ha visto
    onSave(
      recipeId,
      isFixed && !isNoRecipe,
      hasChanges ? { ingredients: draft, saved } : undefined,
    ).finally(() => setIsSaving(false));
  };

  // Sustituyen a lo escrito en esas filas
  const applyLines = (rows: DraftMealIngredient[]) => {
    const lines = rows.filter((el) => el.recipeId !== null);
    if (recipeId === null || !lines.length) return;
    setLineDrafts((prev) => ({ ...prev, [recipeId]: lines }));
    setTexts((prev) => dropTexts(prev, lines));
  };

  // La papelera y «Volver a poner» de la ficha: cambian esa fila y quitan lo escrito en ella
  const changeRow = (
    row: DraftMealIngredient,
    next: (rows: DraftMealIngredient[]) => DraftMealIngredient[],
  ) => {
    if (row.recipeId === null) setExtrasDraft(next(extrasDraft ?? savedExtras));
    else if (recipeId !== null) {
      setLineDrafts((prev) => ({ ...prev, [recipeId]: next(lineDraft ?? savedLines) }));
    }
    setTexts((prev) => dropTexts(prev, [row]));
  };

  /** Lo que devuelve «Añadir alimento» */
  const applyIngredients = (ingredients: DraftMealIngredient[]) => {
    applyLines(ingredients);
    const extras = ingredients.filter((el) => el.recipeId === null);
    setExtrasDraft(extras);
    setTexts((prev) => dropTexts(prev, [...draft.filter((el) => el.recipeId === null), ...extras]));
    setIsEditingIngredients(false);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    // Las teclas no llegan a la navegación de la tabla
    e.stopPropagation();
    if (e.key === closeKey || e.key === "Escape") {
      e.preventDefault();
      // Con un aviso abierto, Escape solo lo quita
      if (leave.isAsking) leave.stay();
      else if (isConfirming) setConfirmFor(null);
      else requestClose();
      return;
    }
    const target = e.target as HTMLElement;
    // En un botón, Enter lo pulsa
    if (target.closest("button")) return;
    const isWriting = target.closest("[data-writing]") !== null;
    // Enter pulsa el botón de la derecha: guarda sin fijar
    if (e.key === "Enter" || (e.key === saveKey && !isWriting)) {
      e.preventDefault();
      save(false);
    } else if (!isWriting && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      moveSelection(e.key === "ArrowDown" ? 1 : -1);
    }
  };

  if (isEditingIngredients && selected) {
    return (
      <IngredientsEditor
        mealLabel={isNoRecipe ? (previewRecipe?.name ?? selected.name) : selected.name}
        target={target}
        typeLines={typeLines}
        initialIngredients={draft}
        // Vuelve a la ficha con lo tocado: se guarda allí, con la receta
        onDone={applyIngredients}
        onClose={() => setIsEditingIngredients(false)}
      />
    );
  }

  const renderOption = (opt: RecipeOption) => {
    const isNone = opt.id === NO_RECIPE_ID;
    // «Actual» va con la seleccionada: es la que quedará al guardar
    const isCurrent = opt.id === selected?.id;
    const detail = isNone
      ? previewRecipe?.name
      : listLines
          .get(opt.id)
          ?.map((line) => line.name)
          .join(", ");
    return (
      <>
        {isNone ? (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-nutrition-green/10 text-dark-green">
            <Shuffle className="size-4" aria-hidden />
          </span>
        ) : opt.url ? (
          <img
            src={opt.url}
            alt=""
            loading="lazy"
            className="size-10 shrink-0 rounded-md object-cover"
          />
        ) : (
          <span className="size-10 shrink-0 rounded-md bg-nutrition-green/10" />
        )}
        <span className="min-w-0 flex-1">
          <span className={`block text-sm text-dark-green ${isNone ? "font-semibold" : ""}`}>
            {opt.name}
          </span>
          {!!detail && (
            <span className="block truncate text-[11px] text-text-muted">{detail}</span>
          )}
        </span>
        {opt.inDiet && <InDietBadge />}
        {opt.ownerId && (
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              opt.ownerId === userId
                ? "bg-nutrition-green/15 text-nutrition-green"
                : "bg-dark-green/10 text-dark-green"
            }`}
          >
            {t(
              `data:dashboardTable.customRecipeOwner.${opt.ownerId === userId ? "client" : "mine"}`,
            )}
          </span>
        )}
        {isCurrent && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-dark-green px-2 py-0.5 text-[10px] font-semibold text-white-green">
            {current?.isFixed && opt.id === current.id && <Lock className="size-3" aria-hidden />}
            {t("data:dashboardTable.recipePicker.current")}
          </span>
        )}
      </>
    );
  };

  // Con receta prevista no hace falta texto: «Guardar · puede cambiarla» ya lo dice
  const noRecipeHint = preview.isLoading
    ? t("system:messages.loading")
    : // Sin tipo con el que pedirla (rpcTypeId null) no se sabe cuál saldrá
      preview.isError || (rpcTypeId === null && !keepsCurrent)
      ? t("data:dashboardTable.recipePicker.noneUnknown")
      : previewId === null
        ? t("data:dashboardTable.recipePicker.noneEmpty")
        : undefined;

  return (
    <ModalShell title={title} onClose={requestClose} wide>
      <div className="space-y-3" onKeyDown={handleKeyDown}>
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={searchRef}
            autoFocus
            type="text"
            value={search}
            placeholder={t("system:messages.search")}
            onChange={(e) => {
              setSearch(e.target.value);
              // Al buscar se selecciona el primer resultado; sin búsqueda, lo de partida
              setSelectedId(e.target.value.trim() ? null : initialId);
            }}
            className="min-w-0 flex-1 rounded-lg border border-nutrition-green/30 px-3 py-2 text-sm text-dark-green outline-none focus:border-dark-green"
          />
          {!isCustomRecipeType && (
            <label
              className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-dark-green"
              // Mantiene el foco en el buscador para seguir usando el teclado en la lista
              onMouseDown={(e) => e.preventDefault()}
            >
              {t("data:dashboardTable.recipeSource.nutritionistRecipes")}
              <InputComponent.Toggle checked={showCustom} onChange={setShowCustom} />
            </label>
          )}
          <button type="button" onClick={onChangeType} className={secondaryButtonStyle}>
            {t("data:dashboardTable.recipePicker.changeType")}
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className={paneStyle} onScroll={handleScroll}>
            <ul ref={listRef} role="listbox" aria-label={t("data:dashboardTable.selectRecipe")}>
              {visibleOptions.map((opt, index) => (
                <li
                  key={opt.id}
                  role="option"
                  aria-selected={index === selectedIndex}
                  // El foco va al buscador: las flechas y Enter funcionan después de pulsar
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setSelectedId(opt.id);
                    searchRef.current?.focus();
                  }}
                  className={`flex cursor-pointer items-center gap-3 px-3 py-2 transition-colors ${
                    index === selectedIndex ? "bg-nutrition-green/20" : "hover:bg-nutrition-green/10"
                  }`}
                >
                  {renderOption(opt)}
                </li>
              ))}
            </ul>
            {(isFetching || !visibleOptions.length) && (
              <p className="p-3 text-center text-xs text-text-muted">
                {t(`system:messages.${isFetching ? "loading" : "noResults"}`)}
              </p>
            )}
          </div>

          <div className={`${paneStyle} p-4`}>
            {selected && (
              <RecipeSheet
                // Cada receta empieza con el scroll arriba
                key={selected.id}
                recipeId={recipeId}
                title={isNoRecipe ? (previewRecipe?.name ?? selected.name) : selected.name}
                hint={isNoRecipe ? noRecipeHint : undefined}
                macros={fields.length > 0 ? macros : undefined}
                target={target}
                showDifference={isModified}
                showSteps={showSteps}
                onToggleSteps={() => setShowSteps((prev) => !prev)}
              >
                <div data-writing>
                  <MealAmountFields
                    fields={fields}
                    nameOf={(id) => catalogById.get(id)?.name ?? "-"}
                    onChangeText={(row, text) =>
                      setTexts((prev) => ({ ...prev, [amountKey(row)]: text }))
                    }
                    onAdd={() => setIsEditingIngredients(true)}
                    onReset={typeRows ? () => applyLines(typeRows) : undefined}
                    onRemove={(row) => changeRow(row, (rows) => withoutRow(rows, row))}
                    onRestore={(row) =>
                      changeRow(row, (rows) =>
                        withRestoredRow(rows, row, saved, typeLines, (id) => catalogById.get(id)),
                      )
                    }
                  />
                </div>
              </RecipeSheet>
            )}
          </div>
        </div>

        <label className="flex items-center gap-3" data-writing>
          <span className="shrink-0 text-xs font-semibold text-text-muted">
            {t("data:dashboardTable.recipeComment.label")}
          </span>
          <input
            type="text"
            value={comment}
            maxLength={RECIPE_COMMENT_MAX_LENGTH}
            placeholder={t("data:dashboardTable.recipeComment.placeholder")}
            onChange={(e) => onChangeComment(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-nutrition-green/30 px-3 py-1.5 text-sm text-dark-green outline-none focus:border-dark-green"
          />
        </label>

        {leave.isAsking && <LeaveWarning onStay={leave.stay} onLeave={onClose} />}
        {hasHandAmounts && !isConfirming && !leave.isAsking && (
          <p className="text-right text-[11px] text-amber-700">
            {t("data:dashboardTable.recipePicker.handAmountsNote")}
          </p>
        )}
        {isConfirming ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2"
          >
            <p className="min-w-0 flex-1 text-xs text-amber-800">
              {t("data:dashboardTable.recipePicker.unfixConfirm.text")}
            </p>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => save(false, true)}
              className={secondaryButtonStyle}
            >
              {t("data:dashboardTable.recipePicker.unfixConfirm.saveUnfixed")}
            </button>
            {/* Con el foco aquí, Enter la deja fijada: dos Enter seguidos no sueltan la receta sin querer */}
            <button
              type="button"
              autoFocus
              disabled={isSaving}
              onClick={() => save(true)}
              className={`${primaryButtonStyle} flex items-center gap-1.5`}
            >
              <Lock className="size-3.5" aria-hidden />
              {t("data:dashboardTable.recipePicker.unfixConfirm.keepFixed")}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {onClear && (
              <button
                type="button"
                onClick={onClear}
                className="rounded-md px-3 py-2 text-xs font-semibold text-nutrition-red transition-colors hover:bg-nutrition-red/10"
              >
                {t("system:messages.clear")}
              </button>
            )}
            <div className="ml-auto flex items-stretch gap-2">
              {!isNoRecipe && (
                <button
                  type="button"
                  disabled={!selected || isSaving || isInvalid}
                  title={t("data:dashboardTable.recipePicker.fixHint")}
                  onClick={() => save(true)}
                  className={`${secondaryButtonStyle} flex items-center gap-1.5`}
                >
                  <Lock className="size-3.5" aria-hidden />
                  {t("data:dashboardTable.recipePicker.fix")}
                </button>
              )}
              {/* El de la derecha es el de Enter */}
              <button
                type="button"
                disabled={!selected || isSaving || isInvalid}
                title={t("data:dashboardTable.recipePicker.suggestHint")}
                onClick={() => save(false)}
                className={`${primaryButtonStyle} flex flex-col items-center leading-tight`}
              >
                {t("system:messages.save")}
                <span className="text-[10px] font-normal opacity-80">
                  {t("data:dashboardTable.recipePicker.canChange")}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};

export default RecipeSelectEditor;
