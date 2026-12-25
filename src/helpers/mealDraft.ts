import { cleanAmount, Food } from "./food";
import { Macros } from "./macros";
import type { CustomIngredient, DraftMealIngredient } from "@src/services/tanstack/data/ingredients";
import type { MealRecipeLine } from "@src/services/tanstack/user/meals";

/** Lo cambiado en una fila, encima de la de partida */
type Change = {
  /** Lo escrito a mano ("" o "1." son válidos al teclear) */
  text?: string;
  /** Cantidad puesta sin escribir: quitar, reponer, cambiar de unidad o volver a la receta */
  amount?: number;
  unitId?: number;
  /** Gramos de antes de cambiar de unidad: volver a la primera no arrastra el redondeo */
  grams?: number;
  /** Adicional quitado */
  removed?: boolean;
};

export type MealDraftEdits = {
  changes: Readonly<Record<string, Change>>;
  /** Adicionales añadidos en el editor */
  added: readonly DraftMealIngredient[];
};

export type MealDraftRow = DraftMealIngredient & {
  text: string;
  /** false: lo escrito no vale y `amount` es la de antes de escribir */
  isValid: boolean;
};

type FoodOf = (ingredientId: number) => CustomIngredient | null | undefined;

const keyOf = (row: Pick<DraftMealIngredient, "recipeId" | "ingredientId">) =>
  `${row.recipeId ?? "extra"}-${row.ingredientId}`;

/** Cantidad escrita, con coma o punto; null si no vale. Una línea de la receta puede ir a 0 (la quita) */
const parseText = (text: string, isRecipeLine: boolean) => {
  if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(text.trim())) return null;
  const value = Number(text.trim().replace(",", "."));
  return value > 0 || isRecipeLine ? value : null;
};

const toRow = (base: DraftMealIngredient, change: Change = {}): MealDraftRow => {
  const amount = change.amount ?? base.amount;
  const initial = String(cleanAmount(amount));
  const text = change.text ?? initial;
  // Sin tocar, la cantidad guardada y no la que se enseña
  const written = text === initial ? amount : parseText(text, base.recipeId !== null);
  return {
    recipeId: base.recipeId,
    ingredientId: base.ingredientId,
    unitId: change.unitId ?? base.unitId,
    amount: written ?? amount,
    text,
    isValid: written !== null,
  };
};

/**
 * Borrador de las filas de una comida: las líneas de su receta y los adicionales de partida (`base`) y, encima, lo
 * cambiado (`edits`). Inmutable: cada cambio devuelve otro borrador. Como solo guarda los cambios, las líneas que
 * llegan o se refrescan después aparecen sin perderlos, y los de otra receta se conservan aunque no estén en `base`.
 * Una línea de la receta quitada se queda a 0; un adicional quitado desaparece
 */
export class MealDraft {
  static readonly key = keyOf;

  readonly base: readonly DraftMealIngredient[];
  readonly edits: MealDraftEdits;
  readonly rows: readonly MealDraftRow[];

  constructor(base: readonly DraftMealIngredient[], edits: MealDraftEdits = { changes: {}, added: [] }) {
    this.base = base;
    this.edits = edits;
    const { changes, added } = edits;
    const addedKeys = new Set(added.map(keyOf));
    this.rows = [...base.filter((row) => !addedKeys.has(keyOf(row))), ...added]
      .filter((row) => !changes[keyOf(row)]?.removed)
      .map((row) => toRow(row, changes[keyOf(row)]));
  }

  private with(changes: MealDraftEdits["changes"], added = this.edits.added) {
    return new MealDraft(this.base, { changes: { ...this.edits.changes, ...changes }, added });
  }

  write(row: MealDraftRow, text: string) {
    const { amount, unitId } = this.edits.changes[keyOf(row)] ?? {};
    return this.with({ [keyOf(row)]: { amount, unitId, text } });
  }

  /** La misma cantidad de alimento en otra unidad. Si lo escrito no vale, solo cambia la unidad */
  setUnit(row: MealDraftRow, unitId: number, foodOf: FoodOf) {
    const key = keyOf(row);
    const change = this.edits.changes[key];
    const ingredient = foodOf(row.ingredientId);
    if (!ingredient || !row.isValid) return this.with({ [key]: { ...change, unitId } });
    const food = new Food(ingredient);
    const grams = change?.grams ?? food.grams(row.amount, row.unitId);
    return this.with({ [key]: { amount: food.amountFor(grams, unitId) ?? row.amount, unitId, grams } });
  }

  remove(row: MealDraftRow) {
    const key = keyOf(row);
    return row.recipeId === null
      ? this.with({ [key]: { removed: true } }, this.edits.added.filter((el) => keyOf(el) !== key))
      : this.with({ [key]: { amount: 0, unitId: row.unitId } });
  }

  /**
   * Vuelve a poner una línea quitada: con su cantidad y su unidad en `saved`, si allí no estaba quitada; si no, con
   * la de la receta en el objetivo (`mealLines`), y si tampoco la hay, con la de partida de su unidad
   */
  restore(
    row: MealDraftRow,
    foodOf: FoodOf,
    mealLines?: MealRecipeLine[],
    saved: MealDraft = new MealDraft(this.base),
  ) {
    const before = saved.rows.find((el) => keyOf(el) === keyOf(row));
    const line = mealLines?.find((el) => el.ingredientId === row.ingredientId);
    const source = [before, line].find((el) => el && el.amount > 0);
    const food = foodOf(row.ingredientId);
    const fallback = food ? new Food(food).unit(row.unitId)?.default_amount : undefined;
    const { amount, unitId } = source ?? { amount: fallback, unitId: row.unitId };
    // Sin el alimento no se sabe cuánto ponerle
    if (amount === undefined) return this;
    return this.with({ [keyOf(row)]: { amount, unitId } });
  }

  add(row: DraftMealIngredient) {
    const key = keyOf(row);
    const changes = { ...this.edits.changes };
    delete changes[key];
    const added = [...this.edits.added.filter((el) => keyOf(el) !== key), row];
    return new MealDraft(this.base, { changes, added });
  }

  /**
   * Las líneas con las cantidades que la receta lleva en el objetivo de la comida, o null si ya las tienen. Cada línea
   * sigue en su unidad, que puede ser la que eligió el cliente. Los adicionales, y un alimento que el cliente ha
   * cambiado por otro, no están en `mealLines` y se quedan como están
   */
  toRecipe(mealLines: MealRecipeLine[] | undefined, foodOf: FoodOf) {
    let isDifferent = false;
    const changes: Record<string, Change> = {};
    this.rows.forEach((row) => {
      if (row.recipeId === null) return;
      const line = mealLines?.find((el) => el.ingredientId === row.ingredientId);
      let amount = row.amount;
      if (line?.unitId === row.unitId) amount = line.amount;
      else if (line) {
        const ingredient = foodOf(row.ingredientId);
        const food = ingredient && new Food(ingredient);
        amount = food?.amountFor(food.grams(line.amount, line.unitId), row.unitId) ?? amount;
      }
      // La base de datos guarda las cantidades con menos decimales que las de la receta
      isDifferent ||= Math.abs(amount - row.amount) >= 0.05;
      changes[keyOf(row)] = { amount, unitId: row.unitId };
    });
    return isDifferent ? this.with(changes) : null;
  }

  /** La comida no es la receta tal cual: gramos cambiados o alimentos añadidos */
  isModified(mealLines: MealRecipeLine[] | undefined, foodOf: FoodOf) {
    return this.rows.some((row) => row.recipeId === null) || this.toRecipe(mealLines, foodOf) !== null;
  }

  get isValid() {
    return this.rows.every((row) => row.isValid);
  }

  /** Si guardar este borrador dejaría la comida como `other` */
  sameAs(other: MealDraft) {
    const others = new Map(other.rows.map((row) => [keyOf(row), row]));
    return (
      this.rows.length === other.rows.length &&
      this.rows.every((row) => {
        const before = others.get(keyOf(row));
        return (
          !!before &&
          before.isValid === row.isValid &&
          before.amount === row.amount &&
          before.unitId === row.unitId &&
          (row.isValid || before.text === row.text)
        );
      })
    );
  }

  get isDirty() {
    return !this.sameAs(new MealDraft(this.base));
  }

  /**
   * Macros de las filas; lo que no vale no suma. Sin líneas de receta (no encaja ninguna, o comida libre) se añaden
   * `withoutLines`, las que la comida cuenta sin salir de ninguna fila
   */
  macros(foodOf: FoodOf, withoutLines?: Macros) {
    const sum = Macros.sum(
      this.rows.flatMap((row) => {
        const food = foodOf(row.ingredientId);
        return food && row.isValid ? [new Food(food).macros(row.amount, row.unitId)] : [];
      }),
    );
    return withoutLines && !this.rows.some((row) => row.recipeId !== null) ? sum.add(withoutLines) : sum;
  }

  /** Las filas que se guardan */
  toSave(): DraftMealIngredient[] {
    return this.rows.map(({ recipeId, ingredientId, amount, unitId }) => ({
      recipeId,
      ingredientId,
      amount,
      unitId,
    }));
  }
}
