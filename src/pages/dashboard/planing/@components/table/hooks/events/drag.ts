import { useCallback, useEffect, useRef, useState } from "react";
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
import type { TableActions } from "../../context/actions";

// Fuera del hook: un objeto nuevo en cada render cambiaría los sensores y repintaría
// todas las DraggableCell, con memo o sin él
const POINTER_SENSOR_OPTIONS = { activationConstraint: { distance: 6 } };

const cellOf = (data: unknown) => (data as CellDndData | undefined)?.cell;

/**
 * Arrastrar una celda sobre otra la copia (`Cell.copyTo`). Devuelve las props del `DndContext` y las celdas
 * marcadas, para resaltarlas
 */
const useCellDrag = (actions: TableActions) => {
  // El umbral de distancia deja pasar el click normal (abrir el editor) sin iniciar un arrastre
  const sensors = useSensors(useSensor(PointerSensor, POINTER_SENSOR_OPTIONS));

  // Celda bajo el puntero y celdas marcadas (tecla markCell) en el arrastre actual. Las marcadas van en un
  // ref (para leerlas al soltar sin depender del render) y en estado (para resaltarlas)
  const [dragging, setDragging] = useState<Cell | null>(null);
  const overRef = useRef<Cell | null>(null);
  const markedRef = useRef(new Map<string, Cell>());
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
      // Solo celdas compatibles, nunca el origen
      if (!to || !to.accepts(dragging) || to.id === dragging.id) return;
      // Alterna: sobre una celda ya marcada la desmarca
      if (markedRef.current.has(to.id)) markedRef.current.delete(to.id);
      else markedRef.current.set(to.id, to);
      setMarkedIds(new Set(markedRef.current.keys()));
    };
    // Captura: se ejecuta antes que los listeners de la navegación
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () =>
      window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [dragging, markCellKey]);

  const reset = useCallback(() => {
    setDragging(null);
    overRef.current = null;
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
      if (accepted.length) from.copyTo(accepted, actions);
    },
    [actions, reset],
  );

  const dndProps = {
    sensors,
    collisionDetection: pointerWithin,
    onDragStart: ({ active }: DragStartEvent) => {
      setDragging(cellOf(active.data.current) ?? null);
    },
    onDragOver: ({ over }: DragOverEvent) => {
      overRef.current = cellOf(over?.data.current) ?? null;
    },
    onDragEnd,
    onDragCancel: reset,
  };

  return { markedIds, dndProps };
};

export default useCellDrag;
