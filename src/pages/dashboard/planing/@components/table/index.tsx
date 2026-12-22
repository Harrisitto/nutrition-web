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
import { DayCellContext } from "./hooks/dayCellContext";
import useKeyboardNavigation from "./hooks/navigation";
import { useCloneDay, useCopyMeal } from "./hooks/copyMeal";
import useCellClipboard from "./hooks/clipboard";
import ClipboardBadge from "./@components/clipboardBadge";
import DayTotalsBar from "./@components/dayTotalsBar";
import type { CellDragData } from "./@components/cells/draggableCell";
import { dragId, MarkedCellsContext } from "./hooks/markedCellsContext";
import { features } from "./features";
import { sectionHeaderTdStyle } from "./styles";
import type { RowInfo } from "./types";
import CloneDialog from "../cloneDialog";
import { useCloneRequest } from "../cloneDialog/hooks/cloneRequest";

interface Selection {
  row: number;
  col: number;
}

export const WeeklyMeals = () => {
  const { rows } = useTableRows();
  const selectedDate = useAppSelector((state) => state.config.selectedDay);
  const dayDates = useMemo(() => {
    const startMonday = new FromDate(selectedDate).thisMonday();
    return Array.from({ length: 7 }, (_, i) => startMonday.incrementDay(i));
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

  const highlightedCellId = useMemo(() => {
    const row = editableRows[selection.row];
    const date = dayDates[selection.col];
    if (!row || !date) return null;
    return row.getCellId(date.save());
  }, [editableRows, dayDates, selection]);

  const selectedRowKey = useMemo(() => {
    const row = editableRows[selection.row];
    return row ? row.getCellId("") : null;
  }, [editableRows, selection.row]);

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
        const row = editableRows[patch.row ?? selection.row];
        const date = dayDates[patch.col ?? selection.col];
        if (row && date) openCell(row, date);
      } else if (patch.isEditorOpen === false) {
        setEditingCell(null);
      }
    },
    [editableRows, dayDates, selection, openCell],
  );

  // Día que se va a clonar: antes se pregunta qué recetas se mantienen o se avisa de lo que se pierde (CloneDialog)
  const { cloneDay } = useCloneDay();
  const {
    request: dayClone,
    requestClone,
    closeRequest,
  } = useCloneRequest({ onClone: cloneDay });
  const requestDayClone = useCallback(
    ({ from, to }: { from: string; to: string[] }) => {
      const targets = to.filter((date) => date !== from);
      if (!targets.length) return;
      requestClone({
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
      isEditorOpen: editingCell !== null || dayClone !== null,
    },
    setTableSelection,
    dayDatesLength: dayDates.length,
  });

  // Teclas copyCell/pasteCell (por defecto "c"/"v") sobre la celda resaltada
  const { copied, canPasteInto } = useCellClipboard({
    editableRows,
    dayDates,
    selection,
    isEditorOpen: editingCell !== null || dayClone !== null,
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
      console.log("[DEBUG drag] keydown", {
        key: e.key,
        markCellKey,
        over: overRef.current,
        dragging,
      });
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
      console.log("[DEBUG drag] end", {
        active: active.id,
        over: over?.id,
        marked: [...markedRef.current.keys()],
      });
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
    <DayCellContext.Provider value={renderDayCell}>
      <MarkedCellsContext.Provider value={markedIds}>
        <DndContext
          sensors={sensors}
          collisionDetection={pointerWithin}
          onDragStart={({ active }) => {
            console.log("[DEBUG drag] start", active.id, active.data.current);
            setDragging(active.data.current as CellDragData);
          }}
          onDragOver={({ over, collisions }) => {
            console.log(
              "[DEBUG drag] over",
              over?.id,
              collisions?.map((c) => c.id),
            );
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
              canPaste={canPasteInto(editableRows[selection.row])}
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
        {dayClone && (
          <CloneDialog
            from={dayClone.from}
            to={dayClone.to}
            hasRecipes={dayClone.hasRecipes}
            onConfirm={(keep) => cloneDay({ ...dayClone, keep })}
            onClose={closeRequest}
          />
        )}
      </MarkedCellsContext.Provider>
    </DayCellContext.Provider>
  );
};

export default WeeklyMeals;
