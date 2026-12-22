import { useState } from "react";
import type { KeptMeal } from "@src/services/tanstack/user/meals";

/** Id de una comida dentro de la semana o el día de origen */
export const mealCellId = (date: string, mealId: number) => `${date}-${mealId}`;

/** Comida del origen con receta. isFixed: el candado que tiene en el origen */
export type CloneCell = {
  id: string;
  date: string;
  mealId: number;
  typeName: string;
  recipeName: string;
  isFixed: boolean;
};

/**
 * Qué recetas se mantienen al clonar y cuáles llevan candado en el destino. Al empezar, las que lo tienen en el
 * origen. El candado solo existe en las que se mantienen: al volver a marcar una, recupera el del origen
 */
export const useCloneSelection = (cells: CloneCell[]) => {
  // Las que se mantienen -> si llevan candado
  const [selection, setSelection] = useState<ReadonlyMap<string, boolean>>(
    () => new Map(cells.filter((cell) => cell.isFixed).map((cell) => [cell.id, true])),
  );
  const originalLock = (id: string) => cells.find((cell) => cell.id === id)?.isFixed ?? false;

  const toggleCell = (id: string) =>
    setSelection((prev) => {
      const next = new Map(prev);
      if (!next.delete(id)) next.set(id, originalLock(id));
      return next;
    });

  /** Marca todas; si ya lo estaban, las desmarca */
  const toggleGroup = (ids: string[]) =>
    setSelection((prev) => {
      const next = new Map(prev);
      if (ids.every((id) => prev.has(id))) ids.forEach((id) => next.delete(id));
      else ids.filter((id) => !prev.has(id)).forEach((id) => next.set(id, originalLock(id)));
      return next;
    });

  const toggleFixed = (id: string) =>
    setSelection((prev) => (prev.has(id) ? new Map(prev).set(id, !prev.get(id)) : prev));

  /** Candado de una comida, un día o todas: lo pone a las que se mantienen; si ya lo llevaban todas, lo quita */
  const toggleGroupFixed = (ids: string[]) =>
    setSelection((prev) => {
      const kept = ids.filter((id) => prev.has(id));
      if (!kept.length) return prev;
      const isAllFixed = kept.every((id) => prev.get(id));
      const next = new Map(prev);
      kept.forEach((id) => next.set(id, !isAllFixed));
      return next;
    });

  const kept: KeptMeal[] = cells.flatMap((cell) => {
    const isFixed = selection.get(cell.id);
    return isFixed === undefined
      ? []
      : [{ date: cell.date, meal_id: cell.mealId, is_fixed: isFixed }];
  });

  return {
    isKept: (id: string) => selection.has(id),
    isFixed: (id: string) => selection.get(id) ?? false,
    toggleCell,
    toggleGroup,
    toggleFixed,
    toggleGroupFixed,
    kept,
  };
};
