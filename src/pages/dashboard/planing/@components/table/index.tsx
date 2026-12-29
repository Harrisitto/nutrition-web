import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTable } from "@tanstack/react-table";
import {
  DndContext,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import FromDate from "@src/helpers/dates";
import { toCommandKey } from "@src/helpers/keyboard";
import { useAppSelector } from "@src/store/store";
import useTableRows from "./hooks/rows";
import useTableColumns from "./hooks/columns";
import { TableActionsContext } from "./context/actions";
import { TableStateContext } from "./context/state";
import { useTableActionsValue } from "./hooks/actions";
import useKeyboardNavigation from "./hooks/navigation";
import useCellClipboard from "./hooks/clipboard";
import ClipboardBadge from "./@components/clipboardBadge";
import DayTotalsBar from "./@components/dayTotalsBar";
import type { CellDragData } from "./@components/cells/draggableCell";
import { dragId, MarkedCellsContext } from "./context/markedCellsContext";
import { features } from "./features";
import { sectionHeaderTdStyle } from "./styles";
import type { Cell } from "./@components/cells/@shared/data";
import { useClone } from "../cloneDialog/context/cloneContext";
import { useCustomRecipeTypeId } from "@src/services/tanstack/data/catalogIds";

// Fuera del componente: un objeto nuevo en cada render cambiaría los sensores y repintaría
// todas las DraggableCell, con memo o sin él
const POINTER_SENSOR_OPTIONS = { activationConstraint: { distance: 6 } };

interface Selection {
  row: number;
  col: number;
}

export const WeeklyMeals = () => {
  const { rows } = useTableRows();
  // Se pide ya para que los editores de comida abran sin esperarlo
  useCustomRecipeTypeId();
  const selectedDate = useAppSelector((state) => state.config.selectedDay);
  const dayDates = useMemo(() => {
    return new FromDate(selectedDate).weekDays();
  }, [selectedDate]);

  // Estado para controlar qué celda está en modo edición mediante su Cell ID
  const [editingCell, setEditingCell] = useState<string | null>(null);
  // Estado para la celda resaltada por la navegación de teclado
  const [selection, setSelection] = useState<Selection>({ row: 0, col: 0 });

  const editableRows = useMemo(
    () => rows.filter((row) => !!row.isEditable),
    [rows],
  );

  // Abre el editor de la celda o, en las filas con acción, la ejecuta
  const openCell = useCallback((cell: Cell) => {
    if (cell.row.onAction) cell.row.onAction(cell.day);
    else setEditingCell(cell.id);
  }, []);

  const open = useCallback(
    (cell: Cell) => {
      // Se compara por identidad de contenido (no por referencia): `rows` se
      // reconstruye con instancias nuevas en cada refetch de las queries, así
      // que `indexOf` fallaría en silencio justo después de una revalidación.
      const rowIndex = editableRows.findIndex(
        (candidate) => candidate.key === cell.row.key,
      );
      const dayIndex = dayDates.findIndex((date) => date.save() === cell.date);
      if (rowIndex !== -1 && dayIndex !== -1) {
        setSelection({ row: rowIndex, col: dayIndex });
      }
      if (dayIndex !== -1) openCell(cell);
    },
    [editableRows, dayDates, openCell],
  );

  const closeEditor = useCallback(() => setEditingCell(null), []);

  const selectedColDate = dayDates[selection.col];
  const selectedCell = selectedColDate
    ? (editableRows[selection.row]?.cell(selectedColDate.save()) ?? null)
    : null;
  const selectedCellId = selectedCell?.id ?? null;
  const selectedRowKey = selectedCell?.row.key ?? null;

  // Centra verticalmente la fila seleccionada al navegar con teclado, pero no
  // en el primer render (evita un salto de scroll no solicitado al montar).
  const hasMountedRef = useRef(false);
  // Contenedor con scroll horizontal: ClipboardBadge se recoloca al desplazarlo
  const scrollRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (!selectedRowKey) return;
    const rowElement = document.querySelector<HTMLElement>(
      `tr[data-row-key="${selectedRowKey}"]`,
    );
    rowElement?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [selectedRowKey]);

  const setTableSelection = useCallback(
    (patch: Partial<Selection & { isEditorOpen: boolean }>) => {
      if (patch.row !== undefined || patch.col !== undefined) {
        setSelection((prev) => ({
          row: patch.row ?? prev.row,
          col: patch.col ?? prev.col,
        }));
      }
      if (patch.isEditorOpen === true) {
        const date = dayDates[patch.col ?? selection.col];
        const cell = date && editableRows[patch.row ?? selection.row]?.cell(date.save());
        if (cell) openCell(cell);
      } else if (patch.isEditorOpen === false) {
        setEditingCell(null);
      }
    },
    [editableRows, dayDates, selection, openCell],
  );

  const { requestClone, isOpen: isCloneOpen } = useClone();
  const requestDayClone = useCallback(
    ({ from, to }: { from: string; to: string[] }) => {
      const targets = to.filter((date) => date !== from);
      if (!targets.length) return;
      requestClone({
        isWeek: false,
        from: new FromDate(from),
        to: targets.map((date) => new FromDate(date)),
      });
    },
    [requestClone],
  );

  useKeyboardNavigation({
    editableRows,
    tableSelection: {
      ...selection,
      isEditorOpen: editingCell !== null || isCloneOpen,
    },
    setTableSelection,
    dayDatesLength: dayDates.length,
  });

  const actions = useTableActionsValue({
    open,
    close: closeEditor,
    cloneDay: requestDayClone,
  });
  const tableState = useMemo(
    () => ({ dayDates, selectedCellId, editingCellId: editingCell }),
    [dayDates, selectedCellId, editingCell],
  );

  // Teclas copyCell/pasteCell (por defecto "c"/"v") sobre la celda resaltada
  const { copied, canPaste } = useCellClipboard({
    selectedCell,
    isEditorOpen: editingCell !== null || isCloneOpen,
    actions,
  });

  const columns = useTableColumns(dayDates.length);

  const table = useTable({
    features,
    data: rows,
    columns,
  });

  // Arrastrar una celda de comida sobre otra la copia. El umbral de distancia deja pasar
  // el click normal (abrir el editor) sin iniciar un arrastre
  const { copyMeal } = actions;
  const sensors = useSensors(useSensor(PointerSensor, POINTER_SENSOR_OPTIONS));

  // Celda bajo el puntero y celdas marcadas (tecla markCell) en el arrastre actual. Las marcadas van en un
  // ref (para leerlas al soltar sin depender del render) y en estado (para resaltarlas)
  const [dragging, setDragging] = useState<CellDragData | null>(null);
  const overRef = useRef<CellDragData | null>(null);
  const markedRef = useRef(new Map<string, CellDragData>());
  const [markedIds, setMarkedIds] = useState<ReadonlySet<string>>(new Set());

  // Tecla para marcar celdas durante el arrastre (Configuración → Teclado, por defecto espacio)
  const markCellKey = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation.markCell,
  );

  useEffect(() => {
    if (!dragging) return;
    const onKeyDown = (e: KeyboardEvent) => {
      // repeat: mantener la tecla pulsada no la marca otra vez
      if (toCommandKey(e.key) !== markCellKey) return;
      // Durante el arrastre la tecla es solo para marcar: ni hace scroll (espacio) ni llega a la
      // navegación de la tabla, que también escucha en window (por si coincide con otro atajo)
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      const to = overRef.current;
      // Solo celdas del mismo tipo, nunca el origen
      if (!to || to.kind !== dragging.kind || dragId(to) === dragId(dragging))
        return;
      // Alterna: sobre una celda ya marcada la desmarca
      const key = dragId(to);
      if (markedRef.current.has(key)) markedRef.current.delete(key);
      else markedRef.current.set(key, to);
      setMarkedIds(new Set(markedRef.current.keys()));
    };
    // Captura: se ejecuta antes que los listeners de la navegación
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () =>
      window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [dragging, markCellKey]);

  const resetDrag = useCallback(() => {
    setDragging(null);
    overRef.current = null;
    markedRef.current = new Map();
    setMarkedIds(new Set());
  }, []);

  const handleDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      const from = active.data.current as CellDragData | undefined;
      const drop = over?.data.current as CellDragData | undefined;
      // Las marcadas más la de soltar (sin repetir)
      const targets = new Map(markedRef.current);
      if (drop && over?.id !== active.id) targets.set(dragId(drop), drop);
      resetDrag();
      if (!from) return;
      // Todas en una mutación (en paralelo, se invalida una vez al acabar).
      // Comida sobre comida: copia esa comida. Día sobre día: clona todas sus comidas
      const all = [...targets.values()];
      if (from.kind === "meal") {
        copyMeal({ from, to: all.filter((to) => to.kind === "meal") });
      } else {
        requestDayClone({
          from: from.date,
          to: all.filter((to) => to.kind === "day").map((to) => to.date),
        });
      }
    },
    [copyMeal, requestDayClone, resetDrag],
  );

  return (
    <TableActionsContext.Provider value={actions}>
      <TableStateContext.Provider value={tableState}>
        <MarkedCellsContext.Provider value={markedIds}>
          <DndContext
            sensors={sensors}
            collisionDetection={pointerWithin}
            onDragStart={({ active }) => {
              setDragging(active.data.current as CellDragData);
            }}
            onDragOver={({ over }) => {
              overRef.current =
                (over?.data.current as CellDragData | undefined) ?? null;
            }}
            onDragEnd={handleDragEnd}
            onDragCancel={resetDrag}
          >
            {/* relative fuera del overflow: el aviso no se desplaza con el scroll horizontal */}
            <div className="relative">
              <ClipboardBadge
                copied={copied}
                rowKey={selectedRowKey}
                col={selection.col}
                canPaste={canPaste}
                hidden={editingCell !== null}
                scrollRef={scrollRef}
              />
              <div
                ref={scrollRef}
                className="overflow-x-auto rounded-2xl bg-white-green shadow-md"
              >
                <table
                  ref={tableRef}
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
