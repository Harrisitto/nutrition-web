import type { MouseEvent } from "react";

/**
 * Para el `onClick` de la página: un botón pulsado con el ratón no se queda con el foco. Si se lo quedara, Enter y espacio
 * volverían a pulsarlo en vez de llegar a la tabla, también al cerrar una ventana, que devuelve el foco a quien lo tenía.
 * Con el teclado (Tab y Enter) lo conserva
 */
export const releaseMouseFocus = (e: MouseEvent<HTMLElement>) => {
  // detail 0: pulsado con el teclado
  if (e.detail === 0 || !(e.target instanceof Element)) return;
  const button = e.target.closest("button");
  if (!button || button !== document.activeElement) return;
  // Las ventanas atienden ellas su teclado. Las de un portal no están dentro de la página, aunque su click suba por React
  if (!e.currentTarget.contains(button) || button.closest('[role="dialog"]')) return;
  button.blur();
};
