import type { Macros } from "@src/helpers/macros";
import type PlannedMeal from "@src/helpers/plannedMeal";
import type { TableActions } from "../../../context/actions";
import type { CellView } from "../../../context/state";
import { Cell, Row, type CellOption } from "../@shared/data";
import type { DietProgress } from "./@hooks/mealDiet";
import type { MealRecipeProgress } from "./@hooks/mealRecipe";
import type { MealIngredientChanges } from "./@hooks/saveMeal";

/** Lo que abre una comida además de su editor */
export const MEAL_VIEWS = {
  /** El editor, en la lista de tipos (clic derecho) */
  types: { isBesideCell: false },
  /** El editor, en todas las recetas, para un hueco sin comida */
  recipes: { isBesideCell: false },
  /** La ficha de cantidades (lápiz) */
  amounts: { isBesideCell: true },
  /** Crear la dieta del cliente con la receta, si aún no tiene */
  diet: { isBesideCell: false },
  /** Guardar la comida, con sus adicionales, como receta */
  saveRecipe: { isBesideCell: false },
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

  /** En un hueco sin comida, las recetas sin elegir antes un tipo */
  addRecipe(actions: TableActions) {
    actions.open(this, MEAL_VIEWS.recipes);
  }

  openAmounts(actions: TableActions) {
    if (this.meal) actions.open(this, MEAL_VIEWS.amounts);
  }

  /** Añade la receta a la dieta del cliente o, si no tiene, abre la ventana de crearla */
  addToDiet(actions: TableActions) {
    void actions.addMealToDiet(this);
  }

  /** Crea la dieta del cliente con la receta; devuelve lo que falte por reintentar o null si ha ido bien */
  createDiet(diet: { name: string; isForAll: boolean; progress: DietProgress }, actions: TableActions) {
    return actions.createMealDiet({ cell: this, ...diet });
  }

  openSaveRecipe(actions: TableActions) {
    actions.open(this, MEAL_VIEWS.saveRecipe);
  }

  /** Guarda la comida como receta propia y la deja con ella; devuelve lo que falte por reintentar o null si ha ido bien */
  saveAsRecipe(
    recipe: { name: string; isForAll: boolean; progress: MealRecipeProgress | null },
    actions: TableActions,
  ) {
    return actions.saveMealAsRecipe({ cell: this, ...recipe });
  }

  /** Las recetas por defecto (id negativo, "Comida libre") no son de verdad */
  get hasRecipe() {
    return (this.meal?.recipeId ?? 0) > 0;
  }

  /** Una comida se abre en sus recetas: sin ninguna, abrirla es añadirla */
  override get openLabel() {
    return this.meal && !this.hasRecipe ? "data:dashboardTable.legend.addRecipe" : super.openLabel;
  }

  override get options(): CellOption[] {
    const options: CellOption[] = [
      {
        command: "openTypes",
        label: "data:dashboardTable.legend.openTypes",
        run: (actions) => this.openTypes(actions),
      },
    ];
    // Con comida, aunque no tenga receta, ya las abre la tecla de abrir
    if (this.isLoaded && !this.meal) {
      options.push({
        command: "addRecipe",
        label: "data:dashboardTable.legend.addRecipe",
        run: (actions) => this.addRecipe(actions),
      });
    }
    // Sin las filas de la comida la ficha no se pinta, y no se sabe si lleva adicionales
    if (!this.meal?.ingredients) return options;
    options.push({
      command: "openAmounts",
      label: "data:dashboardTable.legend.openAmounts",
      run: (actions) => this.openAmounts(actions),
    });
    // Una dieta solo guarda recetas: con adicionales, primero hay que guardar la comida como receta
    if (this.meal.extras.length) {
      options.push({
        command: "saveAsRecipe",
        label: "data:dashboardTable.legend.saveAsRecipe",
        run: (actions) => this.openSaveRecipe(actions),
      });
    } else if (this.hasRecipe) {
      options.push({
        command: "addToDiet",
        label: "data:dashboardTable.legend.addToDiet",
        run: (actions) => this.addToDiet(actions),
      });
    }
    return options;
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
