import { useMemo } from "react";
import { useMutatePlaning } from "@src/services/tanstack/user/planing";
import type { TableActions } from "../context/actions";
import { useCopyMeal } from "../@components/cells/meal/@hooks/copyMeal";
import { useSaveTraining } from "../@components/cells/training/@hooks/training";

/** Valor de `TableActionsContext`: lo que da la tabla más las mutaciones */
export const useTableActionsValue = ({
  open,
  close,
  cloneDay,
}: Pick<TableActions, "open" | "close" | "cloneDay">) => {
  const { copyMeal } = useCopyMeal();
  // Con el ajuste automatico activo tambien reajustan las comidas del dia
  const { saveTrainingKcal, saveTrainingHc } = useSaveTraining();
  // `mutateAsync` es estable; el objeto de la mutación cambia con su estado
  const { mutateAsync: savePlaning } = useMutatePlaning();

  return useMemo<TableActions>(
    () => ({ open, close, cloneDay, copyMeal, savePlaning, saveTrainingKcal, saveTrainingHc }),
    [open, close, cloneDay, copyMeal, savePlaning, saveTrainingKcal, saveTrainingHc],
  );
};
