import { useCallback } from "react";
import type FromDate from "@src/helpers/dates";
import { useAppSelector } from "@src/store/store";
import { useMutatePlaning } from "@src/services/tanstack/user/planing";
import { useGeneratePlaningDay } from "@src/services/tanstack/user/generate";

// Guarda las kcal o los HC por hora de entreno de un dia. Con el ajuste automatico activado
// para ese cambio, despues de guardar el entreno llama a la RPC de generar, que reajusta las
// comidas del dia a la diferencia de entreno. Si el guardado falla (lo avisa useMutatePlaning)
// no se llama a la RPC; si falla la RPC se avisa y el entreno queda guardado sin ajustar las
// comidas
export const useSaveTraining = () => {
  const autoAdjust = useAppSelector((state) => state.config.autoAdjustMeals);
  // `mutateAsync` es estable entre renders; el objeto de la mutación no (cambia con su estado)
  const { mutateAsync: savePlaning } = useMutatePlaning();
  const { mutateAsync: generateDay } = useGeneratePlaningDay();

  const saveTrainingKcal = useCallback(async ({ date, kcal, previousKcal, mealIds }: {
    date: FromDate;
    kcal: number;
    previousKcal: number;
    mealIds: number[];
  }) => {
    try {
      await savePlaning({ date, training_kcal: kcal });
    } catch {
      // El aviso ya lo da useMutatePlaning; si falla no se reajusta nada
      return;
    }
    if (!autoAdjust.onTrainingKcalChange || kcal === previousKcal) return;
    // El entreno nuevo ya esta guardado: sin `previous*` la diferencia seria 0
    // El aviso ya lo da useGeneratePlaningDay; el entreno queda guardado
    await generateDay({
      date,
      mealIds,
      trainingKcal: kcal,
      previousTrainingKcal: previousKcal,
    }).catch(() => {});
  }, [autoAdjust.onTrainingKcalChange, savePlaning, generateDay]);

  const saveTrainingHc = useCallback(async ({ date, hc, previousHc, trainingKcal, mealIds }: {
    date: FromDate;
    hc: number[];
    previousHc: number[];
    trainingKcal: number;
    mealIds: number[];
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
    // El aviso ya lo da useGeneratePlaningDay; el entreno queda guardado
    await generateDay({
      date,
      mealIds,
      trainingKcal,
      previousTrainingKcal: trainingKcal,
      trainingHc: hc,
      previousTrainingHc: previousHc,
    }).catch(() => {});
  }, [autoAdjust.onTrainingCarbsChange, savePlaning, generateDay]);

  return { saveTrainingKcal, saveTrainingHc };
};
