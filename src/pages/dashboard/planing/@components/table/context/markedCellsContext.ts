import { createContext } from "react";

/**
 * Celdas marcadas (tecla `markCell`) durante el arrastre actual (por `Cell.id`): al soltar se copia también en
 * ellas. Lo llena hooks/events/drag.ts y lo lee DraggableCell para resaltarlas
 */
export const MarkedCellsContext = createContext<ReadonlySet<string>>(new Set());
