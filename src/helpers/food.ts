import { Macros } from "./macros";

/**
 * Cantidad sin el ruido de decimales de la coma flotante (las de la base de datos son `real`). Vale para todas las
 * unidades: no redondea, eso lo hace la mínima de cada una (`Food.amountFor`)
 */
export const cleanAmount = (amount: number) => Number(amount.toPrecision(6));

/** Unidad de un alimento. Con símbolo (g, ml) se mide; sin él se cuenta. Para los macros bastan id y gramos */
type FoodUnit = {
  unit_id: number;
  grams: number | null;
  /** La cantidad más pequeña que se planifica en ella */
  min_scale?: number;
  unit?: { symbol: string | null } | null;
};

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
    return this.ingredient.units.find((unit) => !unit.unit?.symbol) ?? this.unit();
  }

  get gramUnit(): U | undefined {
    return this.ingredient.units.find((unit) => unit.unit?.symbol === "g");
  }

  /** Una ración en la unidad `unitId`: 100 si se mide, 1 si se cuenta. Sin unidades, como en gramos */
  portion(unitId?: number) {
    const unit = this.unit(unitId);
    return !unit || unit.unit?.symbol ? 100 : 1;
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
