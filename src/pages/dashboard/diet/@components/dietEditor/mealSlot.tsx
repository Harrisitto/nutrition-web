import { useTranslation } from "react-i18next";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { X } from "lucide-react";
import { cardStyle } from "@src/components/styles";
import type { DietRecipe } from "@src/services/tanstack/data/diets";
import { RecipeThumb } from "../recipeThumb";
import { recipeChipStyle } from "../styles";
import type { DragData, DropData } from "./types";

type Props = {
  mealId: number;
  name: string;
  rows: DietRecipe[];
  dragging: DragData | null;
  onRemove: (recipeId: number) => void;
};

// Una comida de la dieta: zona donde soltar recetas y sus recetas (que se pueden arrastrar a otra comida)
export const MealSlot = ({ mealId, name, rows, dragging, onRemove }: Props) => {
  const { t } = useTranslation();
  const { setNodeRef, isOver } = useDroppable({
    id: `meal-${mealId}`,
    data: { kind: "meal", mealId } satisfies DropData,
  });

  const canDrop = dragging !== null && !(dragging.from === "meal" && dragging.mealId === mealId);

  return (
    <section
      ref={setNodeRef}
      className={`${cardStyle} p-3 transition ${
        isOver && canDrop
          ? "ring-2 ring-nutrition-green"
          : canDrop
            ? "ring-1 ring-nutrition-green/40"
            : ""
      }`}
    >
      <header className="mb-2 flex items-baseline justify-between">
        <h3 className="font-semibold text-text-title">{name}</h3>
        <span className="text-xs text-text-muted">
          {t("data:diets.editor.recipeCount", { count: rows.length })}
        </span>
      </header>

      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-nutrition-green/30 p-3 text-center text-xs text-text-muted">
          {t("data:diets.editor.dropHere")}
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-2">
          {rows.map((row) => (
            <MealRecipe key={row.recipeId} mealId={mealId} row={row} onRemove={() => onRemove(row.recipeId)} />
          ))}
        </ul>
      )}
    </section>
  );
};

const MealRecipe = ({ mealId, row, onRemove }: { mealId: number; row: DietRecipe; onRemove: () => void }) => {
  const { t } = useTranslation();
  const recipe = { id: row.recipeId, name: row.name, imageUrl: row.imageUrl };
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: `meal-${mealId}-recipe-${row.recipeId}`,
    data: { from: "meal", mealId, recipe } satisfies DragData,
  });

  return (
    <li
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={`${recipeChipStyle} cursor-grab touch-none ${isDragging ? "opacity-40" : ""}`}
    >
      <RecipeThumb url={row.imageUrl} />
      <span className="min-w-0 flex-1 truncate" title={row.name}>
        {row.name}
      </span>
      <button
        type="button"
        // Sin esto el PointerSensor empezaria a arrastrar al pulsar la X
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onRemove}
        title={t("data:diets.editor.remove")} aria-label={t("data:diets.editor.remove")}
        className="shrink-0 rounded p-0.5 text-text-muted transition hover:bg-red-50 hover:text-red-500"
      >
        <X size={14} />
      </button>
    </li>
  );
};
