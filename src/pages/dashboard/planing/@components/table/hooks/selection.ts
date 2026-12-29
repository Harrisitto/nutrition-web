import { useCallback, useEffect, useState } from "react";
import type FromDate from "@src/helpers/dates";
import type { Cell, Row } from "../@components/cells/@shared/data";
import type { CellView, Editing } from "../context/state";

// Con el doble módulo los pasos negativos también dan la vuelta
const wrap = (index: number, length: number) => ((index % length) + length) % length;

interface Selection {
  row: number;
  col: number;
  /** Tras pinchar fuera de las celdas: no se resalta ninguna, pero se recuerda cuál era */
  isHidden: boolean;
  /** Sube cada vez que el teclado cambia de fila o vuelve a mostrar la selección: index.tsx centra la fila */
  centerRequest: number;
}

/** La celda resaltada por la navegación de teclado y la que tiene su editor abierto */
export const useCellSelection = ({
  editableRows,
  dayDates,
}: {
  editableRows: Row[];
  dayDates: FromDate[];
}) => {
  const [selection, setSelection] = useState<Selection>({
    row: 0,
    col: 0,
    isHidden: false,
    centerRequest: 0,
  });
  // `Cell.id` de la celda en modo edición y qué tiene abierto
  const [editing, setEditing] = useState<Editing | null>(null);

  const rowCount = editableRows.length;
  const colCount = dayDates.length;

  // Si desaparecen filas (ajustes, datos), la selección no se queda fuera
  useEffect(() => {
    if (rowCount === 0 || colCount === 0) return;
    const row = Math.min(selection.row, rowCount - 1);
    const col = Math.min(Math.max(selection.col, 0), colCount - 1);
    if (row !== selection.row || col !== selection.col) {
      setSelection((prev) => ({ ...prev, row, col }));
    }
  }, [rowCount, colCount, selection.row, selection.col]);

  // Se compara por identidad de contenido (no por referencia): `rows` se
  // reconstruye con instancias nuevas en cada refetch de las queries, así
  // que `indexOf` fallaría en silencio justo después de una revalidación.
  const select = useCallback(
    (cell: Cell) => {
      const row = editableRows.findIndex((candidate) => candidate.key === cell.row.key);
      const col = dayDates.findIndex((date) => date.save() === cell.date);
      if (row !== -1 && col !== -1) setSelection((prev) => ({ ...prev, row, col, isHidden: false }));
    },
    [editableRows, dayDates],
  );

  const hide = useCallback(() => setSelection((prev) => ({ ...prev, isHidden: true })), []);

  // Selecciona la celda y abre su editor o, en las filas con acción, la ejecuta
  const open = useCallback(
    (cell: Cell, view: CellView | null = null) => {
      if (!dayDates.some((date) => date.save() === cell.date)) return;
      if (!view?.isBesideCell) select(cell);
      if (cell.row.onAction) cell.row.onAction(cell.day);
      else setEditing({ cellId: cell.id, view });
    },
    [dayDates, select],
  );

  // Al acabar un guardado puede haber ya otra cosa abierta, y cada apertura es un objeto nuevo
  const close = useCallback(
    (session?: Editing) => setEditing((prev) => (session && prev !== session ? prev : null)),
    [],
  );

  // Funcional para no depender de la selección: así las acciones no cambian con cada flecha
  const move = useCallback(
    (rows: number, cols: number) => {
      if (rowCount === 0 || colCount === 0) return;
      setSelection((prev) =>
        prev.isHidden
          ? // La primera flecha la vuelve a mostrar donde estaba, sin moverla
            { ...prev, isHidden: false, centerRequest: prev.centerRequest + 1 }
          : {
              ...prev,
              row: wrap(prev.row + rows, rowCount),
              col: wrap(prev.col + cols, colCount),
              centerRequest: rows ? prev.centerRequest + 1 : prev.centerRequest,
            },
      );
    },
    [rowCount, colCount],
  );

  const selectedDate = selection.isHidden ? undefined : dayDates[selection.col];
  const selectedCell = selectedDate
    ? (editableRows[selection.row]?.cell(selectedDate.save()) ?? null)
    : null;

  return { selectedCell, centerRequest: selection.centerRequest, editing, select, hide, open, close, move };
};
