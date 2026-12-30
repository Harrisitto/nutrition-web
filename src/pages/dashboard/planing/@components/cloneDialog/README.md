# Clonar una semana o un día

Ventana que se abre al soltar una semana sobre otra (calendario) o un día sobre otro (tabla, también al pegar con el
teclado). La usan [calendar](../calendar/README.md) y [table](../table/README.md): solo llaman a `requestClone` de
`useClone()` ([context/cloneContext.ts](context/cloneContext.ts)).

- **[provider.tsx](provider.tsx)**: `CloneProvider`, montado una vez en la página de planificación. Lleva la clonación
  pendiente y pinta la ventana. Lee el origen al soltar. Con alguna receta se abre la ventana.
  Sin ninguna, solo si el destino tiene algo que se perdería (en una semana, comidas, entrenos, comentarios, eventos o
  documentos; en un día, comidas); con el destino vacío se clona sin preguntar.
- **[index.tsx](index.tsx)**: primero la pregunta ([question.tsx](@components/question.tsx)). "No" clona con la
  selección de partida: se mantienen solo las recetas con candado y la base de datos vuelve a elegir las demás. "Sí"
  abre la tabla. Sin recetas en el origen no hay pregunta, solo el aviso de que el destino se sustituye
  ([emptySource.tsx](@components/emptySource.tsx)). Cerrar no clona nada. Si la clonación falla, sale el aviso y la
  ventana sigue abierta con lo marcado. La pregunta y la tabla leen la clonación pendiente, la selección, `confirm` y
  `close` de `useCloneSelection()`, un contexto aparte del de `useClone()`: marcar una celda no repinta la
  planificación ni el calendario.
- **[@components/cloneGrid.tsx](@components/cloneGrid.tsx)**: días en columnas y comidas en filas, en el orden de la
  tabla de planificación. Pulsar una celda mantiene o suelta su receta, con el candado que tenga en origen, y el
  candado de la celda se cambia solo en las que se mantienen. La cabecera de cada comida, cada día y "Todas" es un
  solo botón, con su candado siempre delante del nombre: pulsarlo mantiene todas las recetas del grupo con candado, y
  si ya lo estaban, las suelta (`toggleGroupLocked`). Se ve cerrado solo cuando todas las del grupo se mantienen con
  candado. Mantener un grupo sin candado se hace celda a celda. Una celda con alimentos añadidos lleva "+N", como
  en la tabla, y la vista del ratón dice cuáles son: los añadidos se copian siempre, se mantenga la receta o no, así
  que en una que no se mantiene irán encima de la receta que se elija. Las comidas libres o vacías salen apagadas y
  las filas sin ninguna receta no salen. Con el ratón encima sale la misma ficha de cantidades que en la tabla, con
  el nombre de la receta arriba: en la celda puede salir cortado.
- **[context/cloneSelection.ts](context/cloneSelection.ts)**: la selección y su contexto. Empieza con las que llevan
  candado en el origen. Las comidas son `PlannedMeal` (`src/helpers/plannedMeal.ts`), como en la tabla.

La ventana, la ficha al pasar el ratón y los botones están en [shared](../shared/README.md).

La clonación es `useClonePlanning` (`services/tanstack/user/clone.ts`), la misma para semanas y días: una sola RPC con
todos los destinos (o se clona en todos o en ninguno) y un solo aviso. Las que se mantienen van en `keep` (`KeptMeal[]`, con su fecha de origen): la base de datos copia su receta con sus
cantidades y deja el candado que diga. En las demás vuelve a elegirla, sin candado. El origen no cambia nunca.
