import { useMemo } from "react";
import type FromDate from "@src/helpers/dates";
import { Unit } from "@src/helpers/food";
import {
  filterMealIngredients,
  useFetchMealIngredientsForDate,
  type MealIngredient,
} from "@src/services/tanstack/data/ingredients";
import { useFetchMealMacrosForDateRange } from "@src/services/tanstack/user/macros";
import { useAmountUnit } from "./amountUnit";

/** Alimento de una comida listo para pintar */
export type MealPreviewLine = { id: number; name: string; amount: string };

/**
 * Lo que le sale al cliente en la app para una comida: los alimentos de la receta con sus cantidades,
 * los adicionales y los macros. Las filas y los macros son los de la semana, los mismos para todas las
 * celdas: no pide nada nuevo. Las líneas de la receta a 0 son las que quitó el nutricionista y no salen
 */
export const useMealPreview = ({ date, mealId }: { date: FromDate; mealId: number }) => {
  const amountUnit = useAmountUnit();
  const { data: weekIngredients } = useFetchMealIngredientsForDate({ date });
  // La semana de la comida, que al clonar puede no ser la que se está viendo
  const { data: weekMacros } = useFetchMealMacrosForDateRange({
    startDate: date.thisMonday(),
    endDate: date.thisSunday(),
  });
  const day = date.save();

  const meal = useMemo(
    () => filterMealIngredients(weekIngredients, { date: day, mealId }),
    [weekIngredients, day, mealId],
  );

  const toLine = (el: MealIngredient): MealPreviewLine => {
    const name = el.ingredient?.name ?? "-";
    const amount = `${Unit.round(el.amount, el.unit_id)} ${amountUnit(el.unit_id, name).label}`;
    return { id: el.ingredient_id, name, amount };
  };

  return {
    recipeLines: meal.filter((el) => el.recipe_id !== null && el.amount > 0).map(toLine),
    extraLines: meal.filter((el) => el.recipe_id === null).map(toLine),
    macros: weekMacros?.find((el) => el.date === day && el.meal_id === mealId),
  };
};
