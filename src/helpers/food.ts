import { Macros } from "./macros";

/**
 * Cantidad sin el ruido de decimales de la coma flotante (las de la base de datos son `real`). Vale para todas las
 * unidades: no redondea, eso lo hace la mínima de cada una (`Food.amountFor`)
 */
export const cleanAmount = (amount: number) => Number(amount.toPrecision(6));

/** Unidad de un alimento. Para los macros bastan id y gramos */
type FoodUnit = {
  unit_id: number;
  grams: number | null;
  /** La cantidad más pequeña que se planifica en ella */
  min_scale?: number;
  /** La cantidad con la que se parte en ella: la que se suele pautar */
  default_amount?: number;
};

// Los macros son opcionales: para pasar entre unidades basta con las unidades
type FoodRow<U> = {
  units: U[];
  kcal?: number | null;
  prot?: number | null;
  hc?: number | null;
  fat?: number | null;
};

/** Macros por 100 g de un producto concreto */
type ProductMacros = { kcal: number; prot: number; hc: number; fat: number };

/** Un alimento del catálogo: sus unidades y sus macros por 100 g */
export class Food<U extends FoodUnit> {
  private readonly ingredient: FoodRow<U>;
  readonly per100g: Macros;

  constructor(ingredient: FoodRow<U>) {
    this.ingredient = ingredient;
    const { kcal, prot, hc, fat } = ingredient;
    this.per100g = Macros.from({ kcal: kcal ?? 0, prot: prot ?? 0, hc: hc ?? 0, fat: fat ?? 0 });
  }

  /** La unidad `unitId`; si no la tiene, la primera (gramos si los tiene) */
  unit(unitId?: number): U | undefined {
    const { units } = this.ingredient;
    return units.find((unit) => unit.unit_id === unitId) ?? units[0];
  }

  /** Con qué se añade: su primera unidad (gramos si los tiene) y la cantidad de partida de esa unidad */
  get serving(): { unitId: number; amount: number } | undefined {
    const unit = this.unit();
    return unit?.default_amount ? { unitId: unit.unit_id, amount: unit.default_amount } : undefined;
  }

  /** Gramos que son `amount` en la unidad `unitId` (0 si no tiene ninguna) */
  grams(amount: number, unitId?: number) {
    return amount * (this.unit(unitId)?.grams ?? 0);
  }

  /**
   * `grams` pasados a la unidad `unitId`, redondeados como la base de datos (shared_unit_amount) a su mínima, que es
   * también lo menos que da. undefined si no tiene la unidad
   */
  amountFor(grams: number, unitId: number) {
    const unit = this.ingredient.units.find((el) => el.unit_id === unitId);
    const step = unit?.min_scale;
    if (!unit?.grams || !step) return undefined;
    if (grams <= 0) return 0;
    return cleanAmount(Math.max(step, Math.round(grams / unit.grams / step) * step));
  }

  /** Lo escrito en la unidad `from`, pasado a la unidad `to`; tal cual si no es una cantidad válida */
  convert(text: string, from: number, to: number) {
    const amount = parseAmount(text);
    if (amount === null) return text;
    return String(this.amountFor(this.grams(amount, from), to) ?? text);
  }

  /** Macros de `amount` en la unidad `unitId` */
  macros(amount: number, unitId?: number) {
    return this.per100g.scale(this.grams(amount, unitId) / 100);
  }
}

/**
 * Cantidad escrita, con coma o punto; null si no vale. Con `allowZero`, el 0 vale
 */
export const parseAmount = (text: string, allowZero = false) => {
  if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(text.trim())) return null;
  const value = Number(text.trim().replace(",", "."));
  return value > 0 || allowZero ? value : null;
};

/** El alimento con los macros por 100 g del producto, si lleva uno; las unidades son las suyas */
const withProduct = (ingredient: FoodRow<FoodUnit>, product?: ProductMacros | null) =>
  new Food(product ? { ...product, units: ingredient.units } : ingredient);

/**
 * Macros totales de unas filas de alimentos (de una receta, una comida o un borrador), con sus cantidades. Con
 * `product`, los suyos por 100 g en vez de los del alimento
 */
export const recipeMacros = (
  rows: {
    amount: number;
    unit_id: number;
    ingredient: FoodRow<FoodUnit> | null | undefined;
    product?: ProductMacros | null;
  }[],
) =>
  Macros.sum(
    rows.flatMap(({ amount, unit_id, ingredient, product }) =>
      ingredient ? [withProduct(ingredient, product).macros(amount, unit_id)] : [],
    ),
  );
