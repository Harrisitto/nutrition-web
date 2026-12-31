# Dietas (dashboard)

Una dieta es una plantilla del nutricionista ("Alta en hidratos"...) con las recetas permitidas en cada comida
(`catalog_meals`). El recomendador solo usa las recetas **aprobadas** de la dieta del cliente para esa comida; si
la comida no tiene ninguna, recomienda como siempre.

## Páginas

- `index.tsx` (`APP_ROUTES.DIETS`, en la barra lateral): lista de dietas a la izquierda (`@components/dietList`:
  crear, renombrar, duplicar, borrar) y la rejilla comida × recetas de la plantilla a la derecha. Duplicar copia las
  recetas de la plantilla, no las de los clientes ni quién la tiene asignada; la copia y sus recetas se guardan juntas.
- `client/index.tsx` (`APP_ROUTES.FORM_CLIENT_DIET`, botón "Dieta" de la cabecera del planing, con el número de
  peticiones pendientes): selector de la dieta del cliente, sus peticiones pendientes (Aprobar / Rechazar) y su
  rejilla propia.
- El selector de dieta (`src/components/shared/diet/clientDietSelect.tsx`) también está en la cabecera del planing
  (`Diet` en `planing/@components/header/fields.tsx`), junto al objetivo: se cambia la dieta sin salir del planing.

## Rejilla (`@components/dietEditor`)

Con `@dnd-kit/core`. Se añade arrastrando una receta del buscador (columna derecha) a una comida; se mueve
arrastrándola a otra comida; se quita arrastrándola de vuelta al buscador o con su X. Las altas y bajas son
optimistas. Con cliente solo se pintan las aprobadas; las pendientes van en `@components/pendingRequests`.

El buscador es `scored_search_recipes_for_type` sin tipo. La RPC siempre necesita un cliente: en la plantilla se
usa el seleccionado (o el primero) con `p_show_own` false, para no ofrecer recetas propias de un cliente.

## Datos

- `services/tanstack/data/diets.ts`: `nutri_diets` y `nutri_diet_recipes` (`client_id` null = plantilla,
  `revised_at` null = petición del cliente). Duplicado = 23505 (mensaje propio). Rechazar = borrar.
- `services/tanstack/user/diet.ts`: asignar con `nutri_clients.diet_id` (null = quitar). Al asignar, la base de
  datos copia las filas de la plantilla al cliente si aún no tiene filas de esa dieta; cambiar la plantilla
  después no cambia al cliente. 23514 si la dieta no es del nutricionista.
- Borrar una dieta borra sus filas y deja sin dieta a sus clientes. Escribir exige suscripción activa (55000).
- Las vistas son de `nutrition-proton/supabase/migrations/20261203150000_client_diets.sql`; `20261203150100`
  (búsqueda sin tipo), `20261203150200` (`in_diet`) y `20261203150300` (`diet_fit`) cambian las búsquedas.
  Los tipos generados se corrigen en `database.ts`.

## La dieta en el planing

Las tres usan las mismas recetas (`public_planning.shared_diet_recipes`: aprobadas, de la copia del cliente, en
la dieta de su nutricionista actual y que puede planificar):

- **Recomendador automático** (`shared_pick_recipe`): si hay recetas de la dieta para esa comida que encajan en
  el tipo, elige solo entre ellas; si no, como sin dieta.
- **Lista de tipos** (`scored_search_recipe_types_for_client`, `diet_fit`): marca "Dieta" en los tipos a los que
  llega alguna receta de la dieta, y van primero; "Sin recetas de la dieta" en los demás. Sin recetas de la dieta
  en esa comida, no marca nada (`DietFitBadge`).
- **Lista de recetas** (`scored_search_recipes_for_type` con `p_meal_id`, `in_diet`): las de la dieta primero y
  marcadas (`InDietBadge`). En las recetas propias solo se marcan, a partir de las filas de la dieta.

Las dos listas se refrescan al cambiar la dieta o sus recetas, solo las de ese cliente
(`invalidateDietDependentSelectors(clientId)`). El contador de pendientes del botón «Dieta» y la marca de las
recetas propias usan `useFetchClientDietRows` (`user/diet.ts`): solo ids, sin nombres ni fotos. «Pendiente» es
`isPendingRequest` (`revised_at` null).

Desde una comida de la tabla, la tecla `addToDiet` ("d") añade su receta a la dieta del cliente o, si no tiene, crea una
([planing/table](../planing/@components/table/README.md)). La dieta sale siempre en la lista: «Todos los clientes» pone la
receta en la plantilla y «Solo este cliente», solo en su copia. Crear la dieta, asignarla y ponerle la receta es una
sola llamada (`useCreateClientDiet`, RPC `nutri_diets_create_for_client`): todo o nada.

Desde la botonera de la planificación, la ventana de la tecla 5 crea una con las recetas de la semana
(`useCreateDietFromRecipes`, ver [toolbar/README.md](../planing/@components/toolbar/README.md)).

Si el cliente seleccionado ha retirado su consentimiento de datos de salud (`is_health_data_hidden`), la lista de plantillas sigue disponible, pero la búsqueda de recetas no puntúa con él (la RPC fallaría con 42501) y se queda sin cliente de referencia.
