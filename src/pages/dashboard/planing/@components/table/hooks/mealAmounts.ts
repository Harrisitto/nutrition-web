import {
  ingredientGrams,
  roundAmount,
  unitAmount,
  type CustomIngredient,
  type DraftMealIngredient,
} from "@src/services/tanstack/data/ingredients";
import type { MealRecipeLine } from "@src/services/tanstack/user/meals";

/** Cantidades escritas a mano, por fila (`amountKey`). Las que no se han tocado no están */
export type AmountTexts = Record<string, string>;

export const amountKey = (row: DraftMealIngredient) =>
  `${row.recipeId ?? "extra"}-${row.ingredientId}`;

const initialText = (row: DraftMealIngredient) => String(roundAmount(row.amount, row.unitId));

/** Cantidad escrita, con coma o punto; null si no vale. Una línea de la receta puede ir a 0 (la quita) */
const parseText = (text: string, isRecipeLine: boolean) => {
  if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(text.trim())) return null;
  const value = Number(text.trim().replace(",", "."));
  return value > 0 || isRecipeLine ? value : null;
};

export type AmountField = {
  row: DraftMealIngredient;
  text: string;
  /** null: lo escrito no vale */
  amount: number | null;
};

/** Las filas de una comida con lo que se ha escrito encima */
export const readAmounts = (rows: DraftMealIngredient[], texts: AmountTexts) => {
  const fields = rows.map((row): AmountField => {
    const text = texts[amountKey(row)] ?? initialText(row);
    // Sin tocar, la cantidad guardada y no la redondeada que se enseña
    const amount =
      text === initialText(row) ? row.amount : parseText(text, row.recipeId !== null);
    return { row, text, amount };
  });
  return {
    fields,
    // Las líneas a 0 son las que se quitaron de la receta: no se ven, pero se guardan con las demás
    visibleFields: fields.filter(({ row }) => row.recipeId === null || row.amount > 0),
    isInvalid: fields.some((field) => field.amount === null),
    draft: fields.map(({ row, amount }) => ({ ...row, amount: amount ?? row.amount })),
  };
};

/** Quita lo escrito en esas filas: vuelven a enseñar su cantidad */
export const dropTexts = (texts: AmountTexts, rows: DraftMealIngredient[]): AmountTexts => {
  const dropped = new Set(rows.map(amountKey));
  return Object.fromEntries(Object.entries(texts).filter(([key]) => !dropped.has(key)));
};

/** Si guardar `rows` dejaría la comida como está en `saved` */
export const sameAmounts = (rows: DraftMealIngredient[], saved: DraftMealIngredient[]) => {
  const savedByKey = new Map(saved.map((row) => [amountKey(row), row]));
  return (
    rows.length === saved.length &&
    rows.every((row) => {
      const before = savedByKey.get(amountKey(row));
      return before?.amount === row.amount && before.unitId === row.unitId;
    })
  );
};

/**
 * Las filas con las cantidades que la receta lleva en el tipo, o null si ya las tienen. Cada línea sigue en su
 * unidad, que puede ser la que eligió el cliente. Los adicionales, y un alimento que el cliente ha cambiado por
 * otro, no están en el tipo y se quedan como están
 */
export const toTypeAmounts = (
  rows: DraftMealIngredient[],
  typeLines: MealRecipeLine[] | undefined,
  unitsOf: (ingredientId: number) => Pick<CustomIngredient, "units"> | null | undefined,
) => {
  const reset = rows.map((row) => {
    const line =
      row.recipeId === null
        ? undefined
        : typeLines?.find((el) => el.ingredientId === row.ingredientId);
    if (!line) return row;
    if (line.unitId === row.unitId) return { ...row, amount: line.amount };
    const food = unitsOf(row.ingredientId);
    const amount =
      food && unitAmount(food, ingredientGrams(food, line.amount, line.unitId), row.unitId);
    return { ...row, amount: amount ?? row.amount };
  });
  // La base de datos guarda las cantidades con menos decimales que las del tipo
  const isSame = reset.every((row, index) => Math.abs(row.amount - rows[index].amount) < 0.05);
  return isSame ? null : reset;
};
