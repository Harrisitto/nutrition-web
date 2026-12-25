import { Macros } from "./macros";

/** Unidades fijas de public_recipes.all_units. Solo aquí se sabe qué ids son g y ml */
export class Unit {
  static readonly GRAMS = 1;
  private static readonly MILLILITRES = 2;

  /** g o ml: se miden; las demás se cuentan (unidades, tazas, lonchas...) */
  static isMeasure(id: number | undefined) {
    return id === Unit.GRAMS || id === Unit.MILLILITRES;
  }

  /** Abreviatura de g y ml; las demás se llaman por su nombre del catálogo */
  static symbol(id: number | undefined) {
    return id === Unit.GRAMS ? "g" : id === Unit.MILLILITRES ? "ml" : undefined;
  }

  /** Una ración en esa unidad: 100 g o ml, o 1 unidad. Sin unidad, como en gramos */
  static portion(id: number | undefined) {
    return id === undefined || Unit.isMeasure(id) ? 100 : 1;
  }

  /** Cantidad para enseñar: en g o ml con un decimal; en las demás unidades con dos (1,75 tazas) */
  static round(amount: number, id: number | undefined) {
    const factor = Unit.isMeasure(id) ? 10 : 100;
    return Math.round(amount * factor) / factor;
  }
}

type FoodUnit = { unit_id: number; grams: number | null; min_scale?: number | null };

// Los macros son opcionales: para pasar entre unidades basta con las unidades
type FoodRow<U> = {
  units: U[];
  kcal?: number | null;
  prot?: number | null;
  hc?: number | null;
  fat?: number | null;
};

/** Un alimento del catálogo: sus unidades y sus macros por 100 g */
export class Food<U extends FoodUnit> {
  private readonly ingredient: FoodRow<U>;

  constructor(ingredient: FoodRow<U>) {
    this.ingredient = ingredient;
  }

  /** La unidad `unitId`; si no la tiene, la primera (gramos si los tiene) */
  unit(unitId?: number): U | undefined {
    const { units } = this.ingredient;
    return units.find((unit) => unit.unit_id === unitId) ?? units[0];
  }

  /** Con la que se añade: la primera de contar y, si no tiene, la primera */
  get defaultUnit(): U | undefined {
    return this.ingredient.units.find((unit) => !Unit.isMeasure(unit.unit_id)) ?? this.unit();
  }

  get hasGrams() {
    return this.ingredient.units.some((unit) => unit.unit_id === Unit.GRAMS);
  }

  /** Gramos que son `amount` en la unidad `unitId` (0 si no tiene ninguna) */
  grams(amount: number, unitId?: number) {
    return amount * (this.unit(unitId)?.grams ?? 0);
  }

  /**
   * `grams` pasados a la unidad `unitId`, redondeados como la base de datos (shared_unit_amount): las de contar,
   * a su fracción mínima; g y ml, de 5 en 5, de 1 en 1 o de 0,1 en 0,1. undefined si no tiene la unidad
   */
  amountFor(grams: number, unitId: number) {
    const unit = this.ingredient.units.find((el) => el.unit_id === unitId);
    if (!unit?.grams) return undefined;
    if (grams <= 0) return 0;
    const amount = grams / unit.grams;
    const step = !Unit.isMeasure(unitId) ? unit.min_scale || 1 : amount >= 25 ? 5 : amount >= 1 ? 1 : 0.1;
    return Math.round(Math.max(step, Math.round(amount / step) * step) * 100) / 100;
  }

  /** Macros de `amount` en la unidad `unitId` */
  macros(amount: number, unitId?: number) {
    const { kcal, prot, hc, fat } = this.ingredient;
    return Macros.from({ kcal: kcal ?? 0, prot: prot ?? 0, hc: hc ?? 0, fat: fat ?? 0 }).scale(
      this.grams(amount, unitId) / 100,
    );
  }
}

/** Macros totales de las filas de una receta, con sus cantidades */
export const recipeMacros = (
  rows: { amount: number; unit_id: number; ingredient: FoodRow<FoodUnit> | null }[],
) =>
  Macros.sum(
    rows.flatMap(({ amount, unit_id, ingredient }) =>
      ingredient ? [new Food(ingredient).macros(amount, unit_id)] : [],
    ),
  );
