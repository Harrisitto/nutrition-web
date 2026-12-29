import { useState } from "react";
import { MealDraft, type MealDraftContext, type MealDraftEdits } from "@src/helpers/mealDraft";
import type { DraftMealIngredient } from "@src/services/tanstack/data/ingredients";

/** Borrador sobre las filas `base` de cada render: en el estado solo van los cambios */
export const useMealDraft = (
  base: readonly DraftMealIngredient[],
  context: MealDraftContext,
  initial?: MealDraftEdits,
) => {
  const [edits, setEdits] = useState(initial);
  return [new MealDraft(base, context, edits), (next: MealDraft) => setEdits(next.edits)] as const;
};
