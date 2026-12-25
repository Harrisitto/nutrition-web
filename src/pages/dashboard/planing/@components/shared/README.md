# Compartido de la planificación

Lo que usan la [tabla](../table/README.md) y la [ventana de clonar](../cloneDialog/README.md), más lo que necesitan
esas piezas.

- **[portal.tsx](portal.tsx)**: `ModalShell`, la ventana. Se queda con el foco, lo devuelve al cerrar y cierra con Esc.
- **[leaveWarning.tsx](leaveWarning.tsx)** y **[hooks/leaveGuard.ts](hooks/leaveGuard.ts)**: aviso al cerrar con
  cambios sin guardar. Hoy solo los usa la tabla.
- **[hoverCard.tsx](hoverCard.tsx)**: ficha con las cantidades y los macros de una comida al pasar el ratón. Sus datos
  salen de [hooks/mealPreview.ts](hooks/mealPreview.ts) y la pintan [macrosLine.tsx](macrosLine.tsx) e
  [ingredientLines.tsx](ingredientLines.tsx).
- **[macroChip.tsx](macroChip.tsx)**: el chip de kcal o de un macro.
- **[hooks/hoverAnchor.ts](hooks/hoverAnchor.ts)** y **[hooks/cardPosition.ts](hooks/cardPosition.ts)**: cuándo y
  dónde sale una ficha flotante al lado de una celda.
- **[styles.ts](styles.ts)**: botones de las ventanas de recetas y de clonar.
