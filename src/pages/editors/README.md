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

## Pruebas

`tests/`, en `APP_ROUTES.DATABASE_EDITORS_TESTS` (`/database-editors/tests`): banco de pruebas de implementaciones
nuevas. Se entra por la URL (no hay enlace) y solo pueden los editores. Su contenido se borra y se reescribe, y sus
textos no se traducen. Ahora prueba `useForm`: los campos dinámicos y una copia del formulario de recetas propias con
grupos, `useField` y `customValidation` (no guarda, enseña lo que enviaría).

## Recetas del catálogo

`index.tsx` tiene cuatro secciones con pestañas arriba: Recetas, Ingredientes, Tipos y Novedades. Cada una alterna su lista y su editor.

Datos de recetas en `services/tanstack/data/editorRecipes.ts`.

- `@components/list.tsx`: publicadas (`catalog_recipes`) y borradores de los editores
  (`catalog_recipe_drafts`). Buscador por nombre y filtros por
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
    guarda solo; un 502 se reintenta pulsando otra vez. Flujo: generar, revisar, guardar, publicar.
    Si se cambia el español del nombre, la preparación o un comentario y sus traducciones siguen como estaban, se
    avisa sin bloquear, con un botón que vacía solo esas (`dropOutdatedLanguages`) para generarlas otra vez. Se
    compara con lo cargado: al guardar, el aviso desaparece. Corregir una traducción no avisa.
    Botón «Duplicar» (en una receta guardada y sin cambios pendientes): abre una receta nueva con la preparación,
    las líneas con sus comentarios, los grupos y las etiquetas de esa. El nombre va solo en español, para cambiarlo y
    generar los demás idiomas, y la foto no se copia. No se crea nada hasta guardar, y queda en borrador.
  - `lines.tsx`: alimentos con cantidad, unidad del alimento, cálculo (escala, fija o al gusto) y mínimo y
    máximo en gramos (solo en las que escalan), y buscador del catálogo. Un mínimo mayor que el máximo se
    avisa en la línea y no deja guardar.
    Al cambiar la unidad la cantidad se convierte, redondeada a la mínima de la nueva (`Food.convert`); los límites no cambian porque van en gramos.
    Cada línea tiene una fila plegable «Avanzado» con el método de cocinado (`catalog_cooking_methods`; las
    nuevas llevan 2, «Sin cocinar»; el desplegable ofrece los publicados y el que ya tenga la línea, y «Buscar y
    gestionar métodos» abre la ventana de catálogos, ver abajo) y el comentario, que muestra un solo input: el del idioma activo (`lng`), como nombre y preparación; el resto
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
  pendientes y con los cinco idiomas en nombre, preparación y comentarios (mientras falte alguno se muestra «Generar traducciones» en lugar de Publicar). Despublicar la pasa a `in_review` con
  `recipe_transition`: queda en borrador, se corrige y se vuelve a publicar. Donde ya está planificada se conservan
  los alimentos, pero su nombre y su preparación no se pueden leer hasta que se publique otra vez (la ventana avisa).
- Una publicada sigue publicada al editarla. Si con los cambios deja de encajar en algún tipo, se pide
  confirmación con los tipos que pierde. Si no encajaría en ninguno o se queda sin grupo, no se puede guardar
  hasta corregirlo (la RPC da 23514).
- Si el nombre en español ya existe en el catálogo se avisa, sin bloquear.
- El editor espera al catálogo de alimentos antes de mostrarse, para que las líneas y la tabla tengan los
  nombres.

Todo lo no publicado sale como «Borrador», porque solo los editores crean recetas del catálogo. Antes de que un
nutricionista pueda pedir que se publique la suya hay que distinguir su petición: el autor no basta, porque los
borradores de los editores también lo llevan.

Fuera por ahora: peticiones de publicación, borrar recetas, el peso de `scale_factor` y crear grupos y etiquetas.

## Común a los formularios

En `@components/`: `languageTabs.tsx` (pestañas de idioma) y `errorMessage.ts` (texto de un error). En
`components/shared/`, con su tipo de campo de `useForm`: `translatedText/` (texto en los cinco idiomas, `translatedText`) y
`chips/` (etiquetas y grupos que se marcan, `chips`). Las novedades, los tipos de comida y los ingredientes usan `useForm`;
las recetas, aún no.

## Ingredientes

Datos en `services/tanstack/data/editorIngredients.ts` sobre las vistas `catalog_ingredients`,
`catalog_ingredient_units` y `catalog_ingredient_tag_assignments`. Código en `@components/ingredients/`.

- `list.tsx`: id, nombre (idioma de la interfaz, o español si falta), estado de pesaje, hidratos, proteína, grasa,
  kcal, fuente y estado, por nombre. Buscador por nombre, filtro por estado y botón de ingrediente nuevo. La lista se pide por páginas de 1000.
- `editor.tsx` (con `form.ts`, `nutritionLabel.tsx`, `similar.tsx`, `nameChecks.ts` y `units.tsx`): selector de idioma
  como el de las recetas y nombre; «Generar traducciones» rellena solo los idiomas vacíos y no guarda. Debajo, la
  nutrición por 100 g con el aspecto y el orden de la tabla de un envase, estado de pesaje, fuente (las publicadas y la
  que ya tenga, con «(retirada)» si lo está), unidades y etiquetas. Las unidades y etiquetas se piden del ingrediente
  que se abre.
- `catalogDialog.tsx`: la ventana de unidades, de estados de pesaje o de fuentes (ver «Ventana de catálogos»), que se
  abre desde la línea del final del formulario, para crear o cambiar lo que falte en las listas.

Reglas:

- Se guarda todo de una vez con la RPC `catalog_ingredients_upsert`: las unidades y las etiquetas van enteras.
- Guardar exige el nombre en los cinco idiomas, kcal, proteína, hidratos y grasa. Azúcares, saturadas, fibra y sal
  son opcionales (vacío: `null`). Se admite coma o punto y 2 decimales; kcal hasta 900, cada valor en gramos hasta
  100, proteína + hidratos + grasa + fibra hasta 105 (margen de redondeo), azúcares no más que hidratos y saturadas no
  más que grasa.
- Debajo de las kcal salen las calculadas con las macros y la fibra (4/4/9 y 2; sin dato de fibra, 0). Si difieren más
  del 10 % y más de 15 kcal se avisa, sin bloquear (alcohol, polialcoholes y ácidos orgánicos pueden explicarlo).
- El estado de pesaje y la fuente son obligatorios en un ingrediente nuevo (sin una fuente concreta, «Estimación»); uno
  antiguo que no los tenga se puede guardar así.
- De 1 a 20 unidades, sin repetir, con los gramos de 1 unidad y su `min_scale`: la cantidad mínima que se puede
  planificar y también el salto con el que se ajusta («Se ajusta de 0,25 en 0,25»). Va plegado y sale con el más usado
  en el catálogo para esa unidad (1 si no la usa nadie). Si ese valor lo lleva menos del 60 % de los que tienen la
  unidad («Unidad», «Cucharada»), depende del alimento y al añadirla sale desplegado para revisarlo. Los ml salen con
  un peso de 1 g, que se corrige en aceites o salsas. Al cambiar la unidad de una fila se ponen el peso y el ajuste de
  la nueva. Un ingrediente nuevo empieza con gramos, que siempre pesan 1 y se ajustan de 1 en 1: su fila no enseña
  ninguna de las dos cosas.
- Las dietas e intolerancias de los clientes filtran por las etiquetas: solo las que el ingrediente cumple.
- Si otro ingrediente no retirado tiene el mismo nombre en español se avisa, sin bloquear. Al escribir un nombre nuevo
  salen además hasta 5 parecidos, con su estado de pesaje, kcal y macros: los que comparten dos palabras o tienen todas
  las del otro («Tomate frito Orlando» encuentra «Tomate frito» y «Tomate»).
- Los productos de marca, solo si el genérico no sirve, llevan la marca al final del nombre y sin traducir: no hay campo
  de marca. No tienen relación con los productos de Open Food Facts, que se eligen en cada comida planificada.
- Se avisa, sin bloquear, si el nombre en español no cuadra con el estado de pesaje («Arroz cocido» en Crudo).
- Los hidratos van sin la fibra, como en las etiquetas europeas. USDA los da con ella: al elegir esa fuente se recuerda
  junto a los hidratos.
- Un ingrediente nuevo es un borrador. Se publica (desde borrador o retirado) y se retira con
  `ingredient_transition`, con confirmación. Retirar, sin cambios pendientes. No se borra.
- Con cambios pendientes, «Publicar» pasa a «Guardar y publicar»: son dos llamadas, así que si falla la segunda queda
  guardado con el estado que tenía y se avisa.
- Retirar lo quita de las búsquedas y de los cambios; las recetas publicadas (se dice cuántas) y las comidas que ya
  lo usan lo conservan.
- Cambiar nutrientes o unidades de uno publicado o retirado pide confirmación al guardar y dice en cuántas recetas
  publicadas está: se recalculan sus cantidades, pueden cambiar los tipos en los que encajan y cambian los macros de las
  comidas planificadas que lo tienen.
- La base da 23514 (valor no válido o una receta publicada dejaría de encajar en sus tipos), 23503 (se quita una
  unidad en uso) y 22023; cada uno con su mensaje.

## Ventana de catálogos

Unidades, estados de pesaje y fuentes de los datos nutricionales (desde el ingrediente) y métodos de cocinado (desde «Avanzado» de cada línea de la
receta). Código en `@components/catalog/`; datos en `services/tanstack/data/editorCatalogs.ts` (vistas
`catalog_units`, `catalog_weighing_states`, `catalog_cooking_methods` y `catalog_sources` y sus RPC `*_transition`).

- `catalogDialog.tsx` y `catalogEditor.tsx`: la ventana (`components/global/ModalShell.tsx`), común a los cuatro. La
  lista, el error de carga y, si el formulario no admite más, el aviso se los pasa quien la abre
  (`ingredients/catalogDialog.tsx`, `editor/cookingMethods.tsx`).
  `name.tsx` (con `useName.ts`): nombre con pestañas por idioma y traducciones, compartido con el editor de
  ingredientes. `options.tsx`: opciones de un desplegable del formulario (los publicados y el ya puesto). `sameName.ts`: aviso de nombre repetido. `source.tsx`: nombre y enlace de las fuentes. `draft.ts`: lo que se edita. `status.ts`: color del estado.
- Buscador por nombre (idioma de la interfaz o español), símbolo y, en las fuentes, enlace; salen todos, los publicados primero. Intro
  asigna el primer resultado asignable.
- Solo se asignan los publicados. Asignar solo cambia el formulario, que se guarda con su botón: una unidad añade una
  fila, un estado o una fuente quedan elegidos y un método queda en esa línea de la receta.
- Crear, editar, publicar y retirar se guardan al momento y afectan a todo el catálogo. Nombre en los cinco
  idiomas, salvo en las fuentes: un solo nombre (obligatorio) y un enlace opcional, que tiene que empezar por
  `http://` o `https://` y se abre en otra pestaña; los nuevos son borradores; no se borran. Publicar y retirar, sin cambios pendientes y con confirmación,
  que al retirar dice cuántos lo usan (en los métodos, ingredientes de recetas publicadas y de borradores).
- Retirar deja de ofrecerlo (quien ya lo usa lo conserva y el desplegable lo marca como retirado). Se puede
  retirar cualquiera, también los gramos y «Sin cocinar» (método 2): los ingredientes nuevos siguen empezando con
  gramos y las líneas nuevas con el método 2.
- Los métodos solo refrescan su lista: la receta abierta conserva los cambios sin guardar.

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

Guardar es una sola escritura en `catalog_updates`, con los cambios en `changes`: o entero o nada. Los cambios añadidos
en el formulario van sin id, así que volver a guardar sin salir los sustituye y no los duplica.
