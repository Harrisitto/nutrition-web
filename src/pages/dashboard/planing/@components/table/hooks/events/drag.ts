import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { toCommandKey } from "@src/helpers/keyboard";
import { useAppSelector } from "@src/store/store";
import type { Cell } from "../../@components/cells/@shared/data";
import type { CellDndData } from "../../@components/cells/draggableCell";
import { PresetCell } from "../../@components/cells/preset/data";
import type { TableActions } from "../../context/actions";

// Fuera del hook: un objeto nuevo en cada render cambiaría los sensores y repintaría
// todas las DraggableCell, con memo o sin él
const POINTER_SENSOR_OPTIONS = { activationConstraint: { distance: 6 } };

// Cerca de qué borde se desplaza sola la página, en proporción a su alto. Por defecto es 0.2: en las filas de arriba, llevar
// una comida a otro día de su fila movía la página y la celda se iba de debajo del ratón
const SCROLL_THRESHOLD = { x: 0.2, y: 0.05 };

const cellOf = (data: unknown) => (data as CellDndData | undefined)?.cell;

/**
 * Arrastrar una celda sobre otra la copia (`Cell.copyTo`). Devuelve las props del `DndContext`, las celdas
 * marcadas, para resaltarlas, y la arrastrada y la de debajo, para ClipboardBadge. `scrollRef`: el contenedor que
 * desplaza la tabla a lo ancho
 */
const useCellDrag = (actions: TableActions, scrollRef: RefObject<HTMLElement | null>) => {
  // El umbral de distancia deja pasar el click normal (abrir el editor) sin iniciar un arrastre
  const sensors = useSensors(useSensor(PointerSensor, POINTER_SENSOR_OPTIONS));

  // Celda arrastrada, la que tiene debajo (nunca ella misma) y las marcadas (tecla markCell). Las marcadas van en un
  // ref (para leerlas al soltar sin depender del render) y en estado (para resaltarlas)
  const [dragging, setDragging] = useState<Cell | null>(null);
  const [dragOver, setDragOver] = useState<Cell | null>(null);
  const markedRef = useRef(new Map<string, Cell>());
  const [markedIds, setMarkedIds] = useState<ReadonlySet<string>>(new Set());
  // Si se suelta con Mayús: la comida va tal cual, como al pegar con el teclado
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
      // Solo celdas compatibles
      if (!dragOver?.accepts(dragging)) return;
      // Alterna: sobre una celda ya marcada la desmarca
      if (markedRef.current.has(dragOver.id)) markedRef.current.delete(dragOver.id);
      else markedRef.current.set(dragOver.id, dragOver);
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

  const reset = useCallback(() => {
    setDragging(null);
    setDragOver(null);
    markedRef.current = new Map();
    setMarkedIds(new Set());
  }, []);

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      const from = cellOf(active.data.current);
      const drop = cellOf(over?.data.current);
      // Las marcadas más la de soltar (sin repetir)
      const targets = new Map(markedRef.current);
      if (drop && over?.id !== active.id) targets.set(drop.id, drop);
      reset();
      if (!from) return;
      const accepted = [...targets.values()].filter((to) => to.accepts(from));
      if (accepted.length) from.copyTo(accepted, actions, dropWithShiftRef.current);
    },
    [actions, reset],
  );

  // Un día solo se suelta en otro, y están todos en su fila: se desplaza la tabla, si no cabe a lo ancho, pero no la página
  const canScroll = useCallback(
    (element: Element) => !(dragging instanceof PresetCell) || element === scrollRef.current,
    [dragging, scrollRef],
  );

  const dndProps = {
    sensors,
    collisionDetection: pointerWithin,
    autoScroll: { threshold: SCROLL_THRESHOLD, canScroll },
    onDragStart: ({ active }: DragStartEvent) => {
      setDragging(cellOf(active.data.current) ?? null);
    },
    onDragOver: ({ active, over }: DragOverEvent) => {
      setDragOver((over?.id !== active.id && cellOf(over?.data.current)) || null);
    },
    onDragEnd,
    onDragCancel: reset,
  };

  return {
    /** La celda arrastrada y la de debajo, si admite la copia; null: no se está arrastrando */
    dragCells: dragging && { from: dragging, to: dragOver?.accepts(dragging) ? dragOver : null },
    markedIds,
    dndProps,
  };
};

export default useCellDrag;
