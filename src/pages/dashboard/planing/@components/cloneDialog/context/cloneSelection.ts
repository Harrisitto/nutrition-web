import { createContext, useContext, useState } from "react";
import type PlannedMeal from "@src/helpers/plannedMeal";
import type { CloneRequest, KeptMeal } from "@src/services/tanstack/user/clone";

/**
 * Qué recetas se mantienen al clonar y cuáles llevan candado en el destino. Al empezar, las que lo tienen en el
 * origen. El candado solo existe en las que se mantienen: al volver a marcar una, recupera el del origen
 */
export const useSelectionState = (cells: PlannedMeal[]) => {
  // Las que se mantienen -> si llevan candado. null: sin tocar
  const [edited, setEdited] = useState<ReadonlyMap<string, boolean> | null>(null);
  const initial = new Map(cells.filter((cell) => cell.isFixed).map((cell) => [cell.key, true]));
  const selection = edited ?? initial;
  const setSelection = (
    update: (prev: ReadonlyMap<string, boolean>) => ReadonlyMap<string, boolean>,
  ) => setEdited((prev) => update(prev ?? initial));
  const originalLock = (id: string) => cells.find((cell) => cell.key === id)?.isFixed ?? false;

  const toggleCell = (id: string) =>
    setSelection((prev) => {
      const next = new Map(prev);
      if (!next.delete(id)) next.set(id, originalLock(id));
      return next;
    });

  const toggleFixed = (id: string) =>
    setSelection((prev) => (prev.has(id) ? new Map(prev).set(id, !prev.get(id)) : prev));

  /**
   * Una comida, un día o todas: las mantiene todas con candado; si ya lo estaban, las suelta. Mantener una sin
   * candado se hace en su celda
   */
  const toggleGroupLocked = (ids: string[]) =>
    setSelection((prev) => {
      const next = new Map(prev);
      if (ids.every((id) => prev.get(id) === true)) ids.forEach((id) => next.delete(id));
      else ids.forEach((id) => next.set(id, true));
      return next;
    });

  const kept: KeptMeal[] = cells.flatMap((cell) => {
    const isFixed = selection.get(cell.key);
    return isFixed === undefined
      ? []
      : [{ date: cell.date, meal_id: cell.mealId, is_fixed: isFixed }];
  });

  return {
    isKept: (id: string) => selection.has(id),
    isFixed: (id: string) => selection.get(id) ?? false,
    toggleCell,
    toggleFixed,
    toggleGroupLocked,
    kept,
  };
};

type CloneSelection = ReturnType<typeof useSelectionState> &
  Pick<CloneRequest, "isWeek"> & {
    /** Comidas del origen con receta */
    cells: PlannedMeal[];
    isSaving: boolean;
    /** Clona con lo elegido y, si va bien, cierra */
    confirm: () => void;
    /** Cierra sin clonar, salvo mientras se guarda */
    close: () => void;
  };

/** La clonación pendiente, dentro de CloneDialog */
export const CloneSelectionContext = createContext<CloneSelection | null>(null);

export const useCloneSelection = () => {
  const context = useContext(CloneSelectionContext);
  if (!context) throw new Error("useCloneSelection needs CloneDialog");
  return context;
};
