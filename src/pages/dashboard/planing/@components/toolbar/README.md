# Botonera de la planificación

[index.tsx](index.tsx) (`PlaningToolbar`) va entre la cabecera del cliente y la tabla semanal. Junta en un sitio fijo
los controles de la tabla, que antes estaban repartidos (la tarjeta de ajuste automático bajo el calendario, el botón de
la barra en la fila "Generar"). Todo son preferencias del nutricionista del slice `config`, no datos del cliente.

| Grupo | Botones | Estado |
|---|---|---|
| Totales del día (izquierda) | Muestra u oculta la barra fija. Su detalle se abre solo desde la propia barra (⇕) | `showRowsInTable.dayTotals` (se guarda) |
| Filas visibles (izquierda, junto al anterior) | Desplegable ([@components/rowsMenu.tsx](@components/rowsMenu.tsx)) con las comidas y las filas fijas de la tabla, y un enlace a Configuración → Teclado, donde además se ordenan las comidas | `showMealsInTable`, `showRowsInTable` (se guardan) |
| Ajuste automático (derecha) | "Kcal de entreno" y "HC de entreno": recalcular las comidas del día al cambiar el entrenamiento | `autoAdjustMeals` (se guarda) |

- Los botones activos van en verde oscuro y los inactivos con contorno ([styles.ts](styles.ts)).
- La navegación de la tabla escucha el teclado en `window`: la botonera corta Enter, espacio y Escape para que no abran
  ni cierren además la celda seleccionada.
- El desplegable de filas se cierra al pulsar fuera o con Escape. Se abre hacia abajo con el alto que quede hasta el
  borde de la pantalla, o hacia arriba si abajo no hay sitio.

La cabecera de encima sale plegada para que la tabla quede cerca del calendario. Tiene dos apartados, que se abren y se
pliegan con el mismo botón, sin que se mueva. Si se abren, siguen abiertos aunque se cambie de cliente, hasta recargar
(`config.planingHeaderExpanded`, sin persistir):

- **Datos del cliente** ([../header/collapsible.tsx](../header/collapsible.tsx)): plegados enseñan solo una línea con el
  peso, el basal, el factor de actividad, el objetivo y la dieta asignada.
- **Notas** ([../header/notes.tsx](../header/notes.tsx)): el formulario de nota nueva y, debajo, las 3 últimas del
  cliente, con o sin consulta, y un botón para verlas todas (`useFetchClientNotes`). Se editan, se completan y se eliminan
  ahí mismo. Plegadas enseñan cuántas hay y cuántas tareas quedan pendientes. Solo las ve el nutricionista. Al plegar
  no se pierde lo escrito; al cambiar de cliente sí, para no guardarlo en otro.

Lo que se teclea en los campos de la cabecera no llega a la navegación de la tabla, que escucha en `window`
([../header/keyboard.ts](../header/keyboard.ts)): si no, en una nota las flechas no moverían el cursor y Enter no
saltaría de línea.

El basal y el factor de actividad (también al desplegar los datos) son los de la semana actual, como el peso.
`get_bmr` solo devuelve su producto (Mifflin-St Jeor por el factor), así que el factor se resuelve en la web igual
que en la base, con los registros de la medición ([src/helpers/measures.ts](../../../../../helpers/measures.ts); su id
lo da `catalog_measurements_select_activity_factor`), y el basal es el cociente. `useFetchBmrBreakdown` junta las dos
consultas: la de `get_bmr` (`useFetchBmr`, la única que la llama) y la de los registros del factor; se vuelven a pedir
al añadir o borrar una medición. Sin ningún registro del factor, la base usa 1,4 (no lo expone, está copiado en
`measures.ts`) y se avisa con «por defecto». Si cambia `get_bmr`, hay que cambiar ese archivo con ella.
