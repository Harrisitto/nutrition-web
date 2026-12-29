import { createContext, useContext } from "react";
import type { useMutatePlaning } from "@src/services/tanstack/user/planing";
import type { Cell } from "../@components/cells/@shared/data";
import type { useCopyMeal } from "../@components/cells/meal/@hooks/copyMeal";
import type { useSaveTraining } from "../@components/cells/training/@hooks/training";

/** Lo que se puede hacer con las celdas. No cambia al mover la selección */
export interface TableActions {
  /** Selecciona la celda y abre su editor o ejecuta su acción */
  open(cell: Cell): void;
  close(): void;
  /** Mueve la selección; al salir por un lado vuelve por el otro */
  move(rows: number, cols: number): void;
  copyMeal: ReturnType<typeof useCopyMeal>["copyMeal"];
  /** Pregunta qué recetas se mantienen, si hay alguna, y clona */
  cloneDay(clone: { from: string; to: string[] }): void;
  savePlaning: ReturnType<typeof useMutatePlaning>["mutateAsync"];
  saveTrainingKcal: ReturnType<typeof useSaveTraining>["saveTrainingKcal"];
  saveTrainingHc: ReturnType<typeof useSaveTraining>["saveTrainingHc"];
}

export const TableActionsContext = createContext<TableActions | null>(null);

export const useTableActions = () => {
  const context = useContext(TableActionsContext);
  if (!context) throw new Error("useTableActions needs TableActionsContext");
  return context;
};
