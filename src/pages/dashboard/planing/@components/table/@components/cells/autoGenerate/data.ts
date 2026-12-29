import type { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";
import type { TableActions } from "../../../context/actions";
import { Cell, Row } from "../@shared/data";

type UserMeal = NonNullable<ReturnType<typeof useFetchPlaningMealsForDate>["data"]>[number];

/** Fila del botón de generar las comidas de cada día */
export class AutoGenerateRow extends Row<AutoGenerateCell> {
  // Por fecha ("YYYY-MM-DD"): kcal de entreno y kcal de las comidas
  private trainingKcal: Map<string, number | null>;
  private kcal: Map<string, number>;
  // Comidas de la semana
  private meals: UserMeal[];

  constructor(props: {
    label: string;
    trainingKcal: Map<string, number | null>;
    meals: UserMeal[];
    kcal: Map<string, number>;
  }) {
    const { label, trainingKcal, meals, kcal } = props;
    super({ id: "INPUT_AUTO_GENERATE", label });
    this.trainingKcal = trainingKcal;
    this.meals = meals;
    this.kcal = kcal;
  }

  protected override createCell(date: string) {
    return new AutoGenerateCell(this, date, {
      trainingKcal: this.trainingKcal.get(date) ?? 0,
      meals: this.meals.filter((meal) => meal.date === date),
      kcal: this.kcal.get(date) ?? 0,
    });
  }
}

export class AutoGenerateCell extends Cell {
  readonly trainingKcal: number;
  readonly meals: UserMeal[];
  // Kcal de la base de datos (receta y adicionales), como el total del día
  readonly kcal: number;

  constructor(
    row: AutoGenerateRow,
    date: string,
    data: { trainingKcal: number; meals: UserMeal[]; kcal: number },
  ) {
    super(row, date);
    this.trainingKcal = data.trainingKcal;
    this.meals = data.meals;
    this.kcal = data.kcal;
  }

  /**
   * Genera las comidas `mealIds` del día. Devuelve las que siguen sin fila y si ha cambiado alguna
   * pauta. Si la RPC falla, rechaza
   */
  async generate(mealIds: number[], actions: TableActions) {
    // Macros pautadas antes de generar, para saber si la RPC llegó a cambiar algo.
    const macrosKey = (meal: { carbs: number | null; protein: number | null; fat: number | null }) =>
      `${meal.carbs}/${meal.protein}/${meal.fat}`;
    const previousMacros = new Map(
      this.meals.map((meal) => [meal.meal_id, macrosKey(meal)]),
    );

    const result = await actions.generateDay({
      date: this.day,
      mealIds,
      trainingKcal: this.trainingKcal,
    });

    // Una comida seleccionada que sigue sin fila no tenía historial o el objetivo no la necesitaba.
    const resultIds = new Set(result.map((meal) => meal.meal_id));
    return {
      missingIds: mealIds.filter((id) => !resultIds.has(id)),
      hasChanges: result.some((meal) => previousMacros.get(meal.meal_id) !== macrosKey(meal)),
    };
  }
}
