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
import RecipeSelectEditor, { type MealIngredientChanges } from "./recipeSelectInput";
import { DietFitBadge } from "@src/components/shared/diet/dietBadges";
import { Lock } from "lucide-react";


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
  mealId: number;
  date: FromDate;
  /** Abre en la lista de tipos aunque la comida ya tenga uno (clic derecho en la celda) */
  startInTypes?: boolean;
  onClose: () => void;
}

const MealTypeEditor = ({
  mealId,
  date,
  startInTypes = false,
  onClose,
}: MealTypeEditorProps) => {
  const { t } = useTranslation();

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

  // Comentario sobre la receta: se conserva al pasar de un tipo a otro
  const { data: weekMeals } = useFetchPlaningMealsForDate({ date });
  const currentMeal = weekMeals?.find(
    (m) => m.date === date.save() && m.meal_id === mealId,
  );
  const [recipeComment, setRecipeComment] = useState(
    () => currentMeal?.recipe_comment ?? "",
  );
  // Tipo cuyas recetas se están mostrando (null = listado de tipos). Una comida con tipo se abre en las suyas,
  // salvo con el clic derecho
  const [recipeTypeId, setRecipeTypeId] = useState<number | null>(
    () => (startInTypes ? null : (currentMeal?.type_id ?? null)),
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

  const currentTypeId = currentMeal?.type_id ?? null;
  const currentType = currentMeal?.recipe_type;
  // El tipo de la comida va primero y no se repite debajo. Si su página aún no se ha cargado, sale de la propia
  // comida, sin comentario (allí va en todos los idiomas) ni marca de dieta
  const options = useMemo<MealTypeOption[]>(() => {
    const loaded = (mealTypes.data?.pages.flat() ?? []).map((type) => ({
      ...type,
      comment: type.comment ?? undefined,
    }));
    if (currentTypeId === null) return loaded;
    const current =
      loaded.find((opt) => opt.id === currentTypeId) ??
      (currentType && {
        id: currentType.id,
        name: currentType.name ?? "",
        kcal: currentType.kcal,
        hc: currentType.hc,
        prot: currentType.prot,
        fat: currentType.fat,
      });
    if (!current) return loaded;
    return [current, ...loaded.filter((opt) => opt.id !== currentTypeId)];
  }, [mealTypes.data, currentTypeId, currentType]);

  const initialValue = useMemo(
    () => options.find((opt) => opt.id === currentMeal?.type_id),
    [options, currentMeal?.type_id],
  );

  /**
   * Orden obligado: la comida primero (los ingredientes cuelgan de ella por FK; si cambia la receta, la base
   * de datos copia sus líneas nuevas y deja los adicionales) y después los ingredientes, si se han tocado:
   * los adicionales se reemplazan y las líneas de la receta cambiadas a mano se actualizan.
   * Si algo falla el editor sigue abierto, para reintentar (el error lo notifica el onError de la mutación)
   */
  const saveMeal = async (
    typeId: number,
    recipeId: number | null,
    isFixed: boolean,
    changes?: MealIngredientChanges,
  ) => {
    try {
      await insertMeal.mutateAsync([{
        meal_id: mealId,
        type_id: typeId,
        recipe_id: recipeId,
        is_fixed_recipe: isFixed,
        recipe_comment: recipeComment.trim() || null,
      }]);
      if (changes) await saveIngredients.mutateAsync({ date, mealId, ...changes });
    } catch {
      return;
    }
    onClose();
  };

  /**
   * Pone el tipo, sin elegir receta: la elige la base de datos. El que ya tiene la comida no se guarda: se
   * vuelve a sus recetas, para no soltar por error una con candado
   */
  const pickType = (type: MealTypeOption) => {
    if (insertMeal.isPending) return;
    if (type.id === currentMeal?.type_id) setRecipeTypeId(type.id);
    else saveMeal(type.id, null, false);
  };

  if (recipeTypeId !== null) {
    const currentRecipe = currentMeal?.type_id === recipeTypeId ? currentMeal.recipe : null;
    return (
      <RecipeSelectEditor
        // Otro tipo, otra lista: nada de lo seleccionado sirve
        key={recipeTypeId}
        typeId={recipeTypeId}
        mealId={mealId}
        date={date}
        current={
          currentMeal && currentRecipe
            ? {
                id: currentRecipe.id,
                name: currentRecipe.name ?? currentMeal.recipe_type?.name ?? "",
                isFixed: currentMeal.is_fixed_recipe,
              }
            : null
        }
        savedIngredients={savedIngredients}
        comment={recipeComment}
        onChangeComment={setRecipeComment}
        // Se guarda recortado y vacío es NULL
        hasCommentChanges={recipeComment.trim() !== (currentMeal?.recipe_comment ?? "").trim()}
        onSave={(recipeId, isFixed, changes) => saveMeal(recipeTypeId, recipeId, isFixed, changes)}
        onClear={currentMeal && (() => deleteMeal.mutateAsync(mealId).finally(onClose))}
        onChangeType={() => setRecipeTypeId(null)}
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
                  {opt.id === currentTypeId && (
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-dark-green px-2 py-0.5 text-[10px] font-semibold text-white-green">
                      {currentMeal?.is_fixed_recipe && <Lock className="size-3" aria-hidden />}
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
            </div>
            <button
              type="button"
              // Con el tabulador se llega solo al de la opción resaltada
              tabIndex={isFocused ? 0 : -1}
              title={t("data:dashboardTable.recipePicker.chooseRecipeHint", { type: opt.name })}
              onClick={(e) => {
                e.stopPropagation();
                setRecipeTypeId(opt.id);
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

export default MealTypeEditor;
