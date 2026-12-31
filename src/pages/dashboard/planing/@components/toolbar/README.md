# Botonera de la planificación

[index.tsx](index.tsx) (`PlaningToolbar`) va entre la cabecera del cliente y la tabla semanal. Junta en un sitio fijo
los controles de la tabla, que antes estaban repartidos (la tarjeta de ajuste automático bajo el calendario, el botón de
la barra en la fila "Generar"). Salvo la semana, las notas, la temática y la dieta, todo son preferencias del nutricionista del slice `config`, no datos del cliente.

| Grupo | Botones | Tecla | Estado |
|---|---|---|---|
| Semana (izquierda) | Semana anterior y siguiente ([@components/weekButtons.tsx](@components/weekButtons.tsx)) | Ctrl + ← y Ctrl + → (fijas) | `selectedDay` |
| Totales del día (izquierda) | Muestra u oculta la barra fija. Su detalle se abre solo desde la propia barra (⇕) | 1 | `showRowsInTable.dayTotals` (se guarda) |
| Filas visibles (izquierda, junto al anterior) | Panel ([@components/rowsMenu.tsx](@components/rowsMenu.tsx)) con un botón por cada comida (verde oscuro) y cada fila fija de la tabla (verde claro), tachado si está oculta, en zonas separadas por una línea, «Mostrar todas» y un enlace a Configuración → Teclado, donde además se ordenan las comidas | 2 | `showMealsInTable`, `showRowsInTable` (se guardan) |
| Notas (izquierda) | Ventana ([@components/notesButton.tsx](@components/notesButton.tsx)) con el formulario de nota nueva y, debajo, las 3 últimas del cliente, con o sin consulta, y un botón para verlas todas. El botón dice cuántas hay y cuántas tareas quedan pendientes | 3 | `useFetchClientNotes` (datos del cliente) |
| Temática (izquierda) | Ventana ([@components/assignThemeDialog.tsx](@components/assignThemeDialog.tsx)) para asignar una temática al cliente desde una fecha | 4 | `useAssignAppointmentTheme` (datos del cliente) |
| Dieta (izquierda) | Ventana ([@components/assignDietDialog.tsx](@components/assignDietDialog.tsx)) para asignar una de las dietas al cliente o quitársela, y un botón para crear una con las recetas de la semana ([@components/weekDietDialog.tsx](@components/weekDietDialog.tsx)) | 5 | `useAssignClientDiet`, `useCreateDietFromRecipes` (datos del cliente) |
| Ajuste automático (derecha) | "Kcal de entreno" y "HC de entreno": recalcular las comidas del día al cambiar el entrenamiento | 8 y 9 | `autoAdjustMeals` (se guarda) |

- Las teclas de la columna «Tecla» son las de por defecto: cada una pulsa su botón (la de filas abre y cierra el panel),
  se cambian en Configuración → Teclado y no actúan mientras se escribe en un campo ni con un modal abierto.
- Ctrl + flecha tampoco actúa con la ficha de cantidades o el panel de filas abiertos. Se escucha en captura y con
  `preventDefault`, para que la tabla no mueva además la selección.
- Las notas se editan, se completan y se eliminan en su ventana, que no se cierra al guardar una. Solo las ve el
  nutricionista. El clic fuera no la cierra.
- Temática y dieta se eligen en la misma lista que el tipo de una comida (`SelectEditor`), con buscador, flechas y Enter,
  y la elegida lleva una marca. Elegir una dieta la asigna; elegir una temática pasa a la fecha, donde se lee cuál es, y ahí Enter
  o el botón la asignan. Las dos ventanas se cierran al asignar.
- La dieta de la semana guarda las recetas de cada comida, sin días ni cantidades: la que se repite en la misma comida entra
  una vez. La ventana dice, con su día, qué comidas pierden sus alimentos añadidos y cuáles no entran (sin receta, o con una
  que el nutricionista no puede ver). Cuentan también las comidas ocultas en la tabla.
  - «Todos los clientes»: las recetas van en la plantilla y una casilla, marcada de inicio, decide si se le asigna al
    cliente. No se puede elegir si alguna receta es del cliente, porque los demás no la ven.
  - «Solo este cliente»: se le asigna siempre, porque sin plantilla la dieta no serviría para nadie más.
  - Se guarda en varias peticiones. Si falla una, se borra la dieta y el cliente se queda con la que tenía.
- Lo que se teclea en las tres no llega a la tabla ([@components/dialogButton.tsx](@components/dialogButton.tsx)).
  Tampoco se cierran mientras guardan, salvo sin conexión. Al cerrarlas se pierde lo que no se haya guardado.
- Cada botón enseña su tecla ([shared/shortcutKey.tsx](../shared/shortcutKey.tsx)).
- Se queda fija arriba mientras se baja por la tabla.
- Los botones activos van en verde oscuro y los inactivos con contorno ([styles.ts](styles.ts)).
- La navegación de la tabla escucha el teclado en `window`: la botonera corta Enter, espacio y Escape para que no abran
  ni cierren además la celda seleccionada.
- El panel de filas se maneja también sin ratón: al abrirse, el foco pasa a su primer botón, las teclas de mover de la tabla
  (por defecto, las flechas) saltan de uno a otro y espacio o Enter muestra u oculta la fila. Mientras está abierto, ninguna
  otra tecla llega a la tabla. No lleva buscador: caben todas las filas a la vista y, con el foco en un campo de texto, la
  tecla que lo cierra se escribiría.
- El panel se cierra con su tecla, con Escape, al pulsar fuera o al salir con el tabulador. Se abre hacia abajo con el alto
  que quede hasta el borde de la pantalla, o hacia arriba si abajo no hay sitio.

La cabecera de encima sale plegada para que la tabla quede cerca del calendario. Tiene dos apartados, que se abren y se
pliegan con el mismo botón, sin que se mueva. Si se abren, siguen abiertos aunque se cambie de cliente, hasta recargar
(`config.planingHeaderExpanded`, sin persistir):

- **Datos del cliente** ([../header/collapsible.tsx](../header/collapsible.tsx)): plegados enseñan solo una línea con el
  peso, el basal, el factor de actividad, el objetivo y la dieta asignada.
- **Preferencias alimenticias** ([../header/foodPreferences.tsx](../header/foodPreferences.tsx)): solo para verlas.
  Plegadas enseñan todas en una línea; abiertas, separadas en alimentos y recetas.

Lo que se teclea en los campos de la cabecera no llega a la navegación de la tabla, que escucha en `window`
([../header/keyboard.ts](../header/keyboard.ts)): si no, en el objetivo las flechas no moverían el cursor y Enter no
saltaría de línea.

Un botón de la página pulsado con el ratón no se queda con el foco ([../shared/mouseFocus.ts](../shared/mouseFocus.ts)): si
no, Enter y espacio volverían a pulsarlo (plegar un apartado, por ejemplo) en vez de llegar a la tabla. Con Tab y Enter sí
lo conserva.

El basal y el factor de actividad (también al desplegar los datos) son los de la semana actual, como el peso.
Los dos salen de la RPC `user_measurements_bmr` (basal sin el factor, factor y si es el de por defecto), que
resuelve el factor en la base; `get_bmr` es su producto. Una sola consulta: `useFetchBmr` (el producto, para los
balances) y `useFetchBmrBreakdown` (por separado) la comparten, y se vuelve a pedir al añadir o borrar una medición.
Sin ningún registro del factor se avisa con «por defecto».
