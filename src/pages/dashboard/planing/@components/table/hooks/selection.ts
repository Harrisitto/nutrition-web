import { useCallback, useEffect, useState } from "react";
import type FromDate from "@src/helpers/dates";
import type { Cell, Row } from "../@components/cells/@shared/data";
import type { CellView, TableState } from "../context/state";

// Con el doble módulo los pasos negativos también dan la vuelta
const wrap = (index: number, length: number) => ((index % length) + length) % length;

/** La celda resaltada por la navegación de teclado y la que tiene su editor abierto */
export const useCellSelection = ({
  editableRows,
  dayDates,
}: {
  editableRows: Row[];
  dayDates: FromDate[];
}) => {
  const [selection, setSelection] = useState({ row: 0, col: 0 });
  // `Cell.id` de la celda en modo edición y qué tiene abierto
  const [editing, setEditing] = useState<TableState["editing"]>(null);

  const rowCount = editableRows.length;
  const colCount = dayDates.length;

  // Si desaparecen filas (ajustes, datos), la selección no se queda fuera
  useEffect(() => {
    if (rowCount === 0 || colCount === 0) return;
    const row = Math.min(selection.row, rowCount - 1);
    const col = Math.min(Math.max(selection.col, 0), colCount - 1);
    if (row !== selection.row || col !== selection.col) setSelection({ row, col });
  }, [rowCount, colCount, selection.row, selection.col]);

  // Selecciona la celda y abre su editor o, en las filas con acción, la ejecuta
  const open = useCallback(
    (cell: Cell, view: CellView | null = null) => {
      // Se compara por identidad de contenido (no por referencia): `rows` se
      // reconstruye con instancias nuevas en cada refetch de las queries, así
      // que `indexOf` fallaría en silencio justo después de una revalidación.
      const row = editableRows.findIndex(
        (candidate) => candidate.key === cell.row.key,
      );
      const col = dayDates.findIndex((date) => date.save() === cell.date);
      if (col === -1) return;
      if (row !== -1 && !view?.isBesideCell) setSelection({ row, col });
      if (cell.row.onAction) cell.row.onAction(cell.day);
      else setEditing({ cellId: cell.id, view });
    },
    [editableRows, dayDates],
  );

  // Con `cell` solo cierra si es la que está abierta, y con `view`, si es eso lo que tiene abierto: al acabar un
  // guardado puede haber ya otra celda u otra cosa de la misma
  const close = useCallback(
    (cell?: Cell, view?: CellView | null) =>
      setEditing((prev) => {
        if (cell && prev?.cellId !== cell.id) return prev;
        if (view !== undefined && prev?.view !== view) return prev;
        return null;
      }),
    [],
  );

  // Funcional para no depender de la selección: así las acciones no cambian con cada flecha
  const move = useCallback(
    (rows: number, cols: number) => {
      if (rowCount === 0 || colCount === 0) return;
      setSelection((prev) => ({
        row: wrap(prev.row + rows, rowCount),
        col: wrap(prev.col + cols, colCount),
      }));
    },
    [rowCount, colCount],
  );

  const selectedDate = dayDates[selection.col];
  const selectedCell = selectedDate
    ? (editableRows[selection.row]?.cell(selectedDate.save()) ?? null)
    : null;

  return { selectedCell, col: selection.col, editing, open, close, move };
};
