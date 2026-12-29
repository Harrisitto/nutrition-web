import { useCallback, useEffect, useMemo, useRef } from "react";
import { useTable } from "@tanstack/react-table";
import { DndContext } from "@dnd-kit/core";
import FromDate from "@src/helpers/dates";
import { useAppSelector } from "@src/store/store";
import useTableRows from "./hooks/rows";
import useTableColumns from "./hooks/columns";
import { TableActionsContext } from "./context/actions";
import { TableStateContext } from "./context/state";
import { MarkedCellsContext } from "./context/markedCellsContext";
import { useTableActionsValue } from "./hooks/actions";
import { useCellSelection } from "./hooks/selection";
import useKeyboardNavigation from "./hooks/events/navigation";
import useCellClipboard from "./hooks/events/clipboard";
import useCellDrag from "./hooks/events/drag";
import useOutsidePress from "./hooks/outsidePress";
import useHoveredCell from "./hooks/hoveredCell";
import ClipboardBadge from "./@components/clipboardBadge";
import DayTotalsBar from "./@components/dayTotalsBar";
import { features } from "./features";
import { sectionHeaderTdStyle } from "./styles";
import { useClone } from "../cloneDialog/context/cloneContext";
import { useCustomRecipeTypeId } from "@src/services/tanstack/data/catalogIds";

export const WeeklyMeals = () => {
  const { rows } = useTableRows();
  // Se pide ya para que los editores de comida abran sin esperarlo
  useCustomRecipeTypeId();
  const selectedDate = useAppSelector((state) => state.config.selectedDay);
  const dayDates = useMemo(() => {
    return new FromDate(selectedDate).weekDays();
  }, [selectedDate]);

  const editableRows = useMemo(
    () => rows.filter((row) => !!row.isEditable),
    [rows],
  );

  const { selectedCell, centerRequest, editing, select, hide, open, close, move } =
    useCellSelection({ editableRows, dayDates });
  const selectedCellId = selectedCell?.id ?? null;
  const selectedRowKey = selectedCell?.row.key ?? null;

  // Centra verticalmente la fila seleccionada al navegar con teclado. Con el ratón no: la fila se movería debajo de él
  const centeredRef = useRef(centerRequest);
  // Contenedor con scroll horizontal: ClipboardBadge se recoloca al desplazarlo
  const scrollRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  useEffect(() => {
    if (!selectedRowKey || centeredRef.current === centerRequest) return;
    centeredRef.current = centerRequest;
    const rowElement = document.querySelector<HTMLElement>(
      `tr[data-row-key="${selectedRowKey}"]`,
    );
    rowElement?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [selectedRowKey, centerRequest]);

  // C y V van a la celda de debajo del ratón o, si no hay, a la resaltada
  const { hovered, releaseHover } = useHoveredCell(tableRef);
  const hoveredDate = hovered ? dayDates[hovered.col] : undefined;
  const hoveredCell = hoveredDate
    ? editableRows.find((row) => row.key === hovered?.rowKey)?.cell(hoveredDate.save())
    : undefined;
  const target = hoveredCell ?? selectedCell;

  const moveByKeyboard = useCallback(
    (rowStep: number, colStep: number) => {
      releaseHover();
      move(rowStep, colStep);
    },
    [releaseHover, move],
  );

  const actions = useTableActionsValue({ open, close, move: moveByKeyboard });
  const tableState = useMemo(
    () => ({ dayDates, selectedCellId, editing }),
    [dayDates, selectedCellId, editing],
  );

  // Con la ventana de clonar abierta, los atajos tampoco son de la tabla
  const { isOpen: isCloneOpen } = useClone();
  const isEditorOpen = editing !== null || isCloneOpen;

  // La ficha junto a la celda avisa si hay cambios: si pierde el foco (al quitar un alimento o al guardar), Esc llega
  // aquí y no debe cerrarla sin preguntar
  const closesOnExit = !editing?.view?.isBesideCell;

  const handlePointerDown = useOutsidePress({
    tableRef,
    isDisabled: isEditorOpen,
    onOutsidePress: hide,
  });

  const hasCells = editableRows.length > 0 && dayDates.length > 0;
  useKeyboardNavigation({ hasCells, selectedCell, isEditorOpen, closesOnExit, actions });
  // Teclas copyCell/pasteCell (por defecto "c"/"v")
  const clipboard = useCellClipboard({
    target,
    select,
    isEditorOpen,
    actions,
  });
  const { isDragging, dragCells, markedIds, dndProps } = useCellDrag(actions);

  const columns = useTableColumns(dayDates.length);

  const table = useTable({
    features,
    data: rows,
    columns,
  });

  return (
    <TableActionsContext.Provider value={actions}>
      <TableStateContext.Provider value={tableState}>
        <MarkedCellsContext.Provider value={markedIds}>
          <DndContext {...dndProps}>
            {/* relative fuera del overflow: el aviso no se desplaza con el scroll horizontal */}
            <div className="relative">
              <ClipboardBadge
                {...(isDragging ? dragCells : clipboard)}
                isDragging={isDragging}
                hidden={isEditorOpen}
                scrollRef={scrollRef}
              />
              <div
                ref={scrollRef}
                className="overflow-x-auto rounded-2xl bg-white-green shadow-md"
              >
                <table
                  ref={tableRef}
                  onPointerDownCapture={handlePointerDown}
                  className="w-full min-w-[920px] border-separate border-spacing-0 text-sm"
                >
                  <tbody>
                    {table.getRowModel().rows.map((row) => {
                      if (row.original.isFullWidth) {
                        return (
                          <tr key={row.id}>
                            <td
                              className={sectionHeaderTdStyle}
                              colSpan={dayDates.length + 1}
                            >
                              {row.original.label}
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr
                          key={row.id}
                          data-row-key={row.original.key}
                          className={`transition-colors`}
                        >
                          {row.getAllCells().map((cell, index) => {
                            const isStickyLabel = index === 0;

                            // 1. La primera columna (index === 0) se ajusta al mínimo necesario sin romper línea.
                            // 2. Las 7 columnas restantes se dividen el espacio restante a partes iguales (100% / 7 = 14.28%).
                            // Con fondo: al desplazar la tabla en horizontal, los días pasan por debajo sin taparla
                            const cellStyle = isStickyLabel
                              ? `sticky left-0 z-10 w-px whitespace-nowrap bg-white-green`
                              : // max-w-0: el contenido no cuenta para el ancho de la columna (table-layout auto)
                                "w-[14.28%] max-w-0 px-1.5 py-2 align-middle";

                            return (
                              <td key={cell.id} className={cellStyle}>
                                <table.FlexRender cell={cell} />
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <DayTotalsBar dayDates={dayDates} scrollRef={scrollRef} tableRef={tableRef} />
            </div>
          </DndContext>
        </MarkedCellsContext.Provider>
      </TableStateContext.Provider>
    </TableActionsContext.Provider>
  );
};
