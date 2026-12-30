import { createContext, useContext } from "react";
import type { useGeneratePlaningDay } from "@src/services/tanstack/user/generate";
import type { useMutatePlaning } from "@src/services/tanstack/user/planing";
import type { Cell } from "../@components/cells/@shared/data";
import type { useCopyMeal } from "../@components/cells/meal/@hooks/copyMeal";
import type { useMealDiet } from "../@components/cells/meal/@hooks/mealDiet";
import type { useMealRecipe } from "../@components/cells/meal/@hooks/mealRecipe";
import type { useSaveMeal } from "../@components/cells/meal/@hooks/saveMeal";
import type { useApplyPreset } from "../@components/cells/preset/@hooks/preset";
import type { useSaveTraining } from "../@components/cells/training/@hooks/training";
import type { CellView, Editing } from "./state";

/** Lo que se puede hacer con las celdas. No cambia al mover la selección */
export interface TableActions {
  /**
   * Selecciona la celda y abre su editor o ejecuta su acción. `view`: otra cosa que abra ese tipo de
   * celda en vez de su editor; lo que se abre junto a la celda no mueve la selección
   */
  open(cell: Cell, view?: CellView): void;
  /** Cierra lo que haya abierto; con `session`, solo si sigue siendo eso lo abierto */
  close(session?: Editing): void;
  /** Mueve la selección; al salir por un lado vuelve por el otro */
  move(rows: number, cols: number): void;
  /** Copia una comida en una o varias celdas, con su receta o sin ella, y deja deshacerlo; no rechaza */
  copyMeal: ReturnType<typeof useCopyMeal>["copyMeal"];
  /** Guarda la comida de un día y sus ingredientes; false si algo falla */
  saveMeal: ReturnType<typeof useSaveMeal>["saveMeal"];
  /** Quita la comida de un día; no rechaza */
  deleteMeal: ReturnType<typeof useSaveMeal>["deleteMeal"];
  /** Añade la receta de la comida a la dieta del cliente o, si no tiene, abre la ventana de crearla; no rechaza */
  addMealToDiet: ReturnType<typeof useMealDiet>["addMealToDiet"];
  /** Crea la dieta del cliente con la receta de la comida; no rechaza */
  createMealDiet: ReturnType<typeof useMealDiet>["createMealDiet"];
  /** Crea una receta propia con lo que lleva la comida y la deja con ella, con las mismas cantidades; no rechaza */
  saveMealAsRecipe: ReturnType<typeof useMealRecipe>["saveMealAsRecipe"];
  /** Pregunta qué recetas se mantienen, si hay alguna, y clona */
  cloneDay(clone: { from: string; to: string[] }): void;
  /** Guarda datos del día (comentario, evento, enlace, documento o entreno); lo que no se pasa no cambia */
  savePlaning: ReturnType<typeof useMutatePlaning>["mutate"];
  /** Guarda las kcal de entreno del día y, con su ajuste automático, reajusta las comidas; no rechaza */
  saveTrainingKcal: ReturnType<typeof useSaveTraining>["saveTrainingKcal"];
  /** Guarda los HC por hora de entreno del día y, con su ajuste automático, reajusta las comidas; no rechaza */
  saveTrainingHc: ReturnType<typeof useSaveTraining>["saveTrainingHc"];
  /** Pone un día predefinido en la fecha */
  applyPreset: ReturnType<typeof useApplyPreset>["applyPreset"];
  /** Abre el formulario de preajustes con lo que lleva un día, para guardarlo como uno nuevo */
  openPresetForm: ReturnType<typeof useApplyPreset>["openPresetForm"];
  /** Borra todo lo planificado en el día, también sus comidas; false si falla */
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
