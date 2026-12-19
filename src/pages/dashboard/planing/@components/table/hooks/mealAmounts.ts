import type { DraftMealIngredient } from "@src/services/tanstack/data/ingredients";

/** Cantidades escritas a mano, por fila (`amountKey`). Las que no se han tocado no están */
export type AmountTexts = Record<string, string>;

export const amountKey = (row: DraftMealIngredient) =>
  `${row.recipeId ?? "extra"}-${row.ingredientId}`;

const initialText = (row: DraftMealIngredient) => String(Math.round(row.amount * 10) / 10);

/** Cantidad escrita, con coma o punto; null si no vale. Una línea de la receta puede ir a 0 (la quita) */
const parseText = (text: string, isRecipeLine: boolean) => {
  if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(text.trim())) return null;
  const value = Number(text.trim().replace(",", "."));
  return value > 0 || isRecipeLine ? value : null;
};

export type AmountField = {
  row: DraftMealIngredient;
  text: string;
  isTouched: boolean;
  /** null: lo escrito no vale */
  amount: number | null;
};

/** Las filas de una comida con lo que se ha escrito encima */
export const readAmounts = (rows: DraftMealIngredient[], texts: AmountTexts) => {
  const fields = rows.map((row): AmountField => {
    const text = texts[amountKey(row)] ?? initialText(row);
    const isTouched = text !== initialText(row);
    // Sin tocar, la cantidad guardada y no la redondeada que se enseña
    const amount = isTouched ? parseText(text, row.recipeId !== null) : row.amount;
    return { row, text, isTouched, amount };
  });
  return {
    fields,
    // Las líneas a 0 son las que se quitaron de la receta: no se ven, pero se guardan con las demás
    visibleFields: fields.filter(({ row }) => row.recipeId === null || row.amount > 0),
    isDirty: fields.some((field) => field.isTouched),
    isInvalid: fields.some((field) => field.amount === null),
    draft: fields.map(({ row, amount }) => ({ ...row, amount: amount ?? row.amount })),
  };
};
