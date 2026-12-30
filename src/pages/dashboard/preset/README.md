En esta pagina los nutricionistas pueden crear días de planificación estandard para ser guardados.
Luego los podrán cargar en la planificación.

Se guardan el tipo de cada comida (no la receta ni las cantidades), los hidratos por hora de entrenamiento y el comentario.

También se crean desde la tabla de la planificación, con la tecla `createPreset` ("p") sobre un día: guarda los tipos, el
comentario y los hidratos de ese día. Las comidas sin tipo se quedan fuera. El nombre no se puede repetir en un cliente.

También se pueden eliminar los preset viejos que ya no se vayan a usar.
El tipo de receta de cada comida se elige con un desplegable con búsqueda por nombre (`components/shared/recipeTypes`).
Cada desplegable lleva el `mealId` de su comida y, en los presets del cliente (no globales), `scoreByClient`: salen
primero los tipos más puestos a ese cliente en esa comida el último mes (RPC `scored_search_recipe_types_for_client`
con `p_meal_id`). En los globales no hay cliente y salen por nombre.
