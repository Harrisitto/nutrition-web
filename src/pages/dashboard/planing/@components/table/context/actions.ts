import { createContext, useContext } from "react";
import type { useGeneratePlaningDay } from "@src/services/tanstack/user/generate";
import type { useMutatePlaning } from "@src/services/tanstack/user/planing";
import type { Cell } from "../@components/cells/@shared/data";
import type { useCopyMeal } from "../@components/cells/meal/@hooks/copyMeal";
import type { useSaveMeal } from "../@components/cells/meal/@hooks/saveMeal";
import type { useApplyPreset } from "../@components/cells/preset/@hooks/preset";
import type { useSaveTraining } from "../@components/cells/training/@hooks/training";
import type { CellView } from "./state";

/** Lo que se puede hacer con las celdas. No cambia al mover la selección */
export interface TableActions {
  /**
   * Selecciona la celda y abre su editor o ejecuta su acción. `view`: otra cosa que abra ese tipo de
   * celda en vez de su editor; lo que se abre junto a la celda no mueve la selección
   */
  open(cell: Cell, view?: CellView): void;
  /** Cierra lo que haya abierto; con `cell`, solo si es de esa celda y, con `view` (null: su editor), solo si es eso */
  close(cell?: Cell, view?: CellView | null): void;
  /** Mueve la selección; al salir por un lado vuelve por el otro */
  move(rows: number, cols: number): void;
  copyMeal: ReturnType<typeof useCopyMeal>["copyMeal"];
  /** Guarda la comida de un día y sus ingredientes; false si algo falla */
  saveMeal: ReturnType<typeof useSaveMeal>["saveMeal"];
  /** Quita la comida de un día; no rechaza */
  deleteMeal: ReturnType<typeof useSaveMeal>["deleteMeal"];
  /** Pregunta qué recetas se mantienen, si hay alguna, y clona */
  cloneDay(clone: { from: string; to: string[] }): void;
  savePlaning: ReturnType<typeof useMutatePlaning>["mutate"];
  saveTrainingKcal: ReturnType<typeof useSaveTraining>["saveTrainingKcal"];
  saveTrainingHc: ReturnType<typeof useSaveTraining>["saveTrainingHc"];
  /** Pone un día predefinido en la fecha */
  applyPreset: ReturnType<typeof useApplyPreset>["applyPreset"];
  /** Borra todo lo planificado en el día */
  clearDay: ReturnType<typeof useApplyPreset>["clearDay"];
  /** Genera las comidas de un día; rechaza si la RPC falla */
  generateDay: ReturnType<typeof useGeneratePlaningDay>["mutateAsync"];
}

export const TableActionsContext = createContext<TableActions | null>(null);

export const useTableActions = () => {
  const context = useContext(TableActionsContext);
  if (!context) throw new Error("useTableActions needs TableActionsContext");
  return context;
};
