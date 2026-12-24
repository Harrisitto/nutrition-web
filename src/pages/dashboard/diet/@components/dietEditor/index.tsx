import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useFetchMeals } from "@src/services/tanstack/data/meals";
import {
  type DietRecipe,
  type DietRecipeDraft,
  isPendingRequest,
  useDeleteDietRecipe,
  useFetchDietRecipes,
  useInsertDietRecipe,
} from "@src/services/tanstack/data/diets";
import { SectionLoading } from "@src/components/global/Animations";
import { cardStyle } from "@src/components/styles";
import { MealSlot } from "./mealSlot";
import { RecipeSearch } from "./recipeSearch";
import { RecipeThumb } from "../recipeThumb";
import { recipeChipStyle } from "../styles";
import type { DragData, DropData } from "./types";

type Props = {
  dietId: number;
  // null = plantilla. Con cliente, solo se pintan las recetas aprobadas (las pendientes van aparte)
  clientId: string | null;
  // Cliente con el que se puntua la busqueda (en la plantilla, uno cualquiera del nutricionista)
  searchClientId: string | null;
};

/**
 * Rejilla comida × recetas de una dieta. Se añade arrastrando una receta del buscador a una comida, se mueve
 * arrastrandola a otra comida y se quita arrastrandola de vuelta al buscador (o con su X)
 */
export const DietEditor = ({ dietId, clientId, searchClientId }: Props) => {
  const { t } = useTranslation();
  const mealsQ = useFetchMeals({ onlyVisible: false });
  const rowsQ = useFetchDietRecipes({ dietId, clientId });
  const insertRow = useInsertDietRecipe();
  const deleteRow = useDeleteDietRecipe();
  const [dragging, setDragging] = useState<DragData | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const rowsByMeal = useMemo(() => {
    const map = new Map<number, DietRecipe[]>();
    for (const row of rowsQ.data ?? []) {
      if (clientId && isPendingRequest(row)) continue;
      map.set(row.mealId, [...(map.get(row.mealId) ?? []), row]);
    }
    return map;
  }, [rowsQ.data, clientId]);

  const target = { dietId, clientId };

  const add = (mealId: number, recipe: DietRecipeDraft) => {
    if (rowsByMeal.get(mealId)?.some((row) => row.recipeId === recipe.id)) return;
    insertRow.mutate({ ...target, mealId, recipe });
  };

  const remove = (mealId: number, recipeId: number) => deleteRow.mutate({ ...target, mealId, recipeId });

  const onDragStart = ({ active }: DragStartEvent) => setDragging(active.data.current as DragData);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDragging(null);
    const drag = active.data.current as DragData | undefined;
    const drop = over?.data.current as DropData | undefined;
    if (!drag || !drop) return;

    if (drop.kind === "meal") {
      if (drag.from === "meal" && drag.mealId === drop.mealId) return;
      add(drop.mealId, drag.recipe);
      // Mover = quitar de la comida de origen
      if (drag.from === "meal") remove(drag.mealId, drag.recipe.id);
    } else if (drag.from === "meal") {
      remove(drag.mealId, drag.recipe.id);
    }
  };

  if (mealsQ.isLoading || rowsQ.isLoading) return <SectionLoading />;

  return (
    <DndContext
      sensors={sensors}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(null)}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(14rem,20rem)] items-start gap-4">
        <div className="flex flex-col gap-3">
          {/* Sin comidas en catalog_meals (p.ej. una base local sin datos) no hay donde soltar recetas */}
          {!mealsQ.data?.length && (
            <p className={`${cardStyle} p-6 text-center text-sm text-text-muted`}>
              {t(mealsQ.isError ? "data:diets.editor.mealsError" : "data:diets.editor.noMeals")}
            </p>
          )}
          {mealsQ.data?.map((meal) => (
            <MealSlot
              key={meal.id}
              mealId={meal.id}
              name={meal.name ?? ""}
              rows={rowsByMeal.get(meal.id) ?? []}
              dragging={dragging}
              onRemove={(recipeId) => remove(meal.id, recipeId)}
            />
          ))}
        </div>
        <RecipeSearch
          clientId={searchClientId}
          showOwn={clientId !== null}
          acceptsRemoval={dragging?.from === "meal"}
        />
      </div>

      <DragOverlay dropAnimation={null}>
        {dragging && (
          <div className={`${recipeChipStyle} w-64 cursor-grabbing shadow-lg ring-2 ring-nutrition-green/40`}>
            <RecipeThumb url={dragging.recipe.imageUrl} />
            <span className="truncate">{dragging.recipe.name}</span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
};
