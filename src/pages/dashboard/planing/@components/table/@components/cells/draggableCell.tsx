import { useCallback, useContext, useEffect, type ReactNode } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { MarkedCellsContext } from "../../context/markedCellsContext";
import type { Cell } from "./@shared/data";

/** Lo que dnd-kit lleva de cada celda, tanto de la arrastrada como de la de destino */
export interface CellDndData {
  cell: Cell;
}

interface DraggableCellProps {
  cell: Cell;
  /** Recibe si la celda se está arrastrando, para que el contenido no se expanda mientras tanto */
  children: (state: { isDragging: boolean }) => ReactNode;
}

/**
 * Celda arrastrable (si `canCopy`; si no, solo receptora, p.ej. una comida vacía) y receptora (dnd-kit). Una
 * comida soltada sobre otra celda de comida se copia allí; un día soltado sobre otro día clona sus comidas (lo
 * decide `Cell.copyTo`). El arrastre se gestiona en hooks/events/drag.ts. Los listeners van en el contenedor:
 * el click normal sigue abriendo el editor gracias al umbral de distancia del sensor. Durante el arrastre, la
 * tecla `markCell` (Configuración → Teclado, por defecto espacio) sobre otra celda la marca (anillo) y al
 * soltar se copia también en ella.
 */
const DraggableCell = ({ cell, children }: DraggableCellProps) => {
  const { id } = cell;
  const data: CellDndData = { cell };

  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    transform,
    isDragging,
  } = useDraggable({ id, data, disabled: !cell.canCopy });
  
  const { setNodeRef: setDropRef, isOver, active } = useDroppable({ id, data });

  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      setDragRef(node);
      setDropRef(node);
    },
    [setDragRef, setDropRef],
  );

  // Solo se resalta si soltar ahí hace algo: otra celda del mismo tipo
  const from = (active?.data.current as CellDndData | undefined)?.cell;
  const canReceive = isOver && active?.id !== id && !!from && cell.accepts(from);
  // Marcada en este arrastre: también recibirá la copia al soltar
  const isMarked = useContext(MarkedCellsContext).has(id);

  useEffect(() => {
    if (isDragging) {
      document.body.style.cursor = "grabbing";
    } else {
      document.body.style.cursor = "";
    }
  }, [isDragging]);

  return (
    <div
      ref={setRef}
      {...attributes}
      {...listeners}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={`rounded-lg transition-shadow ${
        isDragging ? "relative z-20 cursor-grabbing opacity-70 shadow-lg" : ""
      } ${
        canReceive
          ? "ring-2 ring-nutrition-green ring-offset-1"
          : isMarked
            ? "outline-dashed outline-2 outline-offset-1 outline-nutrition-green/70"
            : ""
      }`}
    >
      {children({ isDragging })}
    </div>
  );
};

export default DraggableCell;
