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

La cabecera de encima ([../header/collapsible.tsx](../header/collapsible.tsx)) sale plegada para que la tabla quede
cerca del calendario: los datos del cliente enseñan solo una línea con el peso, el basal, el factor de actividad, el objetivo y la dieta
asignada, y la
nota nueva es un botón. Los dos se abren y se pliegan con el mismo botón, que no se mueve. Si se abren, siguen abiertos aunque se cambie de cliente, hasta recargar
(`config.planingHeaderExpanded`, sin persistir). La nota se pliega al guardarla; plegada sigue montada, así que lo
escrito no se pierde.

El basal y el factor de actividad (también al desplegar los datos) son los de la semana actual, como el peso.
`get_bmr` solo devuelve su producto (Mifflin-St Jeor por el factor), así que el factor se resuelve en la web igual
que en la base, con los registros de la medición 5 ([src/helpers/measures.ts](../../../../../helpers/measures.ts)),
y el basal es el cociente; van en una sola consulta (`useFetchBmrBreakdown`). Sin ningún registro del factor, la base
usa 1,4 y se avisa con «por defecto». Si cambia `get_bmr`, hay que cambiar ese archivo con ella.
