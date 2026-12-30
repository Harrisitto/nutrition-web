import { useImperativeHandle, type Ref, type RefObject } from "react";
import type FromDate from "@src/helpers/dates";
import { useTableActions } from "../context/actions";
import useCellClipboard from "../hooks/events/clipboard";
import useCellOptions from "../hooks/events/options";
import useHoveredCell from "../hooks/hoveredCell";
import type { Cell, Row } from "./cells/@shared/data";
import ClipboardBadge from "./clipboardBadge";

export interface TableClipboardHandle {
  /** Las flechas quitan la prioridad al ratón hasta que se mueva */
  releaseHover: () => void;
}

interface TableClipboardProps {
  ref: Ref<TableClipboardHandle>;
  editableRows: Row[];
  dayDates: FromDate[];
  selectedCell: Cell | null;
  select: (cell: Cell) => void;
  /** Lo que se arrastra y dónde caería; null: no se está arrastrando */
  dragCells: { from: Cell | null; to: Cell | null } | null;
  isEditorOpen: boolean;
  tableRef: RefObject<HTMLTableElement | null>;
}

/**
 * Las teclas que actúan sobre una celda (copiar, pegar y las propias de cada una) y su etiqueta. Aparte de la tabla porque guarda la celda de debajo del ratón: en
 * `WeeklyMeals`, cada cambio de celda volvería a renderizar la tabla entera
 */
const TableClipboard = ({
  ref,
  editableRows,
  dayDates,
  selectedCell,
  select,
  dragCells,
  isEditorOpen,
  tableRef,
}: TableClipboardProps) => {
  const actions = useTableActions();
  const { hovered, releaseHover } = useHoveredCell(tableRef);
  useImperativeHandle(ref, () => ({ releaseHover }), [releaseHover]);

  // C, V y las propias de cada celda van a la celda de debajo del ratón o, si no hay, a la resaltada
  const hoveredDate = hovered ? dayDates[hovered.col] : undefined;
  const hoveredCell = hoveredDate
    ? editableRows.find((row) => row.key === hovered?.rowKey)?.cell(hoveredDate.save())
    : undefined;
  const target = hoveredCell ?? selectedCell;
  const isDragging = dragCells !== null;
  const { pasteFrom, ...clipboard } = useCellClipboard({ target, select, isEditorOpen, actions });
  useCellOptions({ target, isDisabled: isEditorOpen || isDragging, actions });

  return (
    <ClipboardBadge
      {...(dragCells ?? clipboard)}
      legend={target && !isDragging ? { cell: target, isSelected: target.id === selectedCell?.id, pasteFrom } : null}
      isDragging={isDragging}
      hidden={isEditorOpen}
    />
  );
};

export default TableClipboard;
