import type { Macros } from "@src/helpers/macros";
import type PlannedMeal from "@src/helpers/plannedMeal";
import type { TableActions } from "../../../context/actions";
import type { CellView } from "../../../context/state";
import { Cell, Row } from "../@shared/data";
import type { MealIngredientChanges } from "./@hooks/saveMeal";

/** Lo que abre una comida además de su editor */
export const MEAL_VIEWS = {
  /** El editor, en la lista de tipos (clic derecho) */
  types: { isBesideCell: false },
  /** La ficha de cantidades (lápiz) */
  amounts: { isBesideCell: true },
} satisfies Record<string, CellView>;

/** Fila de una comida (desayuno, comida...) a lo largo de la semana */
export class MealRow extends Row<MealCell> {
  readonly mealId: number;
  /** Ya han llegado las comidas de la semana */
  readonly isLoaded: boolean;
  // Fecha ("YYYY-MM-DD") -> comida de ese día
  private meals: Map<string, PlannedMeal>;

  constructor(mealId: number, label: string, meals: PlannedMeal[], isLoaded: boolean) {
    super({ id: "INPUT_MEAL", label });
    this.mealId = mealId;
    this.isLoaded = isLoaded;
    this.meals = new Map(meals.map((meal) => [meal.date, meal]));
  }

  override getCellId(date: string) {
    return `${this.getRowId()}.${date}.${this.mealId}`;
  }

  /** Si algún día de la semana tiene comida, todas las celdas reservan sus dos líneas para que no se descuadren */
  get hasMeals() {
    return this.meals.size > 0;
  }

  protected override createCell(date: string) {
    return new MealCell(this, date, this.meals.get(date));
  }
}

export class MealCell extends Cell {
  declare readonly row: MealRow;
  /** La comida de ese día, o undefined si no hay */
  readonly meal?: PlannedMeal;

  constructor(row: MealRow, date: string, meal?: PlannedMeal) {
    super(row, date);
    this.meal = meal;
  }

  get mealId() {
    return this.row.mealId;
  }

  /** false: aún no se sabe si el día tiene comida */
  get isLoaded() {
    return this.row.isLoaded;
  }

  /**
   * Guarda la comida y, si se han tocado, sus ingredientes. `target` undefined: no cambia la pauta. El comentario
   * se guarda recortado y vacío es NULL. false si algo falla
   */
  save(
    {
      target,
      recipeId,
      isFixed,
      comment,
      changes,
    }: {
      target?: Macros | null;
      recipeId: number | null;
      isFixed: boolean;
      comment: string;
      changes?: MealIngredientChanges;
    },
    actions: TableActions,
  ) {
    return actions.saveMeal({
      date: this.day,
      mealId: this.mealId,
      meal: { target, recipe_id: recipeId, is_fixed_recipe: isFixed, recipe_comment: comment.trim() || null },
      changes,
    });
  }

  /** Guarda las cantidades y el candado de la comida puesta, sin tocar su pauta ni su comentario */
  saveAmounts(
    { isFixed, changes }: { isFixed: boolean; changes?: MealIngredientChanges },
    actions: TableActions,
  ) {
    if (!this.meal) return Promise.resolve(false);
    return actions.saveMeal({
      date: this.day,
      mealId: this.mealId,
      // Con la misma receta la base de datos no toca las cantidades
      meal:
        isFixed !== this.meal.isFixed
          ? { recipe_id: this.meal.recipeId, is_fixed_recipe: isFixed }
          : undefined,
      changes,
    });
  }

  remove(actions: TableActions) {
    return actions.deleteMeal({ date: this.day, mealId: this.mealId });
  }

  /** El editor en la lista de tipos, aunque ya tenga uno */
  openTypes(actions: TableActions) {
    actions.open(this, MEAL_VIEWS.types);
  }

  openAmounts(actions: TableActions) {
    if (this.meal) actions.open(this, MEAL_VIEWS.amounts);
  }

  // Un hueco sin comida no tiene nada que copiar (como al arrastrar)
  override get canCopy() {
    return !!this.meal;
  }

  // La RPC copia lo que haya en ese momento en el origen. Con Mayús, tal cual, con su receta y su candado
  // Todos los destinos en una llamada: una sola mutación y un solo aviso
  override copyTo(targets: Cell[], actions: TableActions, withShift: boolean) {
    actions.copyMeal({
      from: { date: this.date, mealId: this.mealId },
      to: targets
        .filter((target) => target instanceof MealCell)
        .map(({ date, mealId }) => ({ date, mealId })),
      keepRecipe: withShift,
    });
  }
}
