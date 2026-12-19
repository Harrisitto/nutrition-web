# Clonar una semana o un día

Ventana que se abre al soltar una semana sobre otra (calendario) o un día sobre otro (tabla, también al pegar con el
teclado). La usan [calendar](../calendar/README.md) y [table](../table/README.md).

- **[hooks/cloneRequest.ts](hooks/cloneRequest.ts)**: lee el origen al soltar. Sin ninguna receta no hay nada que
  preguntar y se clona; con alguna, se abre la ventana.
- **[index.tsx](index.tsx)**: primero la pregunta ([question.tsx](@components/question.tsx)). "No" clona como siempre:
  `keep: null`, la base de datos conserva solo las recetas con candado y elige otra en las demás. "Sí" abre la tabla.
  Cerrar no clona nada. Si la clonación falla, sale el aviso y la ventana sigue abierta con lo marcado.
- **[@components/cloneGrid.tsx](@components/cloneGrid.tsx)**: días en columnas y comidas en filas, en el orden de la
  tabla de planificación. Pulsar una celda mantiene o suelta su receta; pulsar una comida, un día o "Todas", las de su
  grupo. El candado se cambia celda a celda, solo en las que se mantienen. Las comidas libres o vacías salen apagadas y
  las filas sin ninguna receta no salen. Con el ratón encima sale la misma ficha de cantidades que en la tabla.
- **[hooks/cloneSelection.ts](hooks/cloneSelection.ts)**: la selección. Empieza con las que llevan candado en el origen.

Las que se mantienen van en `keep` (`KeptMeal[]`, con su fecha de origen): la base de datos copia su receta con sus
cantidades y deja el candado que diga. En las demás elige otra receta, sin candado. El origen no cambia nunca.
