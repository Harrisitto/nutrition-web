Puerta para las paginas del dashboard que trabajan sobre el cliente seleccionado (`HealthDataGate`).

Cuando un cliente retira su consentimiento de datos de salud, la vista `nutri_clients` devuelve `is_health_data_hidden = true`: el nutricionista solo conserva nombre, email, teléfono, idioma y fechas, y todo lo demás (planificación, medidas, citas, notas, carreras...) devuelve 0 filas o falla con 42501. En ese caso la puerta muestra un aviso con el nombre y los datos de contacto del cliente, y un botón a la configuración de invitaciones, donde se gestionan y eliminan los clientes, en lugar de la página.

- Lee la ficha con `useFetchSingleUser()`. La columna llega por el `*` del select: **no** se nombra en ningún select ni filtro porque hasta aplicar la migración (../supabase) no existe. Mientras tanto vale `undefined` y se muestran los hijos.
- Mientras la ficha está pendiente se muestra `AnimationLoading` y los hijos no se montan, para que no lancen RPCs del cliente antes de saberlo.
- Sin cliente seleccionado, error de la query o `false`/`undefined`: se renderizan los hijos.
- Al montar refresca la ficha si está obsoleta (`staleTime` de 5 min en `queryClient`), sin polling. En `dashboard/index.tsx` se monta con `key` = cliente seleccionado, así que al cambiar de cliente en la barra lateral se vuelve a evaluar.
- Textos en `data:healthDataGate.*`.
