import type { KeyboardEvent } from "react";

/**
 * La navegación de la tabla escucha el teclado en window. Al escribir en un campo de la cabecera ninguna tecla debe
 * llegarle: las flechas no moverían el cursor y Enter abriría una celda en vez de saltar de línea. En los botones basta
 * con las que los pulsan, para que con uno enfocado se pueda seguir moviendo la selección de la tabla con las flechas.
 */
export const stopTableKeys = (e: KeyboardEvent) => {
  const isField =
    e.target instanceof HTMLTextAreaElement ||
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLSelectElement;
  if (isField || e.key === "Enter" || e.key === " " || e.key === "Escape") e.stopPropagation();
};
