# Clonar una semana o un día

Ventana que se abre al soltar una semana sobre otra (calendario) o un día sobre otro (tabla, también al pegar con el
teclado). La usan [calendar](../calendar/README.md) y [table](../table/README.md).

- **[hooks/cloneRequest.ts](hooks/cloneRequest.ts)**: lee el origen al soltar. Con alguna receta se abre la ventana.
  Sin ninguna, solo si el destino tiene algo que se perdería (en una semana, comidas, entrenos, comentarios, eventos o
  documentos; en un día, comidas); con el destino vacío se clona sin preguntar.
- **[index.tsx](index.tsx)**: primero la pregunta ([question.tsx](@components/question.tsx)). "No" clona como siempre:
  `keep: null`, la base de datos conserva solo las recetas con candado y vuelve a elegir las demás. "Sí" abre la tabla.
  Sin recetas en el origen no hay pregunta, solo el aviso de que el destino se sustituye
  ([emptySource.tsx](@components/emptySource.tsx)). Cerrar no clona nada. Si la clonación falla, sale el aviso y la
  ventana sigue abierta con lo marcado.
- **[@components/cloneGrid.tsx](@components/cloneGrid.tsx)**: días en columnas y comidas en filas, en el orden de la
  tabla de planificación. Pulsar una celda mantiene o suelta su receta; pulsar una comida, un día o "Todas", las de su
  grupo. El candado solo existe en las que se mantienen y se cambia en cada celda o, para todo un grupo, en el de su
  cabecera: al lado de cada comida, cada día y "Todas" sale uno en cuanto el grupo tiene alguna receta mantenida.
  Está cerrado si todas las mantenidas del grupo lo llevan; pulsarlo se lo pone a todas, o se lo quita si ya lo
  llevaban (`toggleGroupFixed`). Sin ninguna mantenida su hueco queda reservado, para que la cabecera no se mueva. Las comidas libres o vacías salen apagadas y
  las filas sin ninguna receta no salen. Con el ratón encima sale la misma ficha de cantidades que en la tabla, con
  el nombre de la receta arriba: en la celda puede salir cortado.
- **[hooks/cloneSelection.ts](hooks/cloneSelection.ts)**: la selección. Empieza con las que llevan candado en el origen.

Las que se mantienen van en `keep` (`KeptMeal[]`, con su fecha de origen): la base de datos copia su receta con sus
cantidades y deja el candado que diga. En las demás vuelve a elegirla, sin candado. El origen no cambia nunca.
