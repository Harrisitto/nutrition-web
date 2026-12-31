import type { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";
import type { TableActions } from "../../../context/actions";
import { Cell, Row } from "../@shared/data";

type UserMeal = NonNullable<ReturnType<typeof useFetchPlaningMealsForDate>["data"]>[number];

/** Macros de una comida (user_planning_meals_macros): receta y adicionales */
type MealMacros = { date: string | null; meal_id: number | null; kcal: number | null };

/** Fila del botón de generar las comidas de cada día */
export class AutoGenerateRow extends Row<AutoGenerateCell> {
  // Por fecha ("YYYY-MM-DD"): kcal de entreno
  private trainingKcal: Map<string, number | null>;
  // Comidas de la semana y sus macros
  private meals: UserMeal[];
  private mealMacros: MealMacros[];

  constructor(props: {
    label: string;
    trainingKcal: Map<string, number | null>;
    meals: UserMeal[];
    mealMacros: MealMacros[];
  }) {
    const { label, trainingKcal, meals, mealMacros } = props;
    super({ id: "INPUT_AUTO_GENERATE", label });
    this.trainingKcal = trainingKcal;
    this.meals = meals;
    this.mealMacros = mealMacros;
  }

  protected override createCell(date: string) {
    return new AutoGenerateCell(this, date, {
      trainingKcal: this.trainingKcal.get(date) ?? 0,
      meals: this.meals.filter((meal) => meal.date === date),
      mealKcal: new Map(
        this.mealMacros
          .filter((meal) => meal.date === date)
          .map((meal) => [Number(meal.meal_id), Number(meal.kcal ?? 0)]),
      ),
    });
  }
}

export class AutoGenerateCell extends Cell {
  readonly trainingKcal: number;
  readonly meals: UserMeal[];
  // Kcal de cada comida (receta y adicionales), las mismas que suman el total del día
  readonly mealKcal: Map<number, number>;
  readonly kcal: number;

  constructor(
    row: AutoGenerateRow,
    date: string,
    data: { trainingKcal: number; meals: UserMeal[]; mealKcal: Map<number, number> },
  ) {
    super(row, date);
    this.trainingKcal = data.trainingKcal;
    this.meals = data.meals;
    this.mealKcal = data.mealKcal;
    this.kcal = Array.from(data.mealKcal.values()).reduce((total, kcal) => total + kcal, 0);
  }

  /**
   * Genera las comidas `mealIds` del día. Devuelve las que siguen sin fila, las que se han quedado sin
   * receta y si ha cambiado alguna. Si la RPC falla, rechaza
   */
  async generate(mealIds: number[], actions: TableActions) {
    // Receta y macros pautadas antes de generar, para saber si la RPC llegó a cambiar algo.
    const mealKey = (meal: {
      recipe_id: number | null;
      carbs: number | null;
      protein: number | null;
      fat: number | null;
    }) => `${meal.recipe_id}/${meal.carbs}/${meal.protein}/${meal.fat}`;
    const previous = new Map(this.meals.map((meal) => [meal.meal_id, mealKey(meal)]));

    const result = await actions.generateDay({
      date: this.day,
      mealIds,
      trainingKcal: this.trainingKcal,
    });

    // Una comida seleccionada que sigue sin fila no tiene historial suficiente.
    const resultIds = new Set(result.map((meal) => meal.meal_id));
    return {
      missingIds: mealIds.filter((id) => !resultIds.has(id)),
      // Ninguna receta del cliente escala a sus macros
      noRecipeIds: result.flatMap((meal) =>
        meal.meal_id !== null && mealIds.includes(meal.meal_id) && meal.recipe_id === null
          ? [meal.meal_id]
          : [],
      ),
      hasChanges: result.some((meal) => previous.get(meal.meal_id) !== mealKey(meal)),
    };
  }
}
