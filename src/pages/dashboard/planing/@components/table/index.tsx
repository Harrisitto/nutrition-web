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
import { DayCellContext } from "./context/dayCellContext";
import useKeyboardNavigation from "./hooks/navigation";
import { useCopyMeal } from "./hooks/copyMeal";
import useCellClipboard from "./hooks/clipboard";
import useOutsidePress from "./hooks/outsidePress";
import useHoveredCell from "./hooks/hoveredCell";
import ClipboardBadge from "./@components/clipboardBadge";
import DayTotalsBar from "./@components/dayTotalsBar";
import type { CellDragData } from "./@components/cells/draggableCell";
import { dragId, MarkedCellsContext } from "./context/markedCellsContext";
import { features } from "./features";
import { sectionHeaderTdStyle } from "./styles";
import { MealRowInfo, type RowInfo } from "./rowInfo";
import { useClone } from "../cloneDialog/context/cloneContext";
import { useCustomRecipeTypeId } from "@src/services/tanstack/data/catalogIds";

interface Selection {
  row: number;
  col: number;
  /** Tras pinchar fuera de las celdas: no se resalta ninguna, pero se recuerda cuál era */
  isHidden?: boolean;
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
  const openCell = useCallback((row: RowInfo, date: FromDate) => {
    if (row.onAction) row.onAction(date);
    else setEditingCell(row.getCellId(date.save()));
  }, []);

  const selectCell = useCallback(
    (row: RowInfo, dayIndex: number) => {
      // Se compara por identidad de contenido (no por referencia): `rows` se
      // reconstruye con instancias nuevas en cada refetch de las queries, así
      // que `indexOf` fallaría en silencio justo después de una revalidación.
      const rowKey = row.getCellId("");
      const rowIndex = editableRows.findIndex(
        (candidate) => candidate.getCellId("") === rowKey,
      );
      if (rowIndex !== -1) {
        setSelection({ row: rowIndex, col: dayIndex });
      }
      const date = dayDates[dayIndex];
      if (date) openCell(row, date);
    },
    [editableRows, dayDates, openCell],
  );

  const closeEditor = useCallback(() => setEditingCell(null), []);

  const selectedRow = selection.isHidden ? undefined : editableRows[selection.row];
  const selectedRowKey = selectedRow?.getCellId("") ?? null;
  const highlightedCellId = useMemo(() => {
    const date = dayDates[selection.col];
    if (!selectedRow || !date) return null;
    return selectedRow.getCellId(date.save());
  }, [selectedRow, dayDates, selection.col]);

  // Centra verticalmente la fila seleccionada al navegar con teclado. Con el ratón no: la fila se movería debajo de él
  const isKeyboardMoveRef = useRef(false);
  // Contenedor con scroll horizontal: ClipboardBadge se recoloca al desplazarlo
  const scrollRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  useEffect(() => {
    if (!isKeyboardMoveRef.current || !selectedRowKey) return;
    isKeyboardMoveRef.current = false;
    const rowElement = document.querySelector<HTMLElement>(
      `tr[data-row-key="${selectedRowKey}"]`,
    );
    rowElement?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [selectedRowKey]);

  // C y V van a la celda de debajo del ratón o, si no hay, a la resaltada
  const { hovered, releaseHover } = useHoveredCell(tableRef);
  const target = useMemo(() => {
    const row = hovered ? editableRows.findIndex((candidate) => candidate.getCellId("") === hovered.rowKey) : -1;
    if (hovered && row !== -1) return { row, col: hovered.col };
    return selection.isHidden ? null : { row: selection.row, col: selection.col };
  }, [hovered, editableRows, selection]);
  const selectTarget = useCallback(() => {
    if (target) setSelection(target);
  }, [target]);

  const setTableSelection = useCallback(
    (patch: Partial<Selection & { isEditorOpen: boolean }>) => {
      if (patch.row !== undefined || patch.col !== undefined || patch.isHidden !== undefined) {
        isKeyboardMoveRef.current = patch.row !== undefined || patch.isHidden === false;
        releaseHover();
        setSelection((prev) => ({
          row: patch.row ?? prev.row,
          col: patch.col ?? prev.col,
          isHidden: patch.isHidden ?? prev.isHidden,
        }));
      }
      if (patch.isEditorOpen === true) {
        const row = editableRows[patch.row ?? selection.row];
        const date = dayDates[patch.col ?? selection.col];
        if (row && date) openCell(row, date);
      } else if (patch.isEditorOpen === false) {
        setEditingCell(null);
      }
    },
    [editableRows, dayDates, selection, openCell, releaseHover],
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

  const isEditorOpen = editingCell !== null || isCloneOpen;
  const hideSelection = useCallback(() => setSelection((prev) => ({ ...prev, isHidden: true })), []);
  const handlePointerDown = useOutsidePress({
    tableRef,
    isDisabled: isEditorOpen,
    onOutsidePress: hideSelection,
  });

  useKeyboardNavigation({
    editableRows,
    tableSelection: { ...selection, isEditorOpen },
    setTableSelection,
    dayDatesLength: dayDates.length,
  });

  // Teclas copyCell/pasteCell (por defecto "c"/"v")
  const { copied, canPasteInto } = useCellClipboard({
    editableRows,
    dayDates,
    target,
    selectTarget,
    isEditorOpen,
    cloneDay: requestDayClone,
  });

  const { columns, renderDayCell } = useTableColumns({
    editingCell,
    selectCell,
    closeEditor,
    dayDates,
    highlightedCellId,
  });

  const table = useTable({
    features,
    data: rows,
    columns,
  });

  // Arrastrar una celda de comida sobre otra la copia. El umbral de distancia deja pasar
  // el click normal (abrir el editor) sin iniciar un arrastre
  const { copyMeal } = useCopyMeal();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  // Celda arrastrada, la que tiene debajo (nunca ella misma) y las marcadas (tecla markCell). Las marcadas van en un
  // ref (para leerlas al soltar sin depender del render) y en estado (para resaltarlas)
  const [dragging, setDragging] = useState<CellDragData | null>(null);
  const [dragOver, setDragOver] = useState<CellDragData | null>(null);
  const markedRef = useRef(new Map<string, CellDragData>());
  const [markedIds, setMarkedIds] = useState<ReadonlySet<string>>(new Set());
  // Si se suelta con Mayús: la comida mantiene su receta, como al pegar con el teclado
  const dropWithShiftRef = useRef(false);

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
      // Solo celdas del mismo tipo
      if (dragOver?.kind !== dragging.kind) return;
      // Alterna: sobre una celda ya marcada la desmarca
      const key = dragId(dragOver);
      if (markedRef.current.has(key)) markedRef.current.delete(key);
      else markedRef.current.set(key, dragOver);
      setMarkedIds(new Set(markedRef.current.keys()));
    };
    // dnd-kit no pasa a onDragEnd el evento de soltar
    const onPointerUp = (e: PointerEvent) => {
      dropWithShiftRef.current = e.shiftKey;
    };
    // Captura: se ejecutan antes que los listeners de la navegación y de dnd-kit
    window.addEventListener("keydown", onKeyDown, { capture: true });
    window.addEventListener("pointerup", onPointerUp, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      window.removeEventListener("pointerup", onPointerUp, { capture: true });
    };
  }, [dragging, dragOver, markCellKey]);

  const resetDrag = useCallback(() => {
    setDragging(null);
    setDragOver(null);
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
        copyMeal({
          from,
          to: all.filter((to) => to.kind === "meal"),
          keepRecipe: dropWithShiftRef.current,
        });
      } else {
        requestDayClone({
          from: from.date,
          to: all.filter((to) => to.kind === "day").map((to) => to.date),
        });
      }
    },
    [copyMeal, requestDayClone, resetDrag],
  );

  // ClipboardBadge: arrastrando una comida, qué pasa al soltarla; si no, lo copiado y la celda en la que se pegaría
  const mealCell = (cell: CellDragData | null) => {
    if (cell?.kind !== "meal") return null;
    const row = editableRows.find((el) => el instanceof MealRowInfo && el.mealId === cell.mealId);
    const date = dayDates.find((el) => el.save() === cell.date);
    return row && date ? { row, date } : null;
  };
  const targetRow = target ? editableRows[target.row] : undefined;
  const targetDate = target ? dayDates[target.col] : undefined;
  const badgeCells = dragging
    ? { from: mealCell(dragging), to: mealCell(dragOver) }
    : {
        from: copied?.isPasted ? null : copied,
        to: targetRow && targetDate && canPasteInto(targetRow) ? { row: targetRow, date: targetDate } : null,
      };

  return (
    <DayCellContext.Provider value={renderDayCell}>
      <MarkedCellsContext.Provider value={markedIds}>
        <DndContext
          sensors={sensors}
          collisionDetection={pointerWithin}
          onDragStart={({ active }) => {
            setDragging(active.data.current as CellDragData);
          }}
          onDragOver={({ active, over }) => {
            const cell = over && over.id !== active.id ? over.data.current : undefined;
            setDragOver((cell as CellDragData | undefined) ?? null);
          }}
          onDragEnd={handleDragEnd}
          onDragCancel={resetDrag}
        >
          {/* relative fuera del overflow: el aviso no se desplaza con el scroll horizontal */}
          <div className="relative">
            <ClipboardBadge
              {...badgeCells}
              isDragging={dragging !== null}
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
                        data-row-key={row.original.getCellId("")}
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
    </DayCellContext.Provider>
  );
};
