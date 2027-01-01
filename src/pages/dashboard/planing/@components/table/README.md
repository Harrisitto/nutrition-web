# WeeklyMeals table

Tabla semanal (7 columnas de día + 1 columna de etiqueta) que muestra y edita
la planificación nutricional del usuario: presets del día, comidas, horas de
entrenamiento, kcal de entrenamiento, carreras y comentarios/eventos/enlace y el documento adjunto del día. Debajo,
la barra de totales del día (kcal, balance y macros; ver más abajo). Se monta desde [index.tsx](index.tsx) como
`WeeklyMeals`.

## Flujo

Evento → celda → actions → estado de la tabla o mutación → UI.

1. Los listeners ([hooks/events/](hooks/events)) solo encuentran la `Cell`: la seleccionada (teclado), la de
   debajo del ratón (copiar y pegar) o las del arrastre. No saben de tipos de fila, índices ni base de datos.
2. Llaman a un método de la celda (`copyTo`, `accepts`, `canCopy`) o a una acción (`open`, `close`, `move`).
3. Las acciones ([context/actions.ts](context/actions.ts)) cambian el estado de la tabla
   ([hooks/selection.ts](hooks/selection.ts)) o lanzan una mutación de TanStack Query
   ([hooks/actions.ts](hooks/actions.ts)).
4. La UI se repinta con los contextos y las queries invalidadas.

Todos los editores guardan por las acciones: reciben la `cell` y, en las comidas, guardan con sus métodos
(`cell.save(…, actions)`, `saveAmounts`, `remove`). El aviso de error lo da solo cada hook de TanStack (`onError`; al
copiar comidas, `useCopyMeal`), así que ni los editores ni los listeners lo tratan. Los dos flujos:

```
evento + Cell → actions → mutación (TanStack) → caché → rows → UI      p. ej. guardar, pegar
evento + Cell → actions → contexto (TableStateContext) → UI            p. ej. flechas, abrir, cerrar
```

## Añadir una funcionalidad

1. **Evento.** Con una tecla: un `useEffect` en [hooks/events/](hooks/events), y la tecla en
   `keyboardCommands.tableNavigation` del slice `config` y en los textos es/en. Con un clic: `onClick` en el
   componente de la celda, sin `useEffect`.
2. **Acción.** Se declara en [context/actions.ts](context/actions.ts) y se implementa en
   [hooks/actions.ts](hooks/actions.ts).
3. **Lo que dependa del tipo de celda** va en un método de su `data.ts` que recibe `actions`.

### Una tecla que actúa sobre una celda

Se define en la clase de la celda; no hace falta otro listener ni tocar la leyenda:

1. La tecla, en `keyboardCommands.tableNavigation` del slice `config` (tipo y valor por defecto) y su nombre en
   `configuration.sections.keyboard.commands` (es/en).
2. En el `data.ts` de la celda, un elemento más en `get options()`: `{ command, label, run }`, con el texto en
   `dashboardTable.legend`. `run(actions)` llama a un método de la celda.
3. Si la acción no se puede hacer (la comida no tiene receta, el día está vacío), `options` no la devuelve: así ni sale en
   la leyenda ni la tecla hace nada.

### Abrir un modal

Si es de una celda, se abre con `actions.open(cell, view)`:

```
clic o Enter → actions.open(cell, view) → editing = { cellId, view } → DayCell monta el Editor del tipo de celda
             → <Editor cell view cellRef onClose /> (onClose cierra solo esa apertura)
```

Sin `view` se abre el editor de la celda. Si un tipo de celda abre más cosas, las define en su `data.ts` como
`CellView` ([context/state.ts](context/state.ts)); la tabla no sabe cuáles son, solo cómo se abren (`isBesideCell`).
Hoy, las comidas, en `MEAL_VIEWS` ([meal/data.ts](@components/cells/meal/data.ts)): `types`, la lista de tipos
(clic derecho o tecla), `recipes`, todas las recetas (tecla, en un hueco), `amounts`, la ficha de cantidades (lápiz o tecla), y `diet`, crear la dieta del cliente. Y los días,
en `PRESET_VIEWS` ([preset/data.ts](@components/cells/preset/data.ts)): `create`, guardar el día como preajuste. Las dos
ventanas de crear son la misma, [nameScopeInput.tsx](@components/inputs/default/nameScopeInput.tsx): nombre y para quién.

Lo normal es abrirse encima de la tabla y seleccionar la celda. Con `isBesideCell` (`amounts`) se abre al lado: no
mueve la selección, que centraría la fila y separaría la ficha de su celda, ni le quita el resaltado. Con cualquier
cosa abierta, las flechas y la tecla de abrir no actúan sobre la tabla.

La celda solo pinta su botón: el editor lo monta [dayCell.tsx](@components/cells/dayCell.tsx), fuera del componente
de la celda, porque los eventos de un portal suben por React y arrastrarían la celda.

- **Dar editor a una celda:** un componente con `CellEditorProps` ([cells/@shared/data.ts](@components/cells/@shared/data.ts))
  y ponerlo en `Editor` en el mapa de `dayCell.tsx`.
- **Que un tipo de celda abra más cosas además del editor:**
  1. Añadirla a sus vistas en `data.ts` (como `MEAL_VIEWS`).
  2. Pintarla en su editor según `view` ([mealEditor.tsx](@components/cells/meal/@components/mealEditor.tsx)).
  3. Llamar a `actions.open(cell, VISTA)` desde el botón, un listener o un método de la celda.

Para abrirlo con una tecla nueva, un elemento en `Cell.options` cuyo `run` llame a un método de la celda (`openTypes`,
`openAmounts`).

Si es de varias celdas o se usa también fuera de la tabla, lleva un provider por encima de la tabla y una acción
propia. Hoy solo el de clonar (`actions.cloneDay` → `requestClone`, `CloneProvider`), que usa también el calendario
y a veces no se abre.

## Piezas principales

- **[index.tsx](index.tsx)** — componente raíz. Solo compone: filas y columnas en una
  instancia de `@tanstack/react-table`, selección, acciones, contextos, listeners,
  autoscroll y el `<table>`.
- **[hooks/selection.ts](hooks/selection.ts)** — `useCellSelection`: la celda resaltada y la que tiene algo
  abierto (`editing`; `select`, `hide`, `open`, `close`, `move`).
- **[hooks/rows.ts](hooks/rows.ts)** — construye el array de `Row` (una
  entrada por fila) a partir de varias queries de TanStack Query (planning,
  meals, meals del usuario, sus ingredientes, macros de cada comida y carreras de la semana). Las comidas salen como
  `PlannedMeal` ([src/helpers/plannedMeal.ts](../../../../../helpers/plannedMeal.ts)): todo lo que se sabe de una
  comida de un día (tipo, receta, candado, comentario, kcal, pautados, ingredientes y adicionales). Las filas que
  dependen de los mismos datos van en un solo `useMemo`: las de entreno por un lado, y comentarios, eventos, enlace y
  documento por otro. Luego se concatenan, intercalando filas de cabecera (`isFullWidth: true`) entre secciones.
  Las filas fijas se filtran según `state.config.showRowsInTable` (Redux,
  persistido; se edita en Configuración → Teclado). Las claves y su sección
  están en `TABLE_ROW_SECTIONS` del slice `config`. Si una sección se queda
  sin filas visibles, su cabecera tampoco se muestra.
- **[hooks/columns.ts](hooks/columns.ts)** — define las columnas de
  `react-table`: una columna fija de etiqueta (`rowLabel`) y una por cada día
  de la semana, todas con la misma celda
  ([cells/dayCell.tsx](@components/cells/dayCell.tsx)).
- **[hooks/events/navigation.ts](hooks/events/navigation.ts)** — navegación por teclado
  (flechas para mover la selección, Enter para abrir el editor, Escape para
  cerrarlo). Las teclas son configurables vía Redux
  (`state.config.keyboardCommands.tableNavigation`).
- **[hooks/events/clipboard.ts](hooks/events/clipboard.ts)** — copiar y pegar por teclado. Lo monta
  [@components/tableClipboard.tsx](@components/tableClipboard.tsx) con la celda de debajo del ratón y el aviso, aparte de
  `index.tsx` para que mover el ratón no vuelva a renderizar la tabla.
- **[hooks/events/options.ts](hooks/events/options.ts)** — las teclas propias de cada celda (`Cell.options`), sobre la
  misma celda que copiar y pegar.
- **[@components/cellLegend.tsx](@components/cellLegend.tsx)** — la leyenda de una celda: las teclas que hacen algo en ella.
  La lista y el «⇧ Más info» ([@components/keyList.tsx](@components/keyList.tsx)) son también los de la ficha de cantidades.
- **[hooks/events/drag.ts](hooks/events/drag.ts)** — arrastrar una celda sobre otra para copiarla.
- **[cells/@shared/data.ts](@components/cells/@shared/data.ts)** — `ALL_IDS`, las clases base `Row` (la semana) y
  `Cell` (una fila en un día), `ValueCell` (celda con un valor en texto), `HeaderRow` (cabeceras de sección), `CellProps` y `CellEditorProps`.
- **[@components/cells/](@components/cells)** — una carpeta por tipo de fila (`preset`, `autoGenerate`, `meal`,
  `training`, `race`, `text`, `document`), con su `data.ts` (su `Row` y su `Cell`) y el componente de la celda.
  Lo propio de cada tipo (editores, hooks) va dentro, en `@components/` y `@hooks/`.
- **[@components/inputs/default/](@components/inputs/default)** — los editores genéricos (número, texto, lista)
  que se abren en modal ([ModalShell.tsx](../../../../../components/global/ModalShell.tsx)) al pulsar/seleccionar
  una celda editable. Los propios de un tipo están en su carpeta de `cells/`.
- **[context/](context)** — los contextos de la tabla: las acciones sobre las celdas
  ([actions.ts](context/actions.ts), `TableActions`), el estado de selección y edición
  ([state.ts](context/state.ts)) y las celdas marcadas al arrastrar. El valor de las acciones se monta en
  [hooks/actions.ts](hooks/actions.ts) y no cambia al mover la selección.
- Lo que también usa la ventana de clonar (ventana, ficha al pasar el ratón, chips de macros...) está en
  [shared](../shared/README.md).
- **[styles.ts](styles.ts)** — clases Tailwind compartidas (fondos de
  cabecera, chips de celda, anillos de resaltado).

## Modelo de datos: `Row` y `Cell`

La semana vive en la fila (`Row`) y el día en la celda (`Cell`, `row.cell(date)`, con la fecha `YYYY-MM-DD` de
`FromDate.save()`). Cada `Row` tiene:

- `id` — uno de los valores de `ALL_IDS`, identifica el *tipo* de fila.
- `isEditable` — si la fila se puede editar o abrir: todas menos las cabeceras (`!isFullWidth`), que la
  navegación salta.
- `onAction` (opcional) — filas que no abren editor: abrir la celda (click o Enter) ejecuta `onAction(date)` en vez
  de marcarla en `editing`. La fila de carreras lo usa para fijar el día y navegar a `APP_ROUTES.RACES`.
- `isFullWidth` — `true` para filas de cabecera de sección (ocupan todo el
  ancho, sin columnas de día).
- `getCellId(date)` — id estable de celda (`Cell.id`), usado para saber qué
  celda está en edición/resaltada. Las subclases lo sobrescriben para incluir un
  discriminador extra (`mealId`, `trainingHour`) porque puede haber varias
  filas del mismo `id` base.
- `key` — identifica la fila entre refetches (las instancias se reconstruyen);
  es también el selector del DOM para el autoscroll (ver más abajo).

`row.cell(date)` crea una sola `Cell` por fecha (cada subclase implementa `createCell`), así `memo` evita repintar
las celdas que no cambian. Cada `Cell` guarda el valor de su día y dice si se puede copiar (`canCopy`), su texto
corto (`text`), qué es compatible (`accepts`) y cómo se copia en otras (`copyTo(targets, actions, withShift)`, en la celda de
origen): las clases no pueden usar hooks, así
que reciben las acciones. Por defecto no se copia ni se pega.

| Fila / celda | `data.ts` | Guarda |
| --- | --- | --- |
| `PresetRow` / `PresetCell` | [preset](@components/cells/preset/data.ts) | — |
| `AutoGenerateRow` / `AutoGenerateCell` | [autoGenerate](@components/cells/autoGenerate/data.ts) | kcal de entreno, comidas y kcal del día |
| `MealRow` / `MealCell` | [meal](@components/cells/meal/data.ts) (una fila por comida de [hooks/mealSlots.ts](hooks/mealSlots.ts): las marcadas o, con «Comidas del cliente», las suyas) | el `PlannedMeal` del día y si ya han llegado las comidas de la semana (`isLoaded`) |
| `TrainingHcRow` / `TrainingHcCell` | [training](@components/cells/training/data.ts) (una fila por hora) | la hora y el entreno del día (kcal y HC), que se pasan como valores anteriores al guardar |
| `TrainingKcalRow` / `TrainingKcalCell` | [training](@components/cells/training/data.ts) | kcal planificadas (que se pasan como anteriores al guardar) y calculadas |
| `RaceRow` / `RaceCell` | [race](@components/cells/race/data.ts) | kcal ingeridas en la carrera |
| `TextRow` / `TextCell` | [text](@components/cells/text/data.ts) (comentarios, eventos, enlace) | el texto |
| `DocumentRow` / `DocumentCell` | [document](@components/cells/document/data.ts) | el id del documento |

## Selección, edición y navegación por teclado

[hooks/selection.ts](hooks/selection.ts) mantiene dos estados:

- `selection: { row, col }` — índice de fila (dentro de `editableRows`, es
  decir, solo filas con `isEditable`) y de columna (índice de día, 0–6)
  resaltados actualmente.
  `isHidden` la quita de la vista al pinchar fuera de las celdas ([hooks/outsidePress.ts](hooks/outsidePress.ts)):
  no se resalta ninguna, Enter no hace nada y copiar y pegar solo van a la de debajo del ratón. La primera flecha la vuelve a mostrar donde estaba.
- `editing: { cellId, view } | null` — `Cell.id` de la celda que tiene algo abierto y qué es (`view`; `null`, su editor), o
  `null`.

`useKeyboardNavigation` escucha `keydown` a nivel de `window` y traduce las
teclas configuradas en las acciones `move`, `open` y `close`:

- Flechas → mueven `row`/`col` (con wrap-around circular).
- Tecla de selección (Enter por defecto) → abre el editor de la celda
  resaltada, solo si la fila es editable.
- Tecla de salida (Escape por defecto) → cierra el editor sin mover la
  selección. Lo que se abre junto a la celda (`isBesideCell`) no lo cierra la tabla: atiende él la tecla, para avisar
  si hay cambios sin guardar.
- Copiar (`copyCell`, "c" por defecto) y pegar (`pasteCell`, "v" por defecto)
  → [hooks/events/clipboard.ts](hooks/events/clipboard.ts), con el editor cerrado y sobre la celda de debajo del ratón
  ([hooks/hoveredCell.ts](hooks/hoveredCell.ts)), sin tener que abrirla; si el ratón no está en ninguna o lo último
  que se ha usado son las flechas, sobre la resaltada. La celda copiada o pegada pasa a ser la resaltada (`select`).
  No actúan con Ctrl/Cmd/Alt ni escribiendo en un campo. Se
  copian las celdas con `canCopy`: para que una fila se pueda copiar, su `Cell`
  define `canCopy`, `copyTo` y, si hace falta, `detail` (lo que `text` añade a la etiqueta); las de un valor en
  texto extienden `ValueCell`, que ya da `canCopy` y `detail`. Solo se pega en una celda compatible según `Cell.accepts`
  (mismo id base; si no, aviso de error):
  comida en cualquier comida (`useCopyMeal`; con Mayús, con su receta), día en día de la fila de presets
  (abre la ventana de clonar, `actions.cloneDay` → `requestClone`), kcal de entreno en kcal de entreno y cualquier hora de HC en
  cualquier hora de HC (`useSaveTraining`, con su ajuste automático: si el guardado falla no se reajustan las comidas
  y, si falla el reajuste, se avisa y el entreno queda guardado; si alguna comida se queda sin receta, un aviso por día
  dice cuáles), documento,
  y comentarios/eventos/enlace en su misma fila (`useMutatePlaning`). Comidas y días se copian como referencia:
  al pegar se copia lo que haya en ese momento en el origen. Una comida vacía
  no se copia. Lo copiado vive en estado y se pierde al recargar.
  [@components/clipboardBadge.tsx](@components/clipboardBadge.tsx) lo muestra
  encima de la celda en la que se pegaría (`absolute` dentro de un contenedor
  `relative` fuera del scroll; se recoloca con cada render, al hacer scroll
  horizontal y al redimensionar). Es `pointer-events-none` para no tapar
  clicks y se oculta con un editor abierto y donde no se puede pegar. En la celda
  copiada dice "Copiado". En otra, si es una comida, qué pega cada tecla
  ([mealPasteKeys.tsx](@components/cells/meal/@components/mealPasteKeys.tsx)): sola, los mismos macros con la
  receta que elija la base de datos; con Mayús, la misma receta. Igual con candado que sin él. En las demás filas, el
  día y `Cell.text`: etiqueta de la fila y valor (en el documento, su nombre).
  Al arrastrar una comida sale la misma etiqueta sobre la celda de debajo, con lo que pasa al soltarla y al soltarla
  con Mayús.
  Al pegar deja de mostrarse (`CopiedCell.isPasted`), pero se puede seguir pegando en otras celdas. Con el editor
  cerrado, la tecla `exitCell` (Escape) vacía el portapapeles.
- Leyenda: la misma etiqueta dice «⇧ Más info» en la celda en la que actúan las teclas y, aguantando Mayús
  ([shiftHeld.ts](../shared/hooks/shiftHeld.ts)), las enseña: abrir (solo en la resaltada, que es en la que actúa Enter),
  las de `Cell.options`, copiar y pegar si hay algo que se pueda pegar. Sale debajo de la celda si encima no cabe, y la
  ficha de la comida se esconde mientras tanto. El aviso se quita en la configuración
  (`config.defaults.showShiftHint`), también en la ficha de cantidades; la lista sale siempre al aguantar Mayús.
- Añadir receta (`addRecipe`, "r") en un hueco sin comida: abre todas las recetas del cliente (`MEAL_VIEWS.recipes`), las
  de su dieta primero, sin elegir antes un tipo. Se guarda como «Receta propia»: sin pauta y con las cantidades de partida.
  En una comida sin receta no hay tecla, porque la de abrir ya lleva a las recetas; la leyenda la llama «Añadir receta»
  (`Cell.openLabel`).
- Cambiar tipo (`openTypes`, "t"), cantidades (`openAmounts`, "e"), guardar como receta (`saveAsRecipe`, "g", solo con
  adicionales) y añadir a la dieta (`addToDiet`, "d", solo sin ellos) en las comidas, y
  guardar como preajuste (`createPreset`, "p") en los días → `Cell.options`.

Añadir a la dieta ([mealDiet.ts](@components/cells/meal/@hooks/mealDiet.ts)) pone la receta en la copia del cliente, en esa
comida. Sin dieta, abre la ventana de crearla; con una receta del cliente, solo para él, porque los demás no la ven. Una
dieta solo guarda recetas: si la comida lleva adicionales, primero hay que guardarla como receta. Crear la dieta es
una sola llamada (`nutri_diets_create_for_client`).

Guardar como receta ([mealRecipe.ts](@components/cells/meal/@hooks/mealRecipe.ts)) crea una receta propia con los
alimentos y las cantidades de la comida, a nombre del cliente (la ven él y su nutricionista) o del nutricionista (la ven
todos sus clientes), y la pone en la comida sin adicionales. Lo hace la base de datos en una sola llamada
(`user_planning_meals_save_as_recipe`): el cliente come lo mismo, pero la pauta pasa a incluir los adicionales y puede
cambiar el tipo. Guardar un día como preajuste guarda los tipos, no las recetas
([preset](../../../preset/README.md)).

Al hacer click directamente en una celda, `actions.open(cell)` (en `hooks/selection.ts`)
salta la selección a esa celda y abre su editor (con una `view` que se abre al lado, la selección no se mueve). Busca la fila por `Row.key`,
no por índice de array ni por referencia, porque `rows` se reconstruye con
instancias nuevas cada vez que las queries revalidan.

## Autoscroll vertical

Cuando `selection.row` cambia con el teclado, un efecto en
`index.tsx` centra verticalmente la fila seleccionada en el viewport. Con el ratón no: la fila se movería debajo de él.

1. Cada `<tr>` no-cabecera lleva `data-row-key={row.original.key}`.
2. `selectedRowKey` sale de la celda seleccionada (`editableRows[selection.row]`).
3. Un `useEffect` que depende de `selectedRowKey` busca el `<tr>` por ese
   atributo y llama a `scrollIntoView({ block: "center", behavior: "smooth" })`.
4. Solo si el cambio viene del teclado (`centerRequest`, que sube `move`), así que tampoco salta al montar la tabla.

Como `selectedRowKey` es un string derivado del contenido (no de la
referencia del array), cambiar de columna o que `rows` se reconstruya tras un
refetch no dispara el scroll — solo un cambio real de fila lo hace.

## Renderizado de celdas

[cells/dayCell.tsx](@components/cells/dayCell.tsx) elige por `row.getRowId()` el componente y el editor. Al componente
le pasa `{ cell, isEditing, isHighlighted }` (`CellProps`) y al editor, que solo monta con la celda abierta,
`{ cell, view, cellRef, onClose }` (`CellEditorProps`):

| `ALL_IDS` | Componente | Editor |
| --- | --- | --- |
| `INPUT_PRESET` | [CellPresetDay](@components/cells/preset/presetCell.tsx) | [PresetDayEditor](@components/cells/preset/@components/presetEditor.tsx) |
| `INPUT_AUTO_GENERATE` | [CellAutoGenerate](@components/cells/autoGenerate/autoGenerateCell.tsx) | [AutoGenerateEditor](@components/cells/autoGenerate/@components/autoGenerateInput.tsx) |
| `INPUT_MEAL` | [CellMeal](@components/cells/meal/mealCell.tsx) | [MealEditor](@components/cells/meal/@components/mealEditor.tsx) (`MealTypeEditor` o la ficha de cantidades, según `view`) |
| `INPUT_TRAINING_HC` | [CellNumeric](@components/cells/training/numericCell.tsx) | [NumericCellEditor](@components/cells/training/@components/numericCellEditor.tsx) |
| `INPUT_TRAINING_KCAL` | [CellTrainingKcal](@components/cells/training/kcalCell.tsx) (`CellNumeric` y, debajo, las calculadas desde Health o Strava) | `NumericCellEditor` |
| `INPUT_RACES` | [CellRace](@components/cells/race/raceCell.tsx) | — (`onAction`: navega a `APP_ROUTES.RACES`) |
| `INPUT_COMMENTS`, `INPUT_EVENTS` | [CellText](@components/cells/text/textCell.tsx) | [TextCellEditor](@components/cells/text/@components/textCellEditor.tsx) |
| `INPUT_CUSTOM_URL` | `CellText` (solo `https://`, `TextCell.isValid`) | `TextCellEditor` |
| `INPUT_DOCUMENT` | [CellDocument](@components/cells/document/documentCell.tsx) | [DocumentSelectEditor](@components/cells/document/@components/documentSelectInput.tsx) |

Las columnas de día usan siempre el mismo `columnDef.cell`
([cells/dayCell.tsx](@components/cells/dayCell.tsx)) y lo que cambia le llega por los contextos.
`FlexRender` hace `createElement(cell)`: si `cell` fuera una función nueva cada vez
que cambian los datos, React remontaría todas las celdas y los editores abiertos
perderían su estado (p.ej. el paso de receta a ingredientes).

Cada celda usa `isHighlighted` (y la de comida, `isEditing`, para no enseñar la ficha del ratón) y abre con las
acciones (`useTableActions()`: `open(cell, view)`); cierra el editor con su `onClose`. La de comida lleva la ficha al
pasar el ratón y cómo se abre cada cosa, y [mealChip.tsx](@components/cells/meal/@components/mealChip.tsx) pinta el
chip. El modal en sí vive en [ModalShell.tsx](../../../../../components/global/ModalShell.tsx) y se renderiza en un
portal; cada input usa las mismas teclas de guardar/cerrar que la navegación de la tabla
(`saveData`/`exitCell`) para mantener el flujo 100% accesible por teclado.

## Layout

La primera columna es `sticky left-0` para mantener la etiqueta visible al
hacer scroll horizontal (`overflow-x-auto` en el contenedor). Lleva el fondo de la tabla para que los días pasen por
debajo sin pisar los nombres de las filas. Las 7 columnas
de día se reparten el espacio restante a partes iguales (`w-[14.28%]`). Las
filas de cabecera de sección ocupan todo el ancho con `colSpan`.

La cabecera de cada día ([cells/preset/presetCell.tsx](@components/cells/preset/presetCell.tsx)) lleva debajo del nombre la
fecha corta en el idioma de la web ("28 dic"), para leer la semana sin subir al calendario, también cuando
cambia de mes. El día de hoy, si está en la semana, va en azul.
En la esquina, en vez del nombre de la fila, a cuántas semanas está de la de hoy: «+1 semana», «-2 semanas» o «Esta
semana» ([weekOffset.tsx](@components/cells/preset/@components/weekOffset.tsx)). La flecha junto al nombre dice
que se abre algo: los preajustes ([preset/@components/presetSelectInput.tsx](@components/cells/preset/@components/presetSelectInput.tsx)). Se abre sin
ninguno marcado, para que un Enter de más no sustituya las comidas del día. Al elegir uno sigue abierta hasta que la
semana está releída, y si falla también, para reintentar: cada hora de entreno se guarda con las demás del día, y con las
de antes se perderían las del preajuste. Si el día tiene comidas, "Guardar como
preajuste" lo abre en el formulario de preajustes ([preset/README.md](../../../preset/README.md)). Si el día tiene
algo, en la cabecera de la ventana sale "Limpiar", que pregunta antes ([clearDayConfirm.tsx](@components/cells/preset/@components/clearDayConfirm.tsx), con el
foco en "Cancelar") y borra el día entero (`cell.clear` → `useDeletePlaning`): la base de datos borra con él sus comidas.

## Barra de totales del día

[@components/dayTotalsBar.tsx](@components/dayTotalsBar.tsx) va debajo de la tabla y se queda pegada al borde de abajo
de la pantalla mientras se ve la tabla. Los
números **no se calculan en el cliente**: salen de la RPC `user_planning_days_macros` (`useFetchMacrosForDateRange` en
`services/tanstack/user/macros.ts`, leída en [hooks/dayTotals.ts](hooks/dayTotals.ts)). Cualquier mutación que cambie
comidas, ingredientes extra, kcal/HC de entrenamiento, carreras o mediciones debe llamar a `invalidateMacros(userId)`.

- **Resumen** (por defecto): por cada día, las kcal ingeridas, el balance (ingeridas menos gastadas) con una flecha y
  los g/kg de hidratos, proteína y grasa (H, P, G; los g/kg salen al pasar el ratón), sin el nombre ni la fecha del día:
  cada uno va bajo su columna. En la primera columna, la media de los días con comidas, con el rótulo "Media" encima.
  Las cifras de los días van con el interlineado justo para que la barra no sea más alta que la columna de la media.
- **Detalle**: el botón de las flechas, a la izquierda de la barra (solo ahí), despliega una línea por dato: kcal
  gastadas, desglosadas debajo, en pequeño, en el basal por el factor de actividad (`bmr_kcal` de la RPC) y el entreno
  (`total_burning_training_kcal`); kcal ingeridas, balance y cada macro en g/kg y en gramos. En la primera columna van
  el nombre de cada línea y la media; en las de los días, un símbolo pequeño (llama, pulso, pesa, cubiertos, balanza y
  las letras H, P y G) que dice lo que es al pasar el ratón. Desplegada dura la sesión (`config.dayTotalsExpanded`, sin persistir).
- Las gastadas son el metabolismo basal por el factor de actividad del cliente más las kcal de entreno. Un día sin
  comidas tendría de balance todo el gasto: en el resumen sale "Sin comidas" y en el detalle solo sus gastadas. No
  cuenta en la media, tampoco en la de las gastadas, para que el balance medio sea la resta de las otras dos.
- El balance va en color neutro: si un déficit está bien o mal depende del objetivo del deportista.
- Va fuera del contenedor con scroll horizontal, porque dentro `sticky` se pegaría a él y no a la pantalla. Copia el
  ancho de cada columna de la tabla (medido en su primera fila con celdas, con `ResizeObserver` y en cada render) y su
  desplazamiento horizontal; la columna de la media queda fija a la izquierda, como la de etiquetas.
- En una columna estrecha el balance baja a otra línea.
- Se muestra u oculta con el botón "Totales del día" de la botonera de encima de la tabla
  ([../toolbar](../toolbar/README.md)). Cambia el mismo ajuste que Configuración → Teclado, "Barra fija"
  (`showRowsInTable.dayTotals`), así que se guarda.

## Fila de documento

La última fila (`INPUT_DOCUMENT`) adjunta al día uno de los documentos del
nutricionista. `DocumentRow` guarda el `user_planing.document_id` de cada fecha y
[cells/document/documentCell.tsx](@components/cells/document/documentCell.tsx) busca el nombre en
`useFetchMyDocuments`. Al abrirla, [document/@components/documentSelectInput.tsx](@components/cells/document/@components/documentSelectInput.tsx)
muestra un select con todos sus documentos (más "Limpiar", que lo quita) y guarda
con `DocumentCell.save` (`actions.savePlaning`, upsert de `document_id`), igual que al pegar. La base de datos
(`tr_protect_user_planing_document`) solo deja adjuntar documentos propios a
clientes propios con suscripción activa.

## Receta e ingredientes adicionales de una comida

La receta de una comida está en sus filas de `user_planning_meal_ingredients` (queries en
`services/tanstack/data/ingredients.ts`), que apuntan a la comida por `(client_id, date, meal_id)`:

- `recipe_id` con valor: línea de la receta, copiada por la base de datos con las cantidades del
  objetivo de la comida (congeladas). Solo se cambia su cantidad o unidad; se quita poniéndola a 0 (se queda y no
  suma). No se insertan ni se borran (42501).
- `recipe_id` NULL: ingrediente adicional (cantidad > 0). Un adicional puede repetir un ingrediente
  de la receta, así que los filtros de update/delete llevan siempre `recipe_id`.

`user_planning_meals.recipe_id` se calcula de esas filas (NULL = "Comida libre": macros pautadas
más los adicionales). PostgREST no embebe la receta desde la comida: `useFetchPlaningMealsForDate`
la embebe desde una de sus filas (`recipe_rows`, con `catalog_recipes` / `user_recipes`) y la deja en
`recipe` (`{ id, name }` o null). Las kcal de cada comida salen de la RPC `user_planning_meals_macros`
(`useFetchMealMacrosForDateRange`), que ya cuenta receta y adicionales.

Lo pautado en la comida son `kcal`, `carbs`, `protein` y `fat` de `user_planning_meals`: los del último cambio
del nutricionista, solo para la receta (los adicionales van aparte); null, sin pauta. Planificar un tipo escribe sus macros
(`target` en `useMutatePlaningMeals`); cambiar la receta o sus líneas pauta lo que suman. Lo que cambia el cliente no la mueve. El tipo no
se guarda: `type` (`meal_type(...)`) es el que más se acerca a esas macros, lo busca la base de datos en cada lectura
y es null si ninguno tiene cada macro a menos del 10 % (mínimo 2 g), o sin pauta. Entonces la celda enseña solo la receta, y el editor
ofrece «Macros de la comida» para elegir receta sin cambiarlas. No se lee `type_id`.

Al cambiar el tipo o la receta, la base de datos vuelve a copiar la receta (se pierden los ajustes
de sus líneas) y deja los adicionales. El tipo "receta propia" (`custom_recipe_type_id()`, macros a cero) se usa como un tipo más: la base de datos lo
acepta (reactivado el 2026-11-30), `scored_search_recipe_types_for_client` lo ofrece y su selector de recetas
(`useCustomRecipeTypeId`, en `services/tanstack/data/catalogIds.ts`) muestra solo las recetas propias, todas, sin el interruptor del
catálogo (las recetas del catálogo no valen en ese tipo). La receta se copia con sus cantidades de partida (no se
escala); las macros de la comida son las de la receta. Las 54 comidas viejas del tipo 23 conservan sus adicionales:
si se les pone una receta hay que quitarlos a mano.

A cualquier línea (de la receta o adicional) se le puede poner un producto concreto de Open Food Facts
(`product_id`, su código de barras) con el botón del código de barras
([meal/productField.tsx](@components/cells/meal/@components/productField.tsx)). Abre el selector
([meal/inputs/productPanel.tsx](@components/cells/meal/@components/inputs/productPanel.tsx)) en la columna derecha del editor de ingredientes, en
lugar de la lista de alimentos; desde la ficha de la receta y la del lápiz, abre el editor con ese selector. Busca en
`catalog_food_products` (`services/tanstack/data/foodProducts.ts`) según se escribe, empezando por el nombre del
alimento: con un código de barras, ese producto; con otro texto, por nombre o marca (RPC
`scored_search_food_products`, mínimo 3 letras). Enseña la foto de Open Food Facts (CC BY-SA; su dominio está en la
CSP de `index.html`) y los macros por 100 g; al pulsar uno se pone. Solo
cambia los macros, que pasan a ser los del producto por 100 g: las cantidades, las unidades y lo pautado no cambian. Al
cambiar o volver a poner la receta, sus líneas lo pierden (la base de datos las copia de nuevo); los adicionales lo
conservan. Como lo demás del borrador, no se guarda hasta pulsar "Guardar".

- [meal/inputs/mealSelectInput.tsx](@components/cells/meal/@components/inputs/mealSelectInput.tsx) es el editor de la comida: una vacía se
  abre en la lista de tipos y una ya puesta, en las recetas de su opción ("Cambiar tipo" vuelve a la lista). El clic
  derecho en la celda la abre siempre en la lista (`MEAL_VIEWS.types`). La opción que ya tiene la comida (su tipo más
  cercano, "Macros de la comida" si ninguno lo está, o "Receta propia" sin pauta) va la primera, marcada
  "Actual" (con candado si la receta es fija), y no se repite debajo. Con pauta enseña las macros pautadas; el
  comentario y la marca de dieta, solo si la página de su tipo está cargada. Pulsar un
  tipo lo guarda y cierra: la receta la elige la base de datos. "Elegir receta", al lado de cada tipo, abre
  sus recetas sin guardar nada. Pulsar el tipo que ya tiene la comida tampoco guarda: vuelve a sus recetas, para no
  soltar una con candado. La lista de tipos no lleva "Cancelar" ni "Guardar" (`showActions={false}` del selector
  común): se elige pulsando un tipo o con Enter, y se cierra con Esc, el botón "Esc" o el clic fuera. Los tipos salen
  de la RPC
  `scored_search_recipe_types_for_client` (`useFetchRecipeTypes({ clientId, mealId, date })`), ordenados por las
  veces que se han puesto al cliente en esa comida (`p_meal_id`) desde 30 días antes hasta 15 después del lunes de la
  semana que se planifica (`p_current_date`), y paginados al hacer scroll.
  Si el cliente tiene recetas de su dieta en esa comida, van primero los tipos a los que llega alguna
  (`diet_fit`, marca "Dieta"); los demás llevan "Sin recetas de la dieta" (ver `pages/dashboard/diet/README.md`).
- [meal/inputs/recipeSelectInput.tsx](@components/cells/meal/@components/inputs/recipeSelectInput.tsx) tiene la lista de recetas del tipo a la
  izquierda y la ficha de la seleccionada a la derecha ([meal/recipeSheet.tsx](@components/cells/meal/@components/recipeSheet.tsx)),
  con las cantidades y los macros que le saldrían al cliente. Seleccionar (clic o flechas) no guarda. Las
  cantidades se pueden cambiar ahí mismo, como con el lápiz, en cualquier receta de la lista y en "Sin receta
  fija": valen para ese día y se guardan con la receta. Con algo sin guardar, cerrar avisa (ver "Salir sin guardar"
  más abajo). Bajo el título,
  la ficha enseña el total de la comida con los cambios y, si la comida no es la receta tal cual (gramos cambiados
  a mano o alimentos añadidos, guardados o no), la diferencia con el objetivo de la comida
  (las macros pautadas o, sin ellas, las del tipo; [meal/@hooks/mealGoal.ts](@components/cells/meal/@hooks/mealGoal.ts),
  [meal/mealTotals.tsx](@components/cells/meal/@components/mealTotals.tsx)). La preparación sale plegada y se
  despliega al pulsarla, sin quitar el foco del buscador; abierta, sigue abierta al pasar de receta mientras la
  ventana esté abierta (el estado lo guarda la ventana, no la ficha). Se guarda con:
  - "Fijar receta", a la izquierda: `is_fixed_recipe`, con candado, el cliente no puede cambiarla.
  - "Guardar · puede cambiarla", a la derecha (también Enter): la receta sin fijar; el cliente puede poner otra del
    mismo tipo. En "Sin receta fija" es el único botón: la ficha enseña la receta que saldría
    (`useFetchMealRecipePreview`, RPC `user_planning_meals_preview_recipe`) y se guarda esa, sin fijar, para que
    quede la que se ha visto: la base de datos no garantiza elegir dos veces la misma. Recibe las macros del objetivo;
    si la RPC falla, o el objetivo no tiene macros («Receta propia», no se pide), se guarda sin receta y la elige al
    guardar.
  - En «Receta propia» no hay macros a las que escalar. La lista se abre en las recetas propias (en todas, si la comida
    no tiene receta o se está añadiendo una) y el interruptor cambia entre unas y otras. Una de la lista de todas se
    guarda pautando las macros que suma con sus cantidades de partida, porque sin pauta la base de datos solo admite
    recetas propias; la comida pasa a tener el tipo más cercano. Una propia, desde su lista, se guarda sin pauta.
  - Con gramos de la receta cambiados a mano (los que "Cantidades del tipo" devolvería), una nota encima de los
    botones, sin bloquear: al guardar, la comida pasa a tener pautado lo que suman, y sin candado, si el cliente
    cambia la receta, la nueva se ajusta a esas macros. Los alimentos añadidos se quedan siempre, así que no avisan.
  - Guardar sin fijar una comida que estaba fijada pide confirmación ("Guardar fijada", con el foco, o "Guardar sin
    fijar"; Escape la quita): Enter guarda sin fijar y soltaría el candado sin querer. Elegir "Sin receta fija" ya
    es soltarla y no pregunta.

  La receta que ya tiene la comida sale arriba. "Actual" marca la seleccionada, la que quedará al guardar (con
  candado si es la fijada). Se abre en lo que hay guardado (la fijada, o "Sin receta fija"), así que guardar sin
  tocar nada no cambia la comida. Debajo está el comentario sobre la receta
  (`recipe_comment`, máx. 200 caracteres): va con cualquier guardado y vacío lo borra. `useMutatePlaningMeals` solo
  lo envía si viene en la llamada, y poner un preajuste no lo manda, así que no lo pisa. "Limpiar", en la cabecera al lado de
  "Esc", quita la comida sin preguntar.

  "Añadir alimento", debajo de las cantidades, abre el editor de ingredientes. "Hecho" vuelve a la ficha con lo
  tocado, **sin guardar**: se guarda con la receta. Las líneas cambiadas a mano van por receta; los adicionales son
  de la comida y siguen al mirar otra.

  Cada alimento lleva a la derecha una papelera, también sin guardar hasta "Guardar". Un adicional sale de la lista;
  una línea de la receta se queda a 0, atenuada y con "Quitada", y su botón la vuelve a poner: con la cantidad
  guardada y su unidad si no estaba quitada al abrir; si no, con la de la receta en el objetivo. Escribir 0 en la cantidad también la
  quita. Quitar una línea es cambiar gramos de la receta: salen la diferencia y la nota de gramos cambiados a mano.
  Los botones quedan fuera del tabulador y no quitan el foco, así que Enter sigue guardando.

  Si la receta no es la que tenía la comida, la base de datos copia sus líneas al guardar y después se actualizan
  solo las cambiadas a mano. Las demás quedan como las copia ella: pasa cada alimento a la última unidad con la que
  lo tomó el cliente y, si alguno cambia, reajusta el resto. La ficha enseña esas mismas cantidades antes de
  guardar (RPC `user_planning_meals_recipe_lines`, `useFetchMealRecipeLines`, con la fecha, la comida, la receta
  (del catálogo o propia) y las macros del objetivo; sin macros, las cantidades de partida), así que lo que se ve es
  lo que se guarda. Mientras llegan, la ficha enseña "Cargando" en vez de las cantidades y los macros.
  Las cantidades se enseñan como están guardadas, aquí, en la vista del ratón y en la celda desplegada
  (`cleanAmount`, en `src/helpers/food.ts`, solo quita el ruido de decimales).

  Un toggle encima de la lista cambia entre las recetas de la base de datos (RPC
  `scored_search_recipes_for_type`, `useFetchTopRecipesForUser`, ordenadas por score, con las propias
  que llegan; con `p_meal_id` = la comida que se edita, primero las de la dieta del cliente para
  esa comida, marcadas "Dieta" (`in_diet`); cursor (in_diet, score, id); en las propias la marca sale de
  las filas de la dieta, sin reordenar) y las propias del nutricionista y del cliente
  (RPC `get_custom_recipes_for_type` con `p_type_id` = el tipo que se planifica, o todas sin él,
  `useFetchCustomRecipesForType`, paginadas por id). Si se elige la opción que ya tiene la comida y
  esta tiene pauta, la lista de la base de datos va con `p_macros` y las cantidades
  salen de la RPC `preview_recipes_for_macros`; con otro tipo, sin comida guardada o sin objetivo, todo va
  por el tipo (`user_recipe_type_ingredients`). La lista de propias se filtra siempre por el tipo; la que no
  llega al objetivo se muestra con sus cantidades de partida. Solo se pide la lista visible. Se abre
  con el valor de `config.defaults.displayDefaultNutritionistRecipes` (configuración de la tabla).
- [meal/inputs/ingredientsSelectInput.tsx](@components/cells/meal/@components/inputs/ingredientsSelectInput.tsx)
  trabaja sobre el mismo borrador (`MealDraft`, ver abajo) con dos listas: las líneas de la receta (cambiar cantidad o unidad; la
  papelera la pone a 0 y se puede volver a poner) y los adicionales (añadir del catálogo, cambiar y quitar). Un
  alimento nuevo entra en su primera unidad (gramos si los tiene) con su cantidad de partida (`Food.serving`: la
  `default_amount` de la base, lo que se suele pautar). Al cambiar la unidad, la cantidad se convierte con el mismo
  redondeo que la base de datos (`Food.amountFor`: a la mínima de la unidad, `min_scale`), y volver a la de antes recupera la cantidad exacta. "Volver" descarta el borrador y "Hecho" lo deja en la ficha.
  Va en dos columnas: a la izquierda la comida y, al final, su total y, con la misma condición que en la ficha, la
  diferencia con el objetivo de la comida ([meal/mealTotals.tsx](@components/cells/meal/@components/mealTotals.tsx)): cada
  macro sale en verde si cae dentro de `Macros.tolerance`, la regla de encaje de la base, y en ámbar si no. Sin
  líneas de receta, el total suma los macros del objetivo, como la ficha de cantidades. Edita un borrador
  sobre las filas con las que se abrió (`opened`), así que «reponer» y los cambios se cuentan desde ellas; «Hecho»
  las aplica sobre el del padre (`MealDraft.take`). A la derecha, el buscador, con las kcal por 100 g de cada alimento y solo los
  publicados (`isSelectableIngredient`; los retirados siguen viéndose en las comidas que ya los llevan):
  Enter añade el primer resultado que se pueda añadir, el cursor salta a su cantidad y Enter en ella vuelve al
  buscador; lo añadido se resalta un momento. Con cambios, cerrar avisa, y "Volver" descarta sin preguntar.
- Borrador de cantidades ([src/helpers/mealDraft.ts](../../../../../helpers/mealDraft.ts), `MealDraft`): el mismo
  en la ventana de recetas, el lápiz y "Añadir alimento". Guarda solo lo cambiado (por
  fila, `recipeId`-alimento) encima de las filas de partida: las líneas que llegan o se refrescan con la ficha abierta
  aparecen sin perder lo escrito, y cada receta conserva sus cambios al ir y volver. Lee lo escrito (coma o punto,
  `parseAmount`) y el producto puesto en cada fila (`setProduct`; no se pierde al cambiar la cantidad o la unidad), y
  da las filas (cada una con su `initial`, como era de partida), si valen, si hay cambios, si difiere
  de la receta, los macros y lo que se guarda. Recibe al crearse de dónde salen los alimentos (`foodOf`) y las líneas
  de la receta (`mealLines`). El estado es `useMealDraft`
  ([meal/@hooks/mealDraft.ts](@components/cells/meal/@hooks/mealDraft.ts)). Si no se pueden pedir las líneas de la receta
  (`useFetchMealRecipeLines`), la ficha y el lápiz lo dicen.
- Salir sin guardar ([hooks/leaveGuard.ts](hooks/leaveGuard.ts) y
  [inputs/default/leaveWarning.tsx](@components/inputs/default/leaveWarning.tsx)): en la ventana de recetas, el
  lápiz y "Añadir alimento", si hay cambios sin guardar, Esc (o la tecla de salir configurada), el botón "Esc" de
  la cabecera y el clic fuera no cierran: sale encima de los botones "Tienes cambios sin guardar", con "Salir sin
  guardar" y "Seguir editando" (con el foco, para que Enter no haga perder nada). Esc lo quita y el foco vuelve
  donde estaba; "Guardar" sigue a mano. Cuentan como cambio las cantidades, los alimentos añadidos o quitados, el
  candado del lápiz y el comentario de la receta; mirar otras recetas de la lista, no. "Cancelar" y "Volver"
  cierran sin preguntar, porque ya dicen que se descarta. El clic fuera y el botón "Esc" no sacan el foco del
  contenido de la ventana ([ModalShell.tsx](../../../../../components/global/ModalShell.tsx)): si lo sacaran, las
  teclas dejarían de llegarle.
  Al guardar la comida (`cell.save` → `actions.saveMeal`, en
  [meal/@hooks/saveMeal.ts](@components/cells/meal/@hooks/saveMeal.ts)) van en una sola llamada (`useMutatePlaningMeals`)
  la comida con su pauta y receta y, si se han tocado, sus alimentos (`ingredients`: las líneas de la receta cambiadas a
  mano y todos los adicionales, que quedan exactamente así).
  Después cierra el modal. Si falla no se guarda nada y el editor sigue abierto. Los macros se escalan con `Food.macros`.
- Una receta sin fijar no se distingue de una elegida por la base de
  datos: al clonar un día o una semana se pregunta cuáles se mantienen, y se vuelve a elegir al generar el día y si
  cambian las etiquetas del cliente. Al crear la comida la base de datos cambiaría una receta sin fijar que no cumple
  esas etiquetas (la lista de recetas del nutricionista no las filtra), pero respeta la que manda el nutricionista
  si llega a las macros.
- [cells/meal/mealCell.tsx](@components/cells/meal/mealCell.tsx) muestra el objetivo ([meal/@hooks/mealTarget.ts](@components/cells/meal/@hooks/mealTarget.ts)):
  el tipo o, si la pauta no se parece a ninguno, sus macros (H107 P35 G13). A su izquierda, el candado si la receta es
  fija; a su derecha, `+N` si tiene ingredientes adicionales. Debajo, la receta ("Comida libre" si no tiene). Con hover (o con la celda
  seleccionada) se ven el nombre entero, cada adicional con su cantidad y el comentario sobre la receta
  (`PlannedMeal.comment`).
  Con hover, además y salvo mientras se arrastra una celda, [hoverCard.tsx](../shared/hoverCard.tsx) enseña al lado las kcal y los
  macros de la comida, los alimentos de la receta y los adicionales, con sus cantidades. Va en un portal y sin
  recibir el puntero: dentro de la celda crecería tapando las comidas vecinas. Las cantidades salen de las filas de
  la comida ([mealPreview.ts](../shared/hooks/mealPreview.ts)), las mismas que lee la app. La foto y la preparación están
  en la ventana de recetas, al pulsar la celda.
  El lápiz abre
  [meal/amountsCard.tsx](@components/cells/meal/@components/amountsCard.tsx): las mismas cantidades, editables. Valen
  solo para ese día. Los macros cambian al escribir, con la diferencia con el objetivo en las mismas condiciones que en
  la ventana de recetas, y se guardan con "Guardar" o Enter (`cell.saveAmounts`, con todas las filas de la
  comida; la comida solo se escribe si cambia el candado). Una línea de la receta a 0 se quita; un adicional tiene que ser mayor que 0. La papelera y "Volver a
  poner" funcionan como en la ventana de recetas.
  "Añadir alimento" abre el editor de ingredientes, y su "Hecho" guarda. Con cambios, cerrar avisa; "Cancelar" no.
  "Fijar receta" pone o quita el candado desde ahí: sin él, el cliente puede cambiar de receta y la nueva se
  ajusta a las macros que suman los gramos puestos a mano; con gramos cambiados lo dice una nota. Se guarda con lo demás.
  Se usa entera con el teclado. Arriba y abajo pasan de una cantidad a otra (también en la ventana de recetas) y Tab da
  la vuelta dentro de la ficha ([focus.ts](../../../../../helpers/focus.ts), el mismo que `ModalShell`). Las letras son
  las de `keyboardCommands.amountsCard`: `toggleFood` y `openProduct` actúan sobre la fila de la cantidad con el foco y
  las atiende `amountFields`; `addFood` y `toggleFixed`, `amountsCard`. Solo van en la ficha, y no hacen nada con el
  aviso de cambios abierto ni mientras se guarda. Una tecla que escribe o edita la cantidad gana a la configurada
  ([meal/@hooks/amountCommands.ts](@components/cells/meal/@hooks/amountCommands.ts)). Al quitar una fila o volver del
  editor de ingredientes, el foco sigue en una cantidad. Aguantando Mayús,
  [meal/amountsLegend.tsx](@components/cells/meal/@components/amountsLegend.tsx) enseña al lado las que hacen algo.
  Los campos ([meal/amountFields.tsx](@components/cells/meal/@components/amountFields.tsx); un alimento añadido lleva
  la etiqueta "Añadido". La lista es una rejilla común a todas las filas: la columna de la unidad mide lo que la
  más larga de la lista, hasta 72 px, así que las cantidades quedan alineadas y la papelera junto a la unidad; un
  nombre largo, como "Cacito (scoop)", pasa a dos líneas. La unidad sale con su
  nombre del catálogo, también en la vista del ratón y en la celda desplegada)
  son los mismos que en la ventana de recetas. En las dos,
  "Cantidades del tipo" sale solo si los gramos no son los que lleva la receta en el
  objetivo de la comida (`useFetchMealRecipeLines`: las que guarda la base en esa comida, en la unidad del cliente) y
  vuelve a ellos, también los de un alimento quitado. Cada línea sigue en
  su unidad; los adicionales, y un alimento que el cliente ha cambiado por otro, se quedan como están.
  Las dos fichas se colocan con [cardPosition.ts](../shared/hooks/cardPosition.ts).
  El color de la celda sale de las kcal de la comida (`user_planning_meals_macros`).
- Copiar arrastrando: las celdas de comida y la cabecera de cada día
  ([cells/preset/presetCell.tsx](@components/cells/preset/presetCell.tsx)) van dentro de
  [cells/draggableCell.tsx](@components/cells/draggableCell.tsx) (dnd-kit, con la `Cell` como dato).
  El `DndContext` está en [index.tsx](index.tsx) y su lógica en [hooks/events/drag.ts](hooks/events/drag.ts), con un
  umbral de 6px para que el click siga abriendo el editor. Cerca del borde de arriba o de abajo la página se desplaza sola
  (`SCROLL_THRESHOLD`), salvo al arrastrar un día: todos están en la misma fila. Solo se suelta sobre una celda compatible (`Cell.accepts`). Durante el arrastre, pulsar la tecla `markCell` (Configuración → Teclado, por defecto espacio) sobre
  otra celda compatible la marca (otra vez, la desmarca) (anillo discontinuo, `context/markedCellsContext.ts`); al soltar
  se copia en las marcadas y en la de destino con una sola RPC: o en todas o en ninguna. Cancelar (Escape) no copia nada. Las copias son RPCs
  (una sola transacción: si algo falla no se guarda nada), en
  [meal/@hooks/copyMeal.ts](@components/cells/meal/@hooks/copyMeal.ts) y `services/tanstack/user/{meals,clone}.ts`:
  - Comida sobre comida: `useCopyMeal` → `useCopyPlaningMeal` → `user_planning_meals_copy_many`. Copia la pauta, el
    comentario y los adicionales; lo que tuviera el destino se sustituye. Si se suelta o se pega con Mayús
    (`keepRecipe`) va tal cual, con su receta, sus cantidades y su candado; si no, la base de datos elige la receta
    para la misma pauta (puede salir la misma) y queda sin candado, aunque el origen lo lleve. El aviso lleva 5 s un botón «Deshacer» (`useUndoCopyMeal` →
    `user_planning_meals_undo_copies`): cada comida de destino vuelve a estar como antes de copiar (receta, cantidades,
    candado, comentario y pauta) o se quita si no la había. Solo se deshace la última copia. Las comidas cambiadas
    después se quedan como están: si son todas sale un error y, si son algunas, se deshace el resto y se avisa de cuántas.
  - Día sobre día: `actions.cloneDay` → `requestClone` → `useClonePlanning` → `user_planning_days_clone_many`. El día de destino
    queda con las mismas comidas e ingredientes que el origen. No copia `user_planing` (entreno,
    comentarios, eventos...). Si el día tiene recetas, antes abre [cloneDialog](../cloneDialog/README.md) para
    elegir cuáles se mantienen. Es la misma ventana que al clonar una semana en el calendario.
