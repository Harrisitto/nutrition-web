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

`index.tsx` tiene tres secciones con pestañas arriba: Recetas, Tipos y Novedades. Cada una alterna su lista y su editor.

Datos de recetas en `services/tanstack/data/editorRecipes.ts`.

- `@components/list.tsx`: publicadas (`catalog_recipes`), borradores de los editores y peticiones de
  publicación de los nutricionistas (`catalog_recipe_drafts`, con autor). Buscador por nombre y filtros por
  estado y por tipo en que encaja (`user_recipe_type_ingredients`). Botón de receta nueva. Se vuelve a pedir
  al abrirla y al volver a la pestaña, para ver lo que han cambiado otros editores.
- `@components/editor/`: una receta.
  - `index.tsx`: formulario, guardar, publicar y despublicar. Arriba, un selector con una pestaña por idioma
    de `CONTENT_LANGUAGES` (empieza en español); nombre y preparación se editan en el idioma elegido y cambiar
    de pestaña no pierde lo escrito. Cada pestaña marca con un icono si le falta el nombre (o la preparación,
    si se ha empezado a escribir en otro idioma).
    Botón «Generar traducciones» (junto a Guardar/Publicar, solo si falta algún idioma en el nombre o en la
    preparación y comentarios de línea con texto): llama a `useTranslateText` una sola vez con todo lo que falta
    (ids `name`, `description`, `comment:<índice de línea>`; idioma de origen: el activo si tiene el texto, si
    no el primero de `CONTENT_LANGUAGES` que lo tenga; desactivado si no hay nombre en ningún idioma). Solo
    rellena los idiomas vacíos, nunca pisa un texto escrito. El resultado cuenta como cambio pendiente y no se
    guarda solo; un 502 se reintenta pulsando otra vez. Flujo: generar, revisar, guardar, publicar. No hay marca
    de traducción obsoleta: si se cambia el texto de origen después, las traducciones no se actualizan.
  - `lines.tsx`: alimentos con cantidad, unidad del alimento, cálculo (escala, fija o al gusto) y mínimo y
    máximo en gramos (solo en las que escalan), y buscador del catálogo. Un mínimo mayor que el máximo se
    avisa en la línea y no deja guardar.
    Al cambiar la unidad la cantidad se convierte, redondeada a la mínima de la nueva (`Food.convert`); los límites no cambian porque van en gramos.
    Cada línea tiene una fila plegable «Avanzado» con el método de cocinado (`catalog_cooking_methods`; las
    nuevas llevan 2, «Sin cocinar») y el comentario, que muestra un solo input: el del idioma activo (`lng`), como nombre y preparación; el resto
    de idiomas se rellenan con «Generar traducciones». Un punto verde marca las líneas con comentario; botón para quitarlo en todos los idiomas. Al guardar, `toSaveLines` envía `cooking_method_id` siempre y `comment` solo si se ha tocado
    (vaciado: `null`; escrito: los cinco idiomas; a medias: no se guarda y se dice qué idiomas faltan en qué
    línea). `weight_factor` no se edita ni se envía: la base lo conserva o lo recalcula al cambiar el método.
    Errores 22023 y 23503 del guardado salen con mensaje propio.
    El buscador solo ofrece alimentos publicados (`isSelectableIngredient`); una línea con un alimento retirado lo
    sigue mostrando.
  - `typesTable.tsx`: encaje por tipo con las líneas sin guardar (`scale_draft_recipe_by_type`): macros
    frente al objetivo y una columna por alimento, en el orden de las líneas, con sus gramos en cada tipo (en
    gris las fijas y «al gusto», que el cálculo no mueve).
  - `groupsTags.tsx`: grupos y etiquetas que ya existen. El botón «Sugerir grupos y etiquetas» llama a
    `useGuessRecipeProps` (edge function `guess_recipe_props`) con nombre y preparación del idioma activo, o
    del primero de `CONTENT_LANGUAGES` con nombre (desactivado si ninguno lo tiene). Envía además `ingredients`: los nombres de las líneas actuales del
    formulario (incluso sin guardar, máx. 50; los ingredientes son opcionales y no condicionan el botón),
    porque la función los usa como evidencia, sobre todo para las etiquetas de salud/intolerancias: un
    ingrediente que no esté en las líneas no cuenta como presente. Los nombres salen del catálogo de
    alimentos, que solo da el idioma de la interfaz. Un 400 de la función se muestra como «petición no
    válida» (solo se culpa al umbral si se envió `min_confidence` y el cuerpo del error lo menciona). No guarda nada: une lo
    sugerido con lo ya marcado (sin quitar nada, ignorando ids que no existen), cuenta como cambio pendiente,
    marca las nuevas con un anillo y dice cuántas se han añadido. El umbral de confianza lo aplica la
    función (solo ids con confianza estrictamente mayor): un deslizador de 50 a 95 % (paso 5) lo ajusta
    mediante `min_confidence`, que solo se envía si se ha tocado (si no, la función usa 0.9); un umbral
    menor da más sugerencias. Un 400 (umbral fuera de [0, 1)) se muestra como error del umbral; un 502 se reintenta pulsando otra vez.
  - `photo.tsx`: foto `recipe_images/receta_<id>.jpg`. Solo JPG y solo con la receta ya guardada. Después
    de subirla se anota con la RPC `save_catalog_recipe_image` en `all_recipe_images`, para que el generador
    de imágenes no la sobrescriba y `catalog_recipes.image_path` la muestre.

Reglas:

- Se guarda todo de una vez con la RPC `save_catalog_recipe`: nombre y preparación, líneas, grupos y etiquetas. Si algo falla no se guarda nada.
- Guardar exige el nombre en los cinco idiomas (`es`, `en`, `pt`, `fr`, `de`; la base da 23514 si falta alguno). La
  preparación es opcional: si está vacía en todos se guarda `null`, pero si tiene alguno tiene que tenerlos
  todos. Si falta alguno, no se llama a la RPC y se listan los idiomas que faltan por nombre. Los cambios
  pendientes cuentan también los de los demás idiomas.
- Publicar escribe `revised_at` en `catalog_recipe_drafts`. La base exige que encaje en algún tipo, tenga foto
  y algún grupo (23514 con lo que falta); la pantalla lo muestra antes y solo deja publicar sin cambios
  pendientes y con los cinco idiomas en nombre, preparación y comentarios (mientras falte alguno se muestra «Generar traducciones» en lugar de Publicar). Despublicar pone `revised_at` a null en `catalog_recipes`.
- Una publicada sigue publicada al editarla. Si con los cambios deja de encajar en algún tipo, se pide
  confirmación con los tipos que pierde. Si no encajaría en ninguno o se queda sin grupo, no se puede guardar
  hasta corregirlo (la RPC da 23514).
- Si el nombre en español ya existe en el catálogo se avisa, sin bloquear.
- El editor espera al catálogo de alimentos antes de mostrarse, para que las líneas y la tabla tengan los
  nombres.

Fuera por ahora: rechazar peticiones, borrar recetas, el peso de `scale_factor`, crear grupos y etiquetas,
alimentos y retraducir textos ya traducidos.

## Tipos de comida

Datos en `services/tanstack/data/editorRecipeTypes.ts` sobre la tabla `recipe_type`. Código en `@components/types/`.
«Receta propia» no sale.

- `list.tsx`: id, nombre y comentario (idioma de la interfaz, o español si falta), hidratos, proteína, grasa, kcal
  y estado. Buscador por nombre o comentario, filtro por estado y botón de tipo nuevo.
- `editor.tsx`: selector de idioma como el de las recetas, nombre, comentario y macros. «Usar el mismo nombre en
  todos los idiomas» rellena los vacíos con el del idioma activo; «Generar traducciones» traduce nombre y
  comentario, también solo los vacíos. Ninguno guarda.

Reglas:

- Guardar exige el nombre en los cinco idiomas. El comentario es opcional: en los cinco o en ninguno (`null`).
- Hidratos, proteína y grasa son enteros de 0 a 1000 con al menos uno mayor que 0 (un tipo sin macros no encaja
  con ninguna comida). Las kcal no se editan: 4·hc + 4·prot + 9·grasa.
- Si otro tipo publicado tiene los mismos macros se avisa, sin bloquear: las comidas muestran el más antiguo.
- Un tipo nuevo es un borrador. Se publica (desde borrador o retirado) y se retira con `recipe_type_transition`,
  sin cambios pendientes. No se vuelve a borrador ni se borra.
- Publicar pide confirmación: los nutricionistas podrán elegirlo y las comidas planificadas con macros parecidos
  pasarán a mostrar su nombre.
- Retirar pide confirmación y dice qué nombre pasarán a mostrar las comidas que coinciden
  (`closestPublishedType`, réplica de `public_planning.shared_closest_type`: cada macro a no más del 10 % o 2 g).
  Las comidas conservan sus macros y los días predefinidos siguen usando el tipo.
- Cambiar los macros de un tipo publicado pide confirmación al guardar: se recalculan las cantidades de todas
  las recetas para ese tipo y puede cambiar el nombre que muestran las comidas.
- En la sección de recetas, los tipos no publicados llevan «(borrador)» o «(retirado)» en el filtro y en la tabla
  de encaje.

## Novedades de la app

Datos en `services/tanstack/data/editorUpdates.ts` sobre las vistas `catalog_updates`, `catalog_update_changes`
y `catalog_update_feedback` (solo editores; un nutricionista no las ve y la pantalla de novedades del
nutricionista no las pide). Código en `@components/updates/`.

- `list.tsx`: novedades por fecha, con su primer cambio, número de cambios y valoración media (`media/100 (n)`).
- `editor.tsx`: fecha de publicación, selector de idioma como el de las recetas y los cambios de la novedad
  (título y texto), que se pueden añadir y quitar. Guardar exige título y texto en los cinco idiomas en todos
  los cambios y al menos un cambio; si falta algo se dice en qué idiomas y no se llama a la base. Borrar
  quita la novedad, sus cambios y el feedback (cascada).
  «Generar traducciones» (junto a guardar) traduce en una sola petición el título y el texto de cada cambio que
  tenga algo escrito y le falte algún idioma. Origen: el idioma activo si ese campo lo tiene, si no el primero
  que lo tenga. Solo rellena idiomas vacíos, sobre el estado actual del formulario, y no guarda (quedan como
  cambios pendientes); avisa con el número de traducciones rellenadas. Un 502 se reintenta pulsando otra vez.
- `feedback.tsx`: solo lectura. Valoración media, cuántos nutricionistas la han visto y sus comentarios (sin
  nombre: la vista no lo da).

Guardar no es transaccional (no hay RPC): escribe la novedad, luego cada cambio y al final borra los quitados.
Si falla a medias se avisa y se recarga la lista.
