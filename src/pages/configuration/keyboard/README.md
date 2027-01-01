Esta sección permite personalizar los atajos de teclado que se usan para navegar y editar las tablas de la aplicación (navegación entre celdas, opciones de búsqueda/selección y el editor de comentarios).

Cada atajo se puede reasignar pulsando una nueva tecla sobre el campo correspondiente; los cambios se guardan en el estado global de configuración de la aplicación. Las teclas modificadoras solas (Ctrl, Shift...) no se aceptan y la barra espaciadora se guarda como `Space`: para comparar con un `KeyboardEvent` usa `toCommandKey(e.key)` de `helpers/keyboard.ts`.

`markCell` (tabla, por defecto espacio): mientras se arrastra una celda de la planificación, marca la que está debajo para copiar también en ella al soltar; pulsarla otra vez la desmarca.

`openTypes`, `addRecipe`, `openAmounts`, `saveAsRecipe`, `addToDiet` y `createPreset` (tabla, por defecto t, r, e, g, d y p): cambiar el tipo de una comida, añadir una receta a un hueco vacío, editar sus cantidades, guardarla como receta si lleva alimentos añadidos, añadir su receta a la dieta y guardar un día como preajuste. Aguantando Mayús, la tabla enseña las que hacen algo en la celda.

`amountsCard` (ficha de cantidades, por defecto x, a, b y l): quitar o recuperar el alimento de la cantidad enfocada, añadir un alimento, abrir su código de barras y poner o quitar el candado. Es un grupo aparte: sus teclas pueden repetir las de la tabla. Las que escriben o editan una cantidad (números, coma, punto, borrar, flechas...) no hacen nada ahí: gana escribir.

`planingToolbar` (botonera de la planificación, por defecto del 1 al 9): totales del día, panel de filas visibles, notas del cliente, asignar una temática, asignar una dieta, comidas del cliente, la pauta y los dos ajustes automáticos.

Debajo de los atajos hay tres formularios para la tabla de planificación:

- **Comidas** (`displaymealsForm.tsx`): visibilidad y orden de cada tipo de comida (`showMealsInTable`).
- **Filas** (`displayRowsForm.tsx`): visibilidad de cada fila fija, agrupadas por sección (`showRowsInTable` / `TABLE_ROW_SECTIONS`). Si se ocultan todas las filas de una sección, la tabla oculta también su título. La sección "Barra fija" (`summaryBar`) no es de la tabla: oculta la barra de totales del día que va debajo de ella (es el mismo ajuste que el botón "Totales del día" de la botonera de la planificación). Esa botonera tiene también un desplegable "Filas visibles" con los mismos ajustes de comidas y filas, sin el orden.
- **Valores por defecto** (`defaultsForm.tsx`): con qué valor se abren los selectores de la tabla, si sale el aviso de Mayús y si se compara el peso (`config.defaults`). `displayDefaultNutritionistRecipes`: el selector de recetas se abre con las recetas propias del nutricionista y del cliente en vez de las de la base de datos. `showShiftHint` (activado): el aviso «⇧ Más info» que sigue a la celda y el de la ficha de cantidades; desactivado, la lista de teclas sale igual al aguantar Mayús. `compareWeight` (activado): en la pantalla «Deportista», el peso esperado, el aviso y «Comparar pesos» (`pages/dashboard/client/README.md`). No sale mientras ese seguimiento esté oculto.
