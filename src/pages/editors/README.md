# Editores de la base de datos

Página para los editores de la base de datos (`public_users.database_editors`), en
`APP_ROUTES.DATABASE_EDITORS` (`/database-editors`, fuera del dashboard).

Acceso:

- `useIsDatabaseEditor()` (`services/tanstack/auth/databaseEditor.ts`) dice si el usuario de la sesión es
  editor. Lee la vista de compatibilidad `public.recipe_editors`, que solo devuelve la fila propia. Cuando
  se borre esa vista habrá que pasar a una RPC.
- La ruta va con `<ProtectedRoute databaseEditorRequired>`: quien no es editor vuelve al dashboard.
- En Configuración, la sección "Editores" solo aparece a los editores.

El hook solo sirve para la UI: los permisos de escritura los comprueba la base de datos.

## Recetas del catálogo

Datos en `services/tanstack/data/editorRecipes.ts`. `index.tsx` alterna la lista y el editor.

- `@components/list.tsx`: publicadas (`catalog_recipes`), borradores de los editores y peticiones de
  publicación de los nutricionistas (`catalog_recipe_drafts`, con autor). Buscador por nombre y filtros por
  estado y por tipo en que encaja (`user_recipe_type_ingredients`). Botón de receta nueva. Se vuelve a pedir
  al abrirla y al volver a la pestaña, para ver lo que han cambiado otros editores.
- `@components/editor/`: una receta.
  - `index.tsx`: formulario, guardar, publicar y despublicar.
  - `lines.tsx`: alimentos con cantidad, unidad del alimento, cálculo (escala, fija o al gusto) y mínimo y
    máximo en gramos (solo en las que escalan), y buscador del catálogo. Un mínimo mayor que el máximo se
    avisa en la línea y no deja guardar.
  - `typesTable.tsx`: encaje por tipo con las líneas sin guardar (`scale_draft_recipe_by_type`): macros
    frente al objetivo y una columna por alimento, en el orden de las líneas, con sus gramos en cada tipo (en
    gris las fijas y «al gusto», que el cálculo no mueve).
  - `groupsTags.tsx`: grupos y etiquetas que ya existen.
  - `photo.tsx`: foto `recipe_images/receta_<id>.jpg`. Solo JPG y solo con la receta ya guardada. Después
    de subirla se anota con la RPC `save_catalog_recipe_image` en `all_recipe_images`, para que el generador
    de imágenes no la sobrescriba y `catalog_recipes.image_path` la muestre.

Reglas:

- Se guarda todo de una vez con la RPC `save_catalog_recipe`: nombre y preparación en español (los demás
  idiomas se conservan), líneas, grupos y etiquetas. Si algo falla no se guarda nada.
- Publicar escribe `revised_at` en `catalog_recipe_drafts`. La base exige que encaje en algún tipo, tenga foto
  y algún grupo (23514 con lo que falta); la pantalla lo muestra antes y solo deja publicar sin cambios
  pendientes. Despublicar pone `revised_at` a null en `catalog_recipes`.
- Una publicada sigue publicada al editarla. Si con los cambios deja de encajar en algún tipo, se pide
  confirmación con los tipos que pierde. Si no encajaría en ninguno o se queda sin grupo, no se puede guardar
  hasta corregirlo (la RPC da 23514).
- Si el nombre ya existe en el catálogo se avisa, sin bloquear.
- El editor espera al catálogo de alimentos antes de mostrarse, para que las líneas y la tabla tengan los
  nombres.

Fuera por ahora: rechazar peticiones, borrar recetas, el peso de `scale_factor`, crear grupos y etiquetas,
tipos, alimentos y traducciones.
