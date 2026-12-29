import { createContext, useContext } from "react";
import type FromDate from "@src/helpers/dates";

export interface TableState {
  dayDates: FromDate[];
  selectedCellId: string | null;
  editingCellId: string | null;
}

// Aparte de las acciones porque cambia con cada flecha: solo lo lee DayCell, que pasa booleanos a las celdas
export const TableStateContext = createContext<TableState | null>(null);

export const useTableState = () => {
  const context = useContext(TableStateContext);
  if (!context) throw new Error("useTableState needs TableStateContext");
  return context;
};
