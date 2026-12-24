import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { useFetchRecipeTypes } from "@src/services/tanstack/data/recipeTypes";
import { useCallback, useMemo, useState } from "react";
import {
  useDeletePlaningMeal,
  useFetchPlaningMealsForDate,
  useMutatePlaningMeals,
} from "@src/services/tanstack/user/meals";
import { useAppSelector } from "@src/store/store";
import {
  filterMealIngredients,
  useFetchMealIngredientsForDate,
  useSaveMealIngredients,
  type DraftMealIngredient,
} from "@src/services/tanstack/data/ingredients";
import SelectEditor from "./default/selectInput";
import RecipeSelectEditor from "./recipeSelectInput";
import { optionActionButtonStyle } from "../../styles";
import { mealTarget, typeTarget } from "@src/helpers/macros";
import { CUSTOM_RECIPE_TYPE_ID } from "@src/services/tanstack/user/customRecipes";
import { DietFitBadge } from "@src/components/shared/diet/dietBadges";

const CLEAR_MEAL_ID = -1;
// Las macros de la comida, cuando ningún tipo se les acerca
const CURRENT_TARGET_ID = -2;
const RECIPE_COMMENT_MAX_LENGTH = 200;

interface MealTypeOption {
  id: number;
  name: string;
  kcal?: number;
  hc?: number;
  prot?: number;
  fat?: number;
  comment?: string | number;
  isClear?: boolean;
  /** diet_fit de la RPC: si la dieta del cliente llega a este tipo en esta comida (null = no la limita) */
  diet_fit?: boolean | null;
}

interface MealTypeEditorProps {
  mealId: number;
  date: FromDate;
  displayValue: string;
  selectedTypeId?: number;
  onClose: () => void;
}

const MealTypeEditor = ({
  mealId,
  date,
  selectedTypeId,
  onClose,
}: MealTypeEditorProps) => {
  const { t } = useTranslation();
  // Opción cuyo listado de recetas se está mostrando (null = listado de tipos)
  const [recipeOption, setRecipeOption] = useState<MealTypeOption | null>(null);

  // Tipos ordenados por cuantas veces se han puesto al cliente en el ultimo mes, paginados
  const clientId = useAppSelector((state) => state.config.selectedUserId);
  // Solo cuentan los usos en esta comida: en la cena salen primero los tipos que suele cenar
  const mealTypes = useFetchRecipeTypes({ clientId, mealId });
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = mealTypes;
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const insertMeal = useMutatePlaningMeals({
    forDate: date,
  });

  const deleteMeal = useDeletePlaningMeal({
    forDate: date
  });

  const saveIngredients = useSaveMealIngredients();
  const saveKey = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation.saveData,
  );
  const closeKey = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation.exitCell,
  );

  // Comentario sobre la receta: parte del guardado y se envía con cualquier guardado del editor
  const { data: weekMeals } = useFetchPlaningMealsForDate({ date });
  const currentMeal = weekMeals?.find(
    (m) => m.date === date.save() && m.meal_id === mealId,
  );
  // Lo pautado en la comida, y la opción que le corresponde: su tipo más cercano, «Receta propia» sin pauta, o
  // sus propias macros si ningún tipo se acerca
  const currentTarget = useMemo(() => mealTarget(currentMeal), [currentMeal]);
  const currentOptionId =
    currentMeal &&
    (currentMeal.type?.id ?? (currentTarget ? CURRENT_TARGET_ID : CUSTOM_RECIPE_TYPE_ID));
  const [recipeComment, setRecipeComment] = useState(
    () => currentMeal?.recipe_comment ?? "",
  );

  // Filas ya guardadas (líneas de la receta y adicionales): el editor parte de ellas
  const { data: weekIngredients } = useFetchMealIngredientsForDate({ date });
  const savedIngredients = useMemo<DraftMealIngredient[]>(
    () =>
      filterMealIngredients(weekIngredients, { date: date.save(), mealId }).map((el) => ({
        recipeId: el.recipe_id,
        ingredientId: el.ingredient_id,
        amount: el.amount,
        unitId: el.unit_id,
      })),
    [weekIngredients, date, mealId],
  );

  const rawOptions = useMemo<MealTypeOption[]>(
    () =>
      (mealTypes.data?.pages.flat() ?? []).map((type) => ({
        ...type,
        comment: type.comment ?? undefined,
      })),
    [mealTypes.data],
  );

  // Opción de limpiar al inicio del listado
  const options = useMemo<MealTypeOption[]>(() => {
    const clearOption: MealTypeOption = {
      id: CLEAR_MEAL_ID,
      name: t("system:messages.clear"),
      isClear: true,
    };
    if (currentOptionId !== CURRENT_TARGET_ID || !currentTarget) return [clearOption, ...rawOptions];
    // Sin un tipo cercano, para elegir receta sin cambiar las macros de la comida
    const currentOption: MealTypeOption = {
      id: CURRENT_TARGET_ID,
      name: t("data:dashboardTable.currentMacros"),
      kcal: Math.round(Number(currentMeal?.kcal ?? 0)),
      hc: Math.round(currentTarget.carbs),
      prot: Math.round(currentTarget.protein),
      fat: Math.round(currentTarget.fat),
    };
    return [clearOption, currentOption, ...rawOptions];
  }, [rawOptions, currentOptionId, currentTarget, currentMeal?.kcal, t]);

  const initialValue = useMemo(
    () => options.find((opt) => opt.id === selectedTypeId),
    [options, selectedTypeId],
  );

  const saveMeal = (
    option: MealTypeOption,
    recipeId: number | null,
    isFixed = recipeId !== null,
    comment = recipeComment,
  ) =>
    insertMeal.mutateAsync([{
      meal_id: mealId,
      // La opción que ya tiene la comida no cambia su pauta (puede llevar cantidades ajustadas)
      target: option.id === currentOptionId ? undefined : typeTarget(option),
      // Con receta elegida queda fija; sin ella deja de serlo
      recipe_id: recipeId,
      is_fixed_recipe: isFixed,
      recipe_comment: comment.trim() || null,
    }]);

  /**
   * "Hecho" en los ingredientes. Orden obligado: la comida primero (los ingredientes
   * cuelgan de ella por FK; si cambia la receta, la base de datos copia sus líneas nuevas
   * y deja los adicionales) y después se guarda el borrador: los adicionales se
   * reemplazan y las líneas de la receta que siguen se actualizan.
   */
  const saveMealWithIngredients = async (
    option: MealTypeOption,
    // null: sin receta fija, saveMeal la guarda con is_fixed_recipe = false
    recipeId: number | null,
    ingredients: DraftMealIngredient[],
    isFixed = recipeId !== null,
    comment = recipeComment,
  ) => {
    // Si algo falla el editor sigue abierto con el borrador, para reintentar (el error lo
    // notifica el onError de la mutación)
    try {
      await saveMeal(option, recipeId, isFixed, comment);
    } catch {
      return;
    }
    try {
      await saveIngredients.mutateAsync({ date, mealId, ingredients, saved: savedIngredients });
    } catch {
      // Ya lo notifica el onError de la mutación
      return;
    }
    onClose();
  };

  const handleSave = (selected: MealTypeOption) => {
    if (selected.isClear || selected.id === CLEAR_MEAL_ID) {
      deleteMeal.mutateAsync(mealId).finally(onClose);
      return;
    }

    saveMeal(selected, null).finally(onClose);
  };

  if (recipeOption !== null) {
    const isCurrent = recipeOption.id === currentOptionId;
    // Las líneas de la receta solo siguen si el guardado no la cambia: mismas macros y misma
    // elección (sin receta fija, o la misma receta). Si cambia, la base de datos copia la
    // nueva escalada a la pauta de la comida (a las macros del tipo, si se elige otro). Los adicionales
    // se quedan siempre
    const keepsRecipe = (recipeId: number | null) =>
      !!currentMeal &&
      isCurrent &&
      (recipeId === null
        ? !currentMeal.is_fixed_recipe
        : currentMeal.recipe_id === recipeId);
    const ingredientsFor = (recipeId: number | null) =>
      keepsRecipe(recipeId)
        ? savedIngredients
        : savedIngredients.filter((el) => el.recipeId === null);
    // Avisa de que la receta (elegida o la que elija la base de datos) se copia al guardar
    const recipeChangesFor = (recipeId: number | null) => !keepsRecipe(recipeId);

    return (
      <RecipeSelectEditor
        typeId={recipeOption.id === CURRENT_TARGET_ID ? null : recipeOption.id}
        mealId={mealId}
        // Lo pautado solo vale con la opción que ya tiene la comida; otra pauta las macros de su tipo
        targetMacros={isCurrent ? currentTarget : null}
        initialIngredientsFor={ingredientsFor}
        recipeChangesFor={recipeChangesFor}
        onSave={(recipeId) => saveMeal(recipeOption, recipeId).finally(onClose)}
        onSaveWithIngredients={(recipeId, ingredients) =>
          saveMealWithIngredients(recipeOption, recipeId, ingredients)
        }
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
      onSave={handleSave}
      onClose={onClose}
      onScrollEnd={loadMore}
      searchable
      bottomContent={
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-text-muted">
            {t("data:dashboardTable.recipeComment.label")}
          </span>
          <input
            type="text"
            value={recipeComment}
            maxLength={RECIPE_COMMENT_MAX_LENGTH}
            placeholder={t("data:dashboardTable.recipeComment.placeholder")}
            onChange={(e) => setRecipeComment(e.target.value)}
            onKeyDown={(e) => {
              // Guardar desde el comentario guarda el tipo actual, no la opción enfocada
              // de la lista (podría ser "Limpiar" y borrar la comida)
              if (e.key === saveKey && saveKey.length > 1) {
                e.preventDefault();
                e.stopPropagation();
                if (initialValue) handleSave(initialValue);
                return;
              }
              // Cerrar sigue funcionando; el resto de teclas (flechas, letras si se
              // configuraron como atajo) son para escribir, no para la lista
              if (e.key !== closeKey) e.stopPropagation();
            }}
            className="w-full rounded-lg border border-nutrition-green/30 px-3 py-1.5 text-sm text-dark-green outline-none focus:border-dark-green"
          />
        </label>
      }
      renderOption={(opt) => {
        if (opt.isClear) {
          return (
            <div className="flex items-center justify-between py-1 text-rose-600 font-semibold">
              <span>{opt.name}</span>
            </div>
          );
        }

        const hasMacros =
          opt.hc !== undefined ||
          opt.prot !== undefined ||
          opt.fat !== undefined;

        return (
          <div className="flex w-full flex-col gap-1 py-1 text-left">
            {/* Fila superior: Nombre de la receta y Kcal */}
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <span className="text-sm font-semibold text-dark-green">
                  {opt.name}
                </span>
                <DietFitBadge fit={opt.diet_fit} />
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
                {opt.hc !== undefined && (
                  <span className="rounded bg-amber-500/10 px-1.5 py-0.5 font-medium text-amber-700">
                    <span className="uppercase">
                      {t("data:macronutrients.shortCarbs")}
                    </span>
                    : <strong className="font-bold">{opt.hc}g</strong>
                  </span>
                )}
                {opt.prot !== undefined && (
                  <span className="rounded bg-rose-500/10 px-1.5 py-0.5 font-medium text-rose-700">
                    <span className="uppercase">
                      {t("data:macronutrients.shortProtein")}
                    </span>
                    : <strong className="font-bold">{opt.prot}g</strong>
                  </span>
                )}
                {opt.fat !== undefined && (
                  <span className="rounded bg-yellow-500/10 px-1.5 py-0.5 font-medium text-yellow-800">
                    <span className="uppercase">
                      {t("data:macronutrients.shortFats")}
                    </span>
                    : <strong className="font-bold">{opt.fat}g</strong>
                  </span>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={(e) => {
                  // Sin esto el click tambien selecciona el tipo y cierra
                  e.stopPropagation();
                  setRecipeOption(opt);
                }}
                className={optionActionButtonStyle}
              >
                {t("data:dashboardTable.selectRecipe")}
              </button>
            </div>
          </div>
        );
      }}
    />
  );
};

export default MealTypeEditor;
