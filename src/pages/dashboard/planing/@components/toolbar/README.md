# Botonera de la planificación

[index.tsx](index.tsx) (`PlaningToolbar`) va entre la cabecera del cliente y la tabla semanal. Junta en un sitio fijo
los controles de la tabla, que antes estaban repartidos (la tarjeta de ajuste automático bajo el calendario, el botón de
la barra en la fila "Generar"). Todo son preferencias del nutricionista del slice `config`, no datos del cliente.

| Grupo | Botones | Estado |
|---|---|---|
| Totales del día | "Totales del día" muestra u oculta la barra fija; "Detalle" la despliega (se desactiva con la barra oculta) | `showRowsInTable.dayTotals` (se guarda); `dayTotalsExpanded` (sesión) |
| Ajuste automático | "Kcal de entreno" y "HC de entreno": recalcular las comidas del día al cambiar el entrenamiento | `autoAdjustMeals` (se guarda) |
| Filas visibles | Desplegable ([@components/rowsMenu.tsx](@components/rowsMenu.tsx)) con las comidas y las filas fijas de la tabla, y un enlace a Configuración → Teclado, donde además se ordenan las comidas | `showMealsInTable`, `showRowsInTable` (se guardan) |

- Los botones activos van en verde oscuro y los inactivos con contorno ([styles.ts](styles.ts)).
- La navegación de la tabla escucha el teclado en `window`: la botonera corta Enter, espacio y Escape para que no abran
  ni cierren además la celda seleccionada.
- El desplegable de filas se cierra al pulsar fuera o con Escape. Se abre hacia abajo con el alto que quede hasta el
  borde de la pantalla, o hacia arriba si abajo no hay sitio.

La cabecera de encima ([../header/collapsible.tsx](../header/collapsible.tsx)) sale plegada para que la tabla quede
cerca del calendario: los datos del cliente enseñan solo una línea con el peso, el objetivo y la dieta asignada, y la
nota nueva es un botón. Si se abren, siguen abiertos aunque se cambie de cliente, hasta recargar
(`config.planingHeaderExpanded`, sin persistir). La nota se pliega al guardarla; plegada sigue montada, así que lo
escrito no se pierde.
