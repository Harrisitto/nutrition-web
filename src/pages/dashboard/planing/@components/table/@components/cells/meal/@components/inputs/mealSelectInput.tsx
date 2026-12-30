import { useTranslation } from "react-i18next";
import { useFetchRecipeTypes } from "@src/services/tanstack/data/recipeTypes";
import { useCallback, useMemo, useState } from "react";
import { useAppSelector } from "@src/store/store";
import { toDraftIngredient, type DraftMealIngredient } from "@src/services/tanstack/data/ingredients";
import SelectEditor from "@src/pages/dashboard/planing/@components/table/@components/inputs/default/selectInput";
import RecipeSelectEditor from "./recipeSelectInput";
import { MACRO_KEYS, Macros } from "@src/helpers/macros";
import MacroChip from "@src/pages/dashboard/planing/@components/shared/macroChip";
import { useCustomRecipeTypeId } from "@src/services/tanstack/data/catalogIds";
import { savedMealTypeId } from "../../@hooks/mealGoal";
import type { MealIngredientChanges } from "../../@hooks/saveMeal";
import { useTableActions } from "../../../../../context/actions";
import type { MealCell } from "../../data";
import { DietFitBadge } from "@src/components/shared/diet/dietBadges";
import { Lock } from "lucide-react";

// Las macros de la comida, cuando ningún tipo se les acerca
const CURRENT_TARGET_ID = -2;

interface MealTypeOption {
  id: number;
  name: string;
  kcal?: number;
  hc?: number;
  prot?: number;
  fat?: number;
  comment?: string | number;
  /** diet_fit de la RPC: si la dieta del cliente llega a este tipo en esta comida (null = no la limita) */
  diet_fit?: boolean | null;
}

interface MealTypeEditorProps {
  cell: MealCell;
  /** Abre en la lista de tipos aunque la comida ya tenga uno (clic derecho en la celda) */
  startInTypes?: boolean;
  /** Sin comida, abre en todas las recetas en vez de en los tipos */
  startInRecipes?: boolean;
  onClose: () => void;
}

const MealTypeForm = ({
  cell,
  startInTypes = false,
  startInRecipes = false,
  onClose,
  customRecipeTypeId,
}: MealTypeEditorProps & { customRecipeTypeId: number }) => {
  const { t } = useTranslation();
  const actions = useTableActions();
  const { meal, mealId, day: date } = cell;

  // Tipos ordenados por cuantas veces se han puesto al cliente en el mes de la semana que se planifica, paginados
  const clientId = useAppSelector((state) => state.config.selectedUserId);
  // Solo cuentan los usos en esta comida: en la cena salen primero los tipos que suele cenar
  const mealTypes = useFetchRecipeTypes({ clientId, mealId, date });
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = mealTypes;
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const [isSaving, setIsSaving] = useState(false);

  // Lo pautado en la comida, y la opción que le corresponde: su tipo más cercano, «Receta propia» sin pauta, o
  // sus propias macros si ningún tipo se acerca
  const currentTarget = meal?.prescribed ?? null;
  const currentOptionId = meal && (savedMealTypeId(meal, customRecipeTypeId) ?? CURRENT_TARGET_ID);
  // Comentario sobre la receta: se conserva al pasar de un tipo a otro
  const [recipeComment, setRecipeComment] = useState(() => meal?.comment ?? "");
  // Opción cuyas recetas se están mostrando (null = listado de tipos). Una comida ya puesta se abre en las suyas,
  // salvo con el clic derecho. Para añadir una receta sin tipo, en «Receta propia»: la pauta sale de la receta
  const [recipeOption, setRecipeOption] = useState<number | null>(
    () => (startInTypes ? null : (currentOptionId ?? (startInRecipes ? customRecipeTypeId : null))),
  );

  // Filas ya guardadas (líneas de la receta y adicionales): el editor parte de ellas
  const savedIngredients = useMemo<DraftMealIngredient[]>(
    () => (meal?.ingredients ?? []).map(toDraftIngredient),
    [meal?.ingredients],
  );

  // La opción que ya tiene la comida va primero y no se repite debajo
  const options = useMemo<MealTypeOption[]>(() => {
    const loaded: MealTypeOption[] = (mealTypes.data?.pages.flat() ?? []).map((type) => ({
      ...type,
      comment: type.comment ?? undefined,
    }));
    if (currentOptionId === undefined) return loaded;
    const loadedCurrent = loaded.find((opt) => opt.id === currentOptionId);
    // Con pauta se enseñan las macros pautadas, no las del tipo. Sin pauta solo está si «Receta propia» ha llegado
    const current: MealTypeOption | undefined = currentTarget
      ? {
          id: currentOptionId,
          name: meal?.typeName || t("data:dashboardTable.currentMacros"),
          kcal: Math.round(currentTarget.kcal),
          hc: Math.round(currentTarget.hc),
          prot: Math.round(currentTarget.prot),
          fat: Math.round(currentTarget.fat),
          comment: loadedCurrent?.comment,
          diet_fit: loadedCurrent?.diet_fit,
        }
      : loadedCurrent;
    if (!current) return loaded;
    return [current, ...loaded.filter((opt) => opt.id !== currentOptionId)];
  }, [mealTypes.data, currentOptionId, currentTarget, meal?.typeName, t]);

  const initialValue = useMemo(
    () => options.find((opt) => opt.id === currentOptionId),
    [options, currentOptionId],
  );

  // Si algo falla el editor sigue abierto, para reintentar
  const saveMeal = async (
    optionId: number,
    recipeId: number | null,
    isFixed: boolean,
    changes?: MealIngredientChanges,
    recipeTarget?: Macros,
  ) => {
    const option = options.find((opt) => opt.id === optionId);
    // «Receta propia» no pauta macros, aunque su opción aún no haya llegado en la lista
    const optionTarget = optionId === customRecipeTypeId ? null : option && Macros.ofType(option);
    setIsSaving(true);
    const saved = await cell.save(
      {
        // La opción que ya tiene la comida no cambia su pauta (puede llevar cantidades ajustadas)
        target: recipeTarget ?? (optionId === currentOptionId ? undefined : optionTarget),
        recipeId,
        isFixed,
        comment: recipeComment,
        changes,
      },
      actions,
    );
    setIsSaving(false);
    if (saved) onClose();
  };

  /**
   * Pone el tipo, sin elegir receta: la elige la base de datos. El que ya tiene la comida no se guarda: se
   * vuelve a sus recetas, para no soltar por error una con candado
   */
  const pickType = (type: MealTypeOption) => {
    if (isSaving) return;
    if (type.id === currentOptionId) setRecipeOption(type.id);
    else saveMeal(type.id, null, false);
  };

  if (recipeOption !== null) {
    const isCurrent = recipeOption === currentOptionId;
    const isAdding = startInRecipes && !meal && recipeOption === customRecipeTypeId;
    return (
      <RecipeSelectEditor
        // Otro tipo, otra lista: nada de lo seleccionado sirve
        key={recipeOption}
        typeId={recipeOption === CURRENT_TARGET_ID ? null : recipeOption}
        // Lo pautado solo vale con la opción que ya tiene la comida; otra pauta las macros de su tipo
        targetMacros={isCurrent ? currentTarget : null}
        startInAll={isAdding || (isCurrent && !cell.hasRecipe)}
        needsRecipe={isAdding}
        mealId={mealId}
        date={date}
        current={
          isCurrent && meal && meal.recipeId !== null
            ? { id: meal.recipeId, name: meal.recipeName, isFixed: meal.isFixed }
            : null
        }
        savedIngredients={savedIngredients}
        comment={recipeComment}
        onChangeComment={setRecipeComment}
        // Se guarda recortado y vacío es NULL
        hasCommentChanges={recipeComment.trim() !== (meal?.comment ?? "").trim()}
        onSave={(...args) => saveMeal(recipeOption, ...args)}
        onClear={meal && (() => cell.remove(actions).then(onClose))}
        onChangeType={() => setRecipeOption(null)}
        onClose={onClose}
      />
    );
  }

  return (
    <SelectEditor<MealTypeOption>
      title={t("data:dashboardTable.search")}
      options={options}
      initialValue={initialValue}
      getOptionId={(opt) => opt.id}
      getOptionLabel={(opt) => opt.name}
      onSave={pickType}
      // Cierra saveMeal, cuando ha guardado
      closeOnSave={false}
      // Elegir un tipo es pulsarlo (o Enter): "Cancelar" y "Guardar" no aportan nada
      showActions={false}
      onClose={onClose}
      onScrollEnd={loadMore}
      searchable
      renderOption={(opt, { isFocused }) => {
        const hasMacros =
          opt.hc !== undefined ||
          opt.prot !== undefined ||
          opt.fat !== undefined;

        return (
          <div className="flex w-full items-center gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-1 py-1 text-left">
              {/* Fila superior: Nombre de la receta y Kcal */}
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="text-sm font-semibold text-dark-green">
                    {opt.name}
                  </span>
                  <DietFitBadge fit={opt.diet_fit} />
                  {opt.id === currentOptionId && (
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-dark-green px-2 py-0.5 text-[10px] font-semibold text-white-green">
                      {meal?.isFixed && <Lock className="size-3" aria-hidden />}
                      {t("data:dashboardTable.recipePicker.current")}
                    </span>
                  )}
                </span>
                {opt.kcal !== undefined && (
                  <span className="shrink-0 rounded-full bg-dark-green/10 px-2 py-0.5 text-[11px] font-bold text-dark-green">
                    {opt.kcal} {t("data:macronutrients.kcal")}
                  </span>
                )}
              </div>

              {/* Fila secundaria: Comentarios opcionales */}
              {!!opt.comment && (
                <p className="text-xs italic text-gray-500">{opt.comment}</p>
              )}

              {/* Fila inferior: Macronutrientes formateados con i18n */}
              {hasMacros && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
                  {MACRO_KEYS.map(
                    (key) => opt[key] !== undefined && <MacroChip key={key} macro={key} value={opt[key]} />,
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              // Con el tabulador se llega solo al de la opción resaltada
              tabIndex={isFocused ? 0 : -1}
              title={t("data:dashboardTable.recipePicker.chooseRecipeHint", { type: opt.name })}
              onClick={(e) => {
                e.stopPropagation();
                setRecipeOption(opt.id);
              }}
              onKeyDown={(e) => {
                // Que la lista no guarde el tipo
                if (e.key === "Enter" || e.key === " ") e.stopPropagation();
              }}
              className="shrink-0 rounded-md border border-nutrition-green/30 bg-white-green px-2 py-1.5 text-[11px] font-semibold text-dark-green transition-colors hover:bg-nutrition-green/10"
            >
              {t("data:dashboardTable.recipePicker.chooseRecipe")}
            </button>
          </div>
        );
      }}
    />
  );
};

/**
 * El formulario se abre en la opción que ya tiene la comida y esa elección se hace al montarlo: hasta tener las
 * comidas de la semana y el id de «Receta propia» no se monta
 */
const MealTypeEditor = (props: MealTypeEditorProps) => {
  const customRecipeTypeId = useCustomRecipeTypeId();
  if (!props.cell.isLoaded || customRecipeTypeId === undefined) return null;
  return <MealTypeForm {...props} customRecipeTypeId={customRecipeTypeId} />;
};

export default MealTypeEditor;
