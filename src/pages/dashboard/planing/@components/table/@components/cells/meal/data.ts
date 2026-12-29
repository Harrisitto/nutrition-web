import type PlannedMeal from "@src/helpers/plannedMeal";
import type { TableActions } from "../../../context/actions";
import { Cell, Row } from "../@shared/data";

/** Fila de una comida (desayuno, comida...) a lo largo de la semana */
export class MealRow extends Row<MealCell> {
  readonly mealId: number;
  // Fecha ("YYYY-MM-DD") -> comida de ese día
  private meals: Map<string, PlannedMeal>;

  constructor(mealId: number, label: string, meals: PlannedMeal[]) {
    super({ id: "INPUT_MEAL", label });
    this.mealId = mealId;
    this.meals = new Map(meals.map((meal) => [meal.date, meal]));
  }

  override getCellId(date: string) {
    return `${this.getRowId()}.${date}.${this.mealId}`;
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

  // Un hueco sin comida no tiene nada que copiar (como al arrastrar)
  override get canCopy() {
    return !!this.meal;
  }

  /** Sin un tipo cercano, el nombre de la receta, como en la celda */
  protected override get detail() {
    return this.meal?.typeName || this.meal?.recipeName || "";
  }

  // La RPC copia lo que haya en ese momento en el origen: tipo, receta, comentario e ingredientes
  override paste(from: Cell, actions: TableActions) {
    if (!(from instanceof MealCell)) return;
    actions.copyMeal({
      from: { date: from.date, mealId: from.mealId },
      to: [{ date: this.date, mealId: this.mealId }],
    });
  }
}
