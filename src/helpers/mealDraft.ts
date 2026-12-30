import { cleanAmount, Food, parseAmount, recipeMacros } from "./food";
import type { Macros } from "./macros";
import type { FoodProduct } from "@src/services/tanstack/data/foodProducts";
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
  /** Producto puesto o quitado (null); undefined: el de partida */
  product?: FoodProduct | null;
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
  /** La fila de partida; un alimento añadido no la tiene */
  initial?: { amount: number; unitId: number; product: FoodProduct | null };
};

/** Lo que el borrador no cambia pero necesita saber de la comida */
export type MealDraftContext = {
  foodOf: (ingredientId: number) => CustomIngredient | null | undefined;
  /** Cantidades que la receta lleva en el objetivo de la comida */
  mealLines?: MealRecipeLine[];
};

const keyOf = (row: Pick<DraftMealIngredient, "recipeId" | "ingredientId">) =>
  `${row.recipeId ?? "extra"}-${row.ingredientId}`;

const toRow = (from: DraftMealIngredient, change: Change, initial?: DraftMealIngredient): MealDraftRow => {
  const amount = change.amount ?? from.amount;
  const shown = String(cleanAmount(amount));
  const text = change.text ?? shown;
  // Sin tocar, la cantidad guardada y no la que se enseña. Una línea de la receta puede ir a 0: la quita
  const written = text === shown ? amount : parseAmount(text, from.recipeId !== null);
  return {
    recipeId: from.recipeId,
    ingredientId: from.ingredientId,
    unitId: change.unitId ?? from.unitId,
    amount: written ?? amount,
    text,
    isValid: written !== null,
    product: change.product === undefined ? from.product : change.product,
    initial: initial && { amount: initial.amount, unitId: initial.unitId, product: initial.product },
  };
};

/**
 * Borrador de las filas de una comida: las líneas de su receta y los adicionales de partida (`base`) y, encima, lo
 * cambiado (`edits`). Inmutable: cada cambio devuelve otro borrador. Como solo guarda los cambios, las líneas que
 * llegan o se refrescan después aparecen sin perderlos, y los de otra receta se conservan aunque no estén en `base`.
 * Las líneas de la receta van en la unidad de cada una, que puede ser la que eligió el cliente.
 * Una línea de la receta quitada se queda a 0; un adicional quitado desaparece.
 * Una fila puede llevar un producto concreto: solo cambia sus macros y se conserva con el resto de cambios
 */
export class MealDraft {
  static readonly key = keyOf;

  /** Una línea de la receta quitada: sigue en la lista, a 0 */
  static isRemoved(row: MealDraftRow) {
    return row.recipeId !== null && row.isValid && row.amount === 0;
  }

  readonly base: readonly DraftMealIngredient[];
  readonly edits: MealDraftEdits;
  readonly rows: readonly MealDraftRow[];
  /**
   * Alguna línea de la receta no lleva la cantidad que tendría en el objetivo (`applyRecipe` la pone). Los
   * adicionales, y un alimento que el cliente ha cambiado por otro, no están en `mealLines` y no cuentan
   */
  readonly differsFromRecipe: boolean;
  private readonly context: MealDraftContext;

  constructor(
    base: readonly DraftMealIngredient[],
    context: MealDraftContext,
    edits: MealDraftEdits = { changes: {}, added: [] },
  ) {
    this.base = base;
    this.context = context;
    this.edits = edits;
    const { changes, added } = edits;
    const initials = new Map(base.map((row) => [keyOf(row), row]));
    const addedKeys = new Set(added.map(keyOf));
    this.rows = [...base.filter((row) => !addedKeys.has(keyOf(row))), ...added]
      .filter((row) => !changes[keyOf(row)]?.removed)
      .map((row) => toRow(row, changes[keyOf(row)] ?? {}, initials.get(keyOf(row))));
    // La base de datos guarda las cantidades con menos decimales que las de la receta
    this.differsFromRecipe = this.recipeRows.some((row) => Math.abs(this.recipeAmount(row) - row.amount) >= 0.05);
  }

  private get recipeRows() {
    return this.rows.filter((row) => row.recipeId !== null);
  }

  private food(ingredientId: number) {
    const ingredient = this.context.foodOf(ingredientId);
    return ingredient ? new Food(ingredient) : undefined;
  }

  private lineOf(row: MealDraftRow) {
    return this.context.mealLines?.find((line) => line.ingredientId === row.ingredientId);
  }

  /** La cantidad de la línea en el objetivo, en la unidad de la fila; si no se sabe, la que tiene */
  private recipeAmount(row: MealDraftRow) {
    const line = this.lineOf(row);
    if (!line) return row.amount;
    if (line.unitId === row.unitId) return line.amount;
    const food = this.food(row.ingredientId);
    return food?.amountFor(food.grams(line.amount, line.unitId), row.unitId) ?? row.amount;
  }

  private with(changes: MealDraftEdits["changes"], added = this.edits.added) {
    return new MealDraft(this.base, this.context, { changes: { ...this.edits.changes, ...changes }, added });
  }

  /** Lo cambiado en una fila sustituye a lo anterior, salvo el producto, que se conserva */
  private withAmount(row: MealDraftRow, change: Omit<Change, "product">): Change {
    return { ...change, product: this.edits.changes[keyOf(row)]?.product };
  }

  write(row: MealDraftRow, text: string) {
    const { amount, unitId } = this.edits.changes[keyOf(row)] ?? {};
    return this.with({ [keyOf(row)]: this.withAmount(row, { amount, unitId, text }) });
  }

  /** Pone o quita (null) el producto de una fila, sin tocar lo demás cambiado en ella */
  setProduct(row: MealDraftRow, product: FoodProduct | null) {
    const key = keyOf(row);
    return this.with({ [key]: { ...this.edits.changes[key], product } });
  }

  /** La misma cantidad de alimento en otra unidad. Si lo escrito no vale, solo cambia la unidad */
  setUnit(row: MealDraftRow, unitId: number) {
    const key = keyOf(row);
    const change = this.edits.changes[key];
    const food = this.food(row.ingredientId);
    if (!food || !row.isValid) return this.with({ [key]: { ...change, unitId } });
    const grams = change?.grams ?? food.grams(row.amount, row.unitId);
    const amount = food.amountFor(grams, unitId) ?? row.amount;
    return this.with({ [key]: this.withAmount(row, { amount, unitId, grams }) });
  }

  remove(row: MealDraftRow) {
    const key = keyOf(row);
    return row.recipeId === null
      ? this.with({ [key]: { removed: true } }, this.edits.added.filter((el) => keyOf(el) !== key))
      : this.with({ [key]: this.withAmount(row, { amount: 0, unitId: row.unitId }) });
  }

  /**
   * Vuelve a poner una línea quitada: como era de partida o, si ya estaba quitada, como la lleva la receta, y si
   * tampoco se sabe, con la cantidad de partida de su unidad
   */
  restore(row: MealDraftRow) {
    const source = [row.initial, this.lineOf(row)].find((el) => el && el.amount > 0);
    const amount = source?.amount ?? this.food(row.ingredientId)?.unit(row.unitId)?.default_amount;
    // Sin el alimento no se sabe cuánto ponerle
    if (amount === undefined) return this;
    return this.with({ [keyOf(row)]: this.withAmount(row, { amount, unitId: source?.unitId ?? row.unitId }) });
  }

  add(row: DraftMealIngredient) {
    const key = keyOf(row);
    const changes = { ...this.edits.changes };
    delete changes[key];
    const added = [...this.edits.added.filter((el) => keyOf(el) !== key), row];
    return new MealDraft(this.base, this.context, { changes, added });
  }

  /** Este borrador con lo tocado en `editor`, que es otro abierto sobre sus filas (`new MealDraft(this.rows, …)`) */
  take(editor: MealDraft) {
    const withAdded = editor.edits.added.reduce<MealDraft>((draft, row) => draft.add(row), this);
    const changes = Object.entries(editor.edits.changes).map(([key, change]) => {
      const row = editor.rows.find((el) => keyOf(el) === key);
      // La fila entera: en el editor, lo que no se ha tocado sale de las filas de este, no de su `base`
      const whole = row && { amount: row.amount, unitId: row.unitId, text: row.text, product: row.product };
      return [key, { ...change, ...whole }];
    });
    return withAdded.with(Object.fromEntries(changes));
  }

  /** Las líneas de la receta, con las cantidades que lleva en el objetivo y cada una en su unidad */
  applyRecipe() {
    const changes = this.recipeRows.map((row) => [
      keyOf(row),
      this.withAmount(row, { amount: this.recipeAmount(row), unitId: row.unitId }),
    ]);
    return this.with(Object.fromEntries(changes));
  }

  /** La comida no es la receta tal cual: gramos cambiados, alimentos añadidos o productos puestos */
  get isModified() {
    return this.differsFromRecipe || this.rows.some((row) => row.recipeId === null || !!row.product);
  }

  get isValid() {
    return this.rows.every((row) => row.isValid);
  }

  /** Si guardar cambiaría algo: hay filas añadidas, quitadas o distintas de como eran */
  get isDirty() {
    return (
      this.rows.length !== this.base.length ||
      this.rows.some(
        (row) =>
          !row.isValid ||
          row.amount !== row.initial?.amount ||
          row.unitId !== row.initial.unitId ||
          row.product?.barcode !== row.initial.product?.barcode,
      )
    );
  }

  /**
   * Macros de las filas; lo que no vale no suma. Sin líneas de receta (no encaja ninguna, o comida libre) se añaden
   * `withoutLines`, las que la comida cuenta sin salir de ninguna fila
   */
  macros(withoutLines?: Macros) {
    const sum = recipeMacros(
      this.rows
        .filter((row) => row.isValid)
        .map((row) => ({
          amount: row.amount,
          unit_id: row.unitId,
          ingredient: this.context.foodOf(row.ingredientId),
          product: row.product,
        })),
    );
    return withoutLines && this.recipeRows.length === 0 ? sum.add(withoutLines) : sum;
  }

  /** Las filas que se guardan */
  toSave(): DraftMealIngredient[] {
    return this.rows.map(({ recipeId, ingredientId, amount, unitId, product }) => ({
      recipeId,
      ingredientId,
      amount,
      unitId,
      product,
    }));
  }
}
