import { useLayoutEffect, useRef, useState, type RefObject } from "react";

const GAP = 20;
const MARGIN = 8;

/**
 * Posición de una ficha flotante (`fixed`) al lado de una celda: a la derecha y, si no cabe, a la izquierda;
 * centrada en la celda sin salirse de la ventana. `contentKey`: lo que cambia la altura de la ficha
 */
export const useCardPosition = (
  anchor: DOMRect,
  width: number,
  contentKey: unknown,
): {
  ref: RefObject<HTMLDivElement | null>;
  style: { top: number; left: number; width: number };
} => {
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(anchor.top);

  useLayoutEffect(() => {
    const height = ref.current?.offsetHeight ?? 0;
    const centered = anchor.top + anchor.height / 2 - height / 2;
    setTop(Math.max(MARGIN, Math.min(centered, window.innerHeight - height - MARGIN)));
  }, [anchor, contentKey]);

  const fitsRight = anchor.right + GAP + width + MARGIN <= window.innerWidth;
  const left = fitsRight ? anchor.right + GAP : Math.max(MARGIN, anchor.left - GAP - width);

  return { ref, style: { top, left, width } };
};
