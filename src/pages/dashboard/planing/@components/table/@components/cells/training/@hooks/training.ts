import { useCallback } from "react";
import type FromDate from "@src/helpers/dates";
import { useAppSelector } from "@src/store/store";
import { useMutatePlaning } from "@src/services/tanstack/user/planing";
import { getMealsWithoutRecipe, useGeneratePlaningDay } from "@src/services/tanstack/user/generate";
import { getMealNames, useFetchMeals } from "@src/services/tanstack/data/meals";
import { useNotification } from "@src/store/slices/notification/hook";
import { useLanguageCode } from "@src/hooks/helpers/language";
import type { AdjustedMeal } from "../data";

/** Más que un aviso normal: nombra el día y las comidas */
const WARNING_DURATION = 8000;

// Guarda las kcal o los HC por hora de entreno de un dia. Con el ajuste automatico activado
// para ese cambio, despues de guardar el entreno llama a la RPC de generar, que reajusta las
// comidas del dia a la diferencia de entreno. Si el guardado falla (lo avisa useMutatePlaning)
// no se llama a la RPC; si falla la RPC se avisa y el entreno queda guardado sin ajustar las
// comidas. Si el reajuste deja sin receta alguna comida, se avisa de cuales y de que dia
export const useSaveTraining = () => {
  const autoAdjust = useAppSelector((state) => state.config.autoAdjustMeals);
  // `mutateAsync` es estable entre renders; el objeto de la mutación no (cambia con su estado)
  const { mutateAsync: savePlaning } = useMutatePlaning();
  const { mutateAsync: generateDay } = useGeneratePlaningDay();
  // También las ocultas: se reajustan igual y en la tabla no se ven
  const { data: mealSlots } = useFetchMeals({ onlyVisible: false });
  const { add: addNotification } = useNotification();
  const language = useLanguageCode();

  const adjustMeals = useCallback(async ({ date, meals, ...training }: {
    date: FromDate;
    meals: AdjustedMeal[];
    trainingKcal: number;
    previousTrainingKcal: number;
    trainingHc?: number[];
    previousTrainingHc?: number[];
  }) => {
    let generated: Awaited<ReturnType<typeof generateDay>>;
    try {
      generated = await generateDay({ date, mealIds: meals.map(({ id }) => id), ...training });
    } catch {
      // El aviso ya lo da useGeneratePlaningDay; el entreno queda guardado
      return;
    }
    const withRecipe = meals.filter(({ isWithoutRecipe }) => !isWithoutRecipe).map(({ id }) => id);
    const lostIds = getMealsWithoutRecipe(generated, withRecipe);
    if (!lostIds.length) return;
    addNotification({
      // Al copiar un entreno a varios días, uno por día
      id: crypto.randomUUID(),
      type: "info",
      duration: WARNING_DURATION,
      message: "data:dashboardTable.autoGenerate.noRecipeOnDay",
      params: {
        day: date.toLocaleDateString(language, { weekday: "long", day: "numeric", month: "long" }),
        meals: getMealNames(mealSlots ?? [], lostIds),
      },
    });
  }, [generateDay, mealSlots, addNotification, language]);

  const saveTrainingKcal = useCallback(async ({ date, kcal, previousKcal, meals }: {
    date: FromDate;
    kcal: number;
    previousKcal: number;
    meals: AdjustedMeal[];
  }) => {
    try {
      await savePlaning({ date, training_kcal: kcal });
    } catch {
      // El aviso ya lo da useMutatePlaning; si falla no se reajusta nada
      return;
    }
    if (!autoAdjust.onTrainingKcalChange || kcal === previousKcal) return;
    // El entreno nuevo ya esta guardado: sin `previous*` la diferencia seria 0
    await adjustMeals({ date, meals, trainingKcal: kcal, previousTrainingKcal: previousKcal });
  }, [autoAdjust.onTrainingKcalChange, savePlaning, adjustMeals]);

  const saveTrainingHc = useCallback(async ({ date, hc, previousHc, trainingKcal, meals }: {
    date: FromDate;
    hc: number[];
    previousHc: number[];
    trainingKcal: number;
    meals: AdjustedMeal[];
  }) => {
    const isUnchanged =
      hc.length === previousHc.length && hc.every((value, i) => value === previousHc[i]);
    try {
      await savePlaning({ date, training_hc: hc });
    } catch {
      // El aviso ya lo da useMutatePlaning; si falla no se reajusta nada
      return;
    }
    if (!autoAdjust.onTrainingCarbsChange || isUnchanged) return;
    // Las kcal de entreno no cambian; se pasan como anteriores para no depender de lo guardado
    await adjustMeals({
      date,
      meals,
      trainingKcal,
      previousTrainingKcal: trainingKcal,
      trainingHc: hc,
      previousTrainingHc: previousHc,
    });
  }, [autoAdjust.onTrainingCarbsChange, savePlaning, adjustMeals]);

  return { saveTrainingKcal, saveTrainingHc };
};
