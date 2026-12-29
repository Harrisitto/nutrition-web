import { createContext, useContext } from "react";
import type FromDate from "@src/helpers/dates";

/**
 * Algo que abre una celda además de su editor. Cada tipo de celda define las suyas en su data.ts (p. ej.
 * `MEAL_VIEWS`) y las distingue por referencia: la tabla solo sabe cómo se abren
 */
export interface CellView {
  /**
   * Se abre junto a la celda, no encima: ni mueve la selección, que centraría la fila y separaría la ficha de su
   * celda, ni quita el resaltado
   */
  isBesideCell: boolean;
}

export interface Editing {
  cellId: string;
  /** null: el editor de la celda */
  view: CellView | null;
}

export interface TableState {
  dayDates: FromDate[];
  selectedCellId: string | null;
  editing: Editing | null;
}

// Aparte de las acciones porque cambia con cada flecha: solo lo lee DayCell, que pasa booleanos a las celdas
export const TableStateContext = createContext<TableState | null>(null);

export const useTableState = () => {
  const context = useContext(TableStateContext);
  if (!context) throw new Error("useTableState needs TableStateContext");
  return context;
};
