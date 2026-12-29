import { Macros } from "@src/helpers/macros";
import {
  filterMealIngredients,
  type MealIngredient,
} from "@src/services/tanstack/data/ingredients";
import type { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";

type MealRow = NonNullable<ReturnType<typeof useFetchPlaningMealsForDate>["data"]>[number];
/** Kcal de una comida calculadas en la base de datos (receta y adicionales) */
type MealKcal = { date: string | null; meal_id: number | null; kcal: number | null };

/** Todo lo que se sabe de una comida planificada en un día */
export default class PlannedMeal {
  date: string;
  mealId: number;
  /** Nombre del tipo más cercano a las macros pautadas; vacío si ninguno lo está */
  typeName: string;
  /** El id de ese tipo; null si ninguno está cerca */
  typeId: number | null;
  /** Macros pautadas; null sin pauta («Receta propia») */
  prescribed: Macros | null;
  /** null: sin receta a la vista (comida libre) */
  recipeId: number | null;
  recipeName: string;
  /** Con candado: el cliente no puede cambiar la receta */
  isFixed: boolean;
  /** Comentario del nutricionista sobre la receta; vacío si no hay */
  comment: string;
  /** Las calculadas en la base de datos; mientras no llegan, las pautadas */
  kcal: number;
  /** Todas las filas de la comida (líneas de la receta y adicionales); null: todavía no han llegado */
  ingredients: MealIngredient[] | null;
  /** Alimentos añadidos (recipe_id NULL): no son líneas de la receta */
  extras: MealIngredient[];

  private constructor(row: MealRow, ingredients: MealIngredient[] | null, kcal: number | undefined, freeLabel: string) {
    this.date = row.date ?? "";
    this.mealId = row.meal_id;
    this.typeName = row.type?.name ?? "";
    this.typeId = row.type?.id ?? null;
    this.prescribed = Macros.prescribed(row);
    this.recipeId = row.recipe?.id ?? null;
    // Receta que no se puede ver: el nombre del tipo, si lo hay
    this.recipeName = (row.recipe && (row.recipe.name || this.typeName)) || freeLabel;
    this.isFixed = row.is_fixed_recipe;
    this.comment = row.recipe_comment ?? "";
    this.kcal = kcal ?? Number(row.kcal ?? 0);
    this.ingredients = ingredients;
    this.extras = (ingredients ?? []).filter((line) => line.recipe_id === null);
  }

  /** Identifica la comida de un día */
  static key(date: string, mealId: number) {
    return `${date}-${mealId}`;
  }

  get key() {
    return PlannedMeal.key(this.date, this.mealId);
  }

  /**
   * Las comidas de una semana a partir de sus filas, los ingredientes de todas y, si hacen falta, las kcal
   * calculadas. `freeLabel`: nombre que toma la receta de las comidas sin ella
   */
  static fromWeek({
    meals,
    ingredients,
    macros,
    freeLabel = "",
  }: {
    meals: MealRow[] | undefined;
    ingredients: MealIngredient[] | undefined;
    macros?: MealKcal[];
    freeLabel?: string;
  }) {
    const kcal = new Map(
      macros?.map((m) => [PlannedMeal.key(m.date ?? "", m.meal_id ?? 0), Number(m.kcal ?? 0)]),
    );
    return (meals ?? []).map((row) => {
      const date = row.date ?? "";
      const lines = ingredients ? filterMealIngredients(ingredients, { date, mealId: row.meal_id }) : null;
      return new PlannedMeal(row, lines, kcal.get(PlannedMeal.key(date, row.meal_id)), freeLabel);
    });
  }
}
