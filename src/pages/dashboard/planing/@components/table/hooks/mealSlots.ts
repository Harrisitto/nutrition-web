import { useMemo } from "react";
import { useWeekRange } from "@src/hooks/helpers/weekRange";
import { useFetchMeals } from "@src/services/tanstack/data/meals";
import { useFetchPlaningMealsForDate, useFetchUsualMeals } from "@src/services/tanstack/user/meals";
import { useAppSelector } from "@src/store/store";

/**
 * Las comidas que salen como filas de la tabla: las marcadas por el nutricionista o, con «Comidas del cliente», las que
 * el cliente ha hecho antes de esta semana (sin ninguna, las marcadas) más las que ya tiene la semana, para que una
 * recién puesta no desaparezca
 */
const useTableMealSlots = () => {
  const showUsual = useAppSelector((state) => state.config.showUsualMeals);
  const { data: marked } = useFetchMeals();
  const { data: all } = useFetchMeals({ onlyVisible: false });
  const { data: weekMeals } = useFetchPlaningMealsForDate();
  const { start: monday } = useWeekRange();
  const { data: usual } = useFetchUsualMeals({ date: monday, enabled: showUsual });

  return useMemo(() => {
    // Mientras llegan las del cliente se ven las marcadas
    if (!showUsual || !usual || !all || !marked) return marked;
    const shown = new Set([
      ...(usual.length ? usual : marked.map((meal) => meal.id)),
      ...(weekMeals ?? []).map((meal) => meal.meal_id),
    ]);
    return all.filter((meal) => shown.has(meal.id));
  }, [showUsual, usual, all, marked, weekMeals]);
};

export default useTableMealSlots;
