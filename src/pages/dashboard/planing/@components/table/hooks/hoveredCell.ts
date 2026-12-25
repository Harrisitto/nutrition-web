import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

export interface HoveredCell {
  /** `getCellId("")` de su fila (el `data-row-key` de su <tr>) */
  rowKey: string;
  /** Índice del día (0-6) */
  col: number;
}

type Point = { x: number; y: number };

/**
 * Celda de día que hay debajo del ratón; null si no está sobre ninguna o si lo último que se ha usado son las
 * flechas (`releaseHover`), hasta que el ratón se mueva
 */
const useHoveredCell = (tableRef: RefObject<HTMLTableElement | null>) => {
  const [hovered, setHovered] = useState<HoveredCell | null>(null);
  const pointRef = useRef<Point | null>(null);
  const lastPointRef = useRef<Point | null>(null);

  const locate = useCallback(() => {
    const point = pointRef.current;
    const cell = point && document.elementFromPoint(point.x, point.y)?.closest("td");
    const rowKey = cell && tableRef.current?.contains(cell) ? cell.closest("tr")?.dataset.rowKey : undefined;
    // La primera columna es la etiqueta de la fila
    const next = cell && rowKey && cell.cellIndex > 0 ? { rowKey, col: cell.cellIndex - 1 } : null;
    setHovered((prev) => (prev?.rowKey === next?.rowKey && prev?.col === next?.col ? prev : next));
  }, [tableRef]);

  // Sin dependencias a propósito: con cualquier render la tabla puede moverse debajo del ratón quieto. Solo se
  // actualiza el estado si cambia la celda, así que no hay bucle
  useLayoutEffect(locate);

  useEffect(() => {
    const onPointerMove = ({ clientX: x, clientY: y }: PointerEvent) => {
      // Al desplazarse la página, el navegador puede avisar de un movimiento con el ratón quieto
      if (lastPointRef.current?.x === x && lastPointRef.current.y === y) return;
      lastPointRef.current = pointRef.current = { x, y };
      locate();
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("scroll", locate, { capture: true, passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", locate, { capture: true });
    };
  }, [locate]);

  const releaseHover = useCallback(() => {
    pointRef.current = null;
    setHovered(null);
  }, []);

  return { hovered, releaseHover };
};

export default useHoveredCell;
