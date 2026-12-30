# Compartido de la planificación

Lo que usan la [tabla](../table/README.md) y la [ventana de clonar](../cloneDialog/README.md), más lo que necesitan
esas piezas.

- **[hoverCard.tsx](hoverCard.tsx)**: ficha con las cantidades y los macros de una comida al pasar el ratón. Sus datos
  salen de [hooks/mealPreview.ts](hooks/mealPreview.ts) y la pintan [macrosLine.tsx](macrosLine.tsx) e
  [ingredientLines.tsx](ingredientLines.tsx).
- **[macroChip.tsx](macroChip.tsx)**: el chip de kcal o de un macro.
- **[hooks/hoverAnchor.ts](hooks/hoverAnchor.ts)** y **[hooks/cardPosition.ts](hooks/cardPosition.ts)**: cuándo y
  dónde sale una ficha flotante al lado de una celda.
- **[hooks/shiftHeld.ts](hooks/shiftHeld.ts)**: si se está aguantando Mayús (leyenda de las celdas y de la ficha de cantidades). En un campo de texto no cuenta, salvo con `data-shift-info`.
- **[mouseFocus.ts](mouseFocus.ts)**: que un botón pulsado con el ratón no se quede con el foco ni con las teclas de la
  tabla.
- **[styles.ts](styles.ts)**: botones de las ventanas y fichas (cancelar, confirmar y borrar).
