import type { DietRecipeDraft } from "@src/services/tanstack/data/diets";

// `data` de los draggables: una receta del buscador o una que ya esta en una comida
export type DragData =
  | { from: "search"; recipe: DietRecipeDraft }
  | { from: "meal"; mealId: number; recipe: DietRecipeDraft };

// `data` de los droppables: una comida o el buscador (soltar ahi = quitar de la comida)
export type DropData = { kind: "meal"; mealId: number } | { kind: "search" };
