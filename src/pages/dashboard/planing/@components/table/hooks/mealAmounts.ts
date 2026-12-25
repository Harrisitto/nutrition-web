import { Food, Unit } from "@src/helpers/food";
import {
  type CustomIngredient,
  type DraftMealIngredient,
} from "@src/services/tanstack/data/ingredients";
import type { MealRecipeLine } from "@src/services/tanstack/user/meals";

/** Cantidades escritas a mano, por fila (`amountKey`). Las que no se han tocado no están */
export type AmountTexts = Record<string, string>;

export const amountKey = (row: DraftMealIngredient) =>
  `${row.recipeId ?? "extra"}-${row.ingredientId}`;

const initialText = (row: DraftMealIngredient) => String(Unit.round(row.amount, row.unitId));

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
    // Una línea de la receta a 0 está quitada: se ve como tal y se guarda a 0 con las demás
    fields,
    isInvalid: fields.some((field) => field.amount === null),
    draft: fields.map(({ row, amount }) => ({ ...row, amount: amount ?? row.amount })),
  };
};

/** Quita un alimento: un adicional sale de las filas; una línea de la receta se queda a 0 (quitada) */
export const withoutRow = (rows: DraftMealIngredient[], row: DraftMealIngredient) =>
  row.recipeId === null
    ? rows.filter((el) => amountKey(el) !== amountKey(row))
    : rows.map((el) => (amountKey(el) === amountKey(row) ? { ...el, amount: 0 } : el));

/**
 * Vuelve a poner una línea quitada: con su cantidad guardada y su unidad, si no estaba quitada al abrir; si no, con
 * la de la receta en el objetivo (`mealLines`), y si tampoco la hay, con una ración de referencia en su unidad
 */
export const withRestoredRow = (
  rows: DraftMealIngredient[],
  row: DraftMealIngredient,
  saved: DraftMealIngredient[],
  mealLines: MealRecipeLine[] | undefined,
  unitsOf: (ingredientId: number) => Pick<CustomIngredient, "units"> | null | undefined,
) => {
  const before = saved.find((el) => amountKey(el) === amountKey(row));
  const line = mealLines?.find((el) => el.ingredientId === row.ingredientId);
  const food = unitsOf(row.ingredientId);
  const restored =
    before && before.amount > 0
      ? { amount: before.amount, unitId: before.unitId }
      : line && line.amount > 0
        ? { amount: line.amount, unitId: line.unitId }
        : { amount: Unit.portion(food ? new Food(food).unit(row.unitId)?.unit_id : undefined), unitId: row.unitId };
  return rows.map((el) => (amountKey(el) === amountKey(row) ? { ...el, ...restored } : el));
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
 * Las filas con las cantidades que la receta lleva en el objetivo de la comida, o null si ya las tienen. Cada línea
 * sigue en su unidad, que puede ser la que eligió el cliente. Los adicionales, y un alimento que el cliente ha
 * cambiado por otro, no están en `mealLines` y se quedan como están
 */
export const toRecipeAmounts = (
  rows: DraftMealIngredient[],
  mealLines: MealRecipeLine[] | undefined,
  unitsOf: (ingredientId: number) => Pick<CustomIngredient, "units"> | null | undefined,
) => {
  const reset = rows.map((row) => {
    const line =
      row.recipeId === null
        ? undefined
        : mealLines?.find((el) => el.ingredientId === row.ingredientId);
    if (!line) return row;
    if (line.unitId === row.unitId) return { ...row, amount: line.amount };
    const food = unitsOf(row.ingredientId);
    const converter = food && new Food(food);
    const amount = converter?.amountFor(converter.grams(line.amount, line.unitId), row.unitId);
    return { ...row, amount: amount ?? row.amount };
  });
  // La base de datos guarda las cantidades con menos decimales que las de la receta
  const isSame = reset.every((row, index) => Math.abs(row.amount - rows[index].amount) < 0.05);
  return isSame ? null : reset;
};
