En esta pagina los nutricionistas pueden crear días de planificación estandard para ser guardados.
Luego los podrán cargar en la planificación.

Se guardan el tipo de cada comida (no la receta ni las cantidades), los hidratos por hora de entrenamiento y el comentario.

El formulario sirve para crear un preset, cambiarlo («Editar») o crear otro a partir de él («Duplicar»): los botones
de la lista lo abren con sus datos (`PresetDraft`, en `components/form/hook.ts`). Con un cliente, los globales solo
se pueden duplicar y la copia es de ese cliente: se cambian y se borran en configuración. Si hay cambios sin guardar, pregunta
antes de abrir otro. Al cambiar de cliente vuelve a «Nuevo preajuste».

También se crea con un día ya planificado: «Guardar como preajuste», en la ventana de la cabecera del día, trae aquí
ese día (`PlannedDay`, en el `state` de la navegación). El formulario avisa
([presetChanges.tsx](../planing/@components/shared/presetChanges.tsx)) de las comidas cuyas cantidades no son las de un
tipo: se pone el más parecido, el que da la base de datos en `meal_type`, o quedan vacías si no hay ninguno. Las recetas,
los gramos y los alimentos añadidos no se guardan.

Sin pasar por el formulario, la tecla `createPreset` ("p") sobre un día de la tabla guarda lo mismo en una ventana con el
nombre y para quién es. Da el mismo aviso, pero ahí no se puede elegir otro tipo: las comidas sin tipo se quedan fuera.

Al crear un preset desde un cliente se puede marcar «Para todos tus clientes»: entonces es global.

Cambiar o borrar un preset no toca los días en los que ya se puso.

El día y sus comidas se guardan en una sola escritura (`meal_types` de `nutri_predefined_days`): o entero o nada, y
si falla, el formulario sigue abierto. Ponerlo en un día también es una sola llamada (`useApplyPresetToDay`, RPC
`user_planning_days_apply_preset`).

El tipo de receta de cada comida se elige con un desplegable con búsqueda por nombre (`components/shared/recipeTypes`).
Cada desplegable lleva el `mealId` de su comida y, en los presets del cliente (no globales), `scoreByClient`: salen
primero los tipos más puestos a ese cliente en esa comida el último mes (RPC `scored_search_recipe_types_for_client`
con `p_meal_id`). En los globales no hay cliente y salen por nombre.
