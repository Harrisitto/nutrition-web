import type FromDate from "@src/helpers/dates";
import type { TargetMacros } from "@src/services/supabase/database";

export const queryKeys = ({
  userId = "",
  language = "",
  searchStr = "",
}: {
  userId?: string | null;
  language?: string;
  searchStr?: string;
} = {}) => ({
  user: {
    invitationsBase: ["user", "invitations", userId],
    invitations: (code: string) => ["user", "invitations", userId, code],
    // Prefijo de la ficha de todos los clientes (p.ej. al borrar una dieta que tenian asignada)
    singleBase: ["user", "single"],
    single: ["user", "single", userId],
    foodPreferences: ["user", "foodPreferences", userId, language],
    fromNutritionist: ["user", "myUsers", userId],
    formBrand: ["user", "brandUsers"],
    // Planificación de todos los clientes (p.ej. al borrar un documento adjunto a varios)
    planingAllUsers: ["user", "planing"],
    planingBase: ["user", "planing", userId],
    planing: (start: string, end: string) => [
      "user",
      "planing",
      userId,
      start,
      end,
    ],
    // Mismo prefijo que la semana: invalidar planingBase refresca tambien las busquedas
    planingSearch: (search: string) => ["user", "planing", userId, "search", search],
    // Comidas planificadas de todos los clientes (p.ej. al cambiar un tipo de comida)
    mealsAllUsers: ["user", "meals"],
    mealsBase: ["user", "meals", userId],
    meals: (start: string, end: string) => [
      "user",
      "meals",
      userId,
      language,
      start,
      end,
    ],
    // Comidas que el cliente ha hecho antes de `date` (RPC user_planning_meals_usual), todas o solo las habituales, bajo mealsBase
    usualMealsBase: ["user", "meals", userId, "usual"],
    usualMeals: (date: string, onlyHabitual: boolean) => ["user", "meals", userId, "usual", date, onlyHabitual],
    // Ingredientes añadidos a las comidas planificadas (user_planning_meal_ingredients)
    mealIngredientsAllUsers: ["user", "mealIngredients"],
    mealIngredientsBase: ["user", "mealIngredients", userId],
    // Líneas que guardaría la base al poner una receta en una comida (ficha de la receta). Bajo mealIngredientsBase:
    // la unidad de cada alimento sale de las otras comidas del cliente, así que se refrescan al guardar cualquiera
    // macros "base": cantidades de partida; undefined: aún no se sabe el objetivo (consulta desactivada)
    mealRecipeLines: (date: string, mealId: number, macros: TargetMacros | "base" | undefined, recipeId: number) => [
      "user",
      "mealIngredients",
      userId,
      "recipeLines",
      date,
      mealId,
      macros,
      recipeId,
    ],
    mealIngredients: (start: string, end: string) => [
      "user",
      "mealIngredients",
      userId,
      language,
      start,
      end,
    ],
    // Kcal y macros diarios calculados por la RPC user_planning_days_macros
    macrosAllUsers: ["user", "macros"],
    macrosBase: ["user", "macros", userId],
    macros: (start: string, end: string) => [
      "user",
      "macros",
      userId,
      start,
      end,
    ],
    // Macros de cada comida (RPC user_planning_meals_macros), bajo macrosBase para invalidarse con ellos
    mealMacros: (start: string, end: string) => [
      "user",
      "macros",
      userId,
      "meals",
      start,
      end,
    ],
    // Media de lo planificado cada semana (Historial del deportista), bajo macrosBase por lo mismo
    plannedWeeks: (start: string, end: string) => [
      "user",
      "macros",
      userId,
      "weeks",
      start,
      end,
    ],
    // Días planificados de un tramo (RPC user_planning_days_planned), bajo macrosBase por lo mismo
    plannedDates: (start: string, end: string) => ["user", "macros", userId, "planned", start, end],
    // Receta que saldría en una comida sin elegir ninguna (selector de recetas de la tabla)
    mealRecipePreviewAllUsers: ["user", "mealRecipePreview"],
    mealRecipePreview: (date: string, mealId: number, macros: TargetMacros | null) => [
      "user",
      "mealRecipePreview",
      userId,
      date,
      mealId,
      macros,
    ],
    racesBase: ["user", "races", userId],
    racePlan: (raceId: number) => ["user", "races", userId, "plan", raceId],
    races: (start: string, end: string) => [
      "user",
      "races",
      userId,
      start,
      end,
    ],
    presets: ["user", "presets", userId],
    // Presets con user_id null del nutricionista `userId`, compartidos por todos sus clientes
    globalPresets: ["user", "presets", "global", userId],
    presetsBase: ["user", "presets"],
    measuresBase: ["user", "measuresBase", userId],
    // Datos del cliente con los que la base calcula su gasto
    bodyData: (start: string, end: string) => ["user", "measuresBase", userId, "bodyData", start, end],
    weightForDateRange: (startDate: FromDate, endDate: FromDate) => [
      "user",
      "measuresBase",
      userId,
      "weight",
      startDate.save(),
      endDate.save(),
    ],
    measuresForDateRange: (startDate: FromDate, endDate: FromDate) => [
      "user",
      "measuresBase",
      userId,
      startDate.save(),
      endDate.save(),
    ],
    // Ultima medicion de cada medida que usa el calculo. Bajo measuresBase: al añadir una entra tambien aqui
    measuresLatest: ["user", "measuresBase", userId, "latest"],
    // Pautas de energia del cliente (user_energy_plans)
    energyPlans: ["user", "energyPlans", userId],
    // Peso medio y esperado de cada semana
    weightWeeks: ["user", "weightWeeks", userId],
    // Fuera de measuresBase: las mutaciones de mediciones insertan en todas sus listas
    measuresSearch: (search: string) => ["user", "measuresSearch", userId, language, search],
    appointments: {
      pendingClientPoints: ["user", "appointments", userId, "pendingClientPoints"],
      treatedClientPoints: ["user", "appointments", userId, "treatedClientPoints"],
      pending: ["user", "appointments", userId, "pending"],
      treated: ["user", "appointments", userId, "treated"],
      single: (appointmentId: number | null) => ["user", "appointments", userId, "single", appointmentId],
      themesWithPoints: ["user", "appointments", userId, "themesWithPoints"],
      undated: ["user", "appointments", userId, "undated"],
      pendingPoints: ["user", "appointments", userId, "pendingPoints"],
      // Prefijo de todas las anteriores: invalidarlo refresca todo lo de las consultas del cliente
      all: ["user", "appointments", userId],

    },
    // Recetas propias cuyo dueño (owner_id) es `userId`: un cliente o el propio nutricionista
    // Prefijo de las recetas propias de todos los dueños (cliente y nutricionista)
    customRecipesAll: ["user", "customRecipes"],
    customRecipesBase: ["user", "customRecipes", userId],
    customRecipes: ["user", "customRecipes", userId, language],
    // Bajo customRecipesAll (se invalida al guardar), pero fuera de customRecipesBase: su cache es InfiniteData
    customRecipesForTypeBase: ["user", "customRecipes", "forType"],
    customRecipesForType: (typeId?: number | null) => ["user", "customRecipes", "forType", userId, typeId ?? null, searchStr],
    // Alimentos de recetas propias en un tipo (selector de recetas). Bajo customRecipesAll: se refresca al guardar
    // Con `macros` (objetivo de la comida) las cantidades dependen además del cliente
    customRecipeIngredientsForType: (typeId: number | null, recipeIds: number[], macros: TargetMacros | null) => ["user", "customRecipes", "ingredientsForType", language, typeId, macros ? [userId, macros] : null, recipeIds],
    notes: {
      // Fechas "YYYY-MM-DD", ambas incluidas
      range: (start: string, end: string) => ["user", "notes", userId, "range", start, end],
      search: (search: string) => ["user", "notes", userId, "search", search],
      list: ["user", "notes", userId, "list"],
      // Prefijo de todas las anteriores
      all: ["user", "notes", userId],
    },
  },
  // userId = el nutricionista: notas y consultas de todos sus clientes
  nutritionist: {
    // Prefijo sin userId: las mutaciones de cualquier cliente lo invalidan
    calendarBase: ["nutritionist", "calendar"],
    calendarNotes: (start: string, end: string) => ["nutritionist", "calendar", userId, "notes", start, end],
    calendarAppointments: (start: string, end: string) => ["nutritionist", "calendar", userId, "appointments", start, end],
    notes: {
      // Bajo calendarBase: cualquier mutacion de notas la refresca. Fecha "YYYY-MM-DD"
      scheduled: (date: string) => ["nutritionist", "calendar", userId, "scheduled", date],
      pending: ["nutritionist", "calendar", userId, "pending"],
    },
  },
  data: {
    meals: ["data", "meals", language],
    allTypesBase: ["data", "allTypes"],
    allTypes: ["data", "allTypes", language],
    // Busqueda paginada (InfiniteData): prefijo propio, no comparte cache con allTypes
    recipeTypesBase: ["data", "recipeTypes"],
    // userId: cliente cuya planificacion da el score ("" sin cliente); mealId: comida que cuenta (null = todas);
    // monday: semana desde la que se cuenta (undefined = hoy)
    recipeTypes: (mealId: number | null, monday: string | undefined) => [
      "data",
      "recipeTypes",
      userId,
      language,
      searchStr,
      mealId,
      monday,
    ],
    // Prefijo de los tipos de un cliente (diet_fit depende de su dieta)
    recipeTypesForClient: ["data", "recipeTypes", userId],
    recipeTypeBase: ["data", "recipeType"],
    recipeType: (id: number | null) => ["data", "recipeType", language, id],
    measures: ["data", "measures"],
    // Ids fijos del catálogo (data/catalogIds.ts)
    customRecipeTypeId: ["data", "catalogIds", "customRecipeType"],
    measureIds: ["data", "catalogIds", "measures"],
    // Fórmulas del basal, en todos los idiomas, y su resultado con unos datos (no dependen del cliente)
    energyAlgorithms: ["data", "energyAlgorithms"],
    basal: (algorithm: string | undefined, body: (string | number | null)[] | undefined) => ["data", "basal", algorithm, body],
    receipts: ["data", "receipts"],
    videos: ["data", "videos", userId],
    // Novedades de la app publicadas entre dos fechas "YYYY-MM-DD" (nutri_updates)
    updatesBase: ["data", "updates", userId],
    updates: (start: string, end: string) => ["data", "updates", userId, start, end],
    // Bajo updatesBase: marcar una novedad como vista la refresca junto al resto
    unseenUpdates: ["data", "updates", userId, "unseen"],
    documents: ["data", "documents", userId],
    singleRecipeBase: ["data", "recipe"],
    singleRecipe: (id: number) => ["data", "recipe", id, language],
    // Foto y preparación de la receta de una comida (vista rápida de la tabla)
    mealRecipeBase: ["data", "mealRecipe"],
    mealRecipe: (id: number) => ["data", "mealRecipe", id, language],
    recipesAllLanguages: ["data", "recipes"],
    // Prefijo de todas las busquedas de recetas del idioma
    recipesBase: ["data", "recipes", language],
    recipes: (typeIds: number[]) => ["data", "recipes", language, searchStr, [...typeIds].sort((a, b) => a - b)],
    // Fuera de recipesBase: su cache es InfiniteData, no un array
    topRecipesBase: ["data", "topRecipes"],
    // mealId: las recetas de la dieta de esa comida van primero, cada comida su lista
    topRecipesForUser: (typeId?: number | null, mealId?: number, macros?: TargetMacros | null) => ["data", "topRecipes", userId, language, typeId ?? null, mealId ?? null, macros ?? null, searchStr],
    // Prefijo de las recetas de un cliente (in_diet depende de su dieta)
    topRecipesForClient: ["data", "topRecipes", userId],
    // Alimentos de recetas del catálogo en un tipo (selector de recetas), o en `macros` para el cliente
    recipeIngredientsForTypeBase: ["data", "recipeIngredientsForType"],
    recipeIngredientsForType: (typeId: number | null, recipeIds: number[], macros: TargetMacros | null) => ["data", "recipeIngredientsForType", language, typeId, macros ? [userId, macros] : null, recipeIds],
    // Dietas (plantillas) del nutricionista `userId` (nutri_diets)
    diets: ["data", "diets", userId],
    // Recetas por comida de una dieta (nutri_diet_recipes): clientId null = plantilla
    dietRecipesBase: ["data", "dietRecipes"],
    // Prefijo de las filas de una dieta (plantilla o un cliente): las dos queries de abajo
    dietRecipesFor: (dietId: number, clientId: string | null) => ["data", "dietRecipes", dietId, clientId],
    dietRecipes: (dietId: number, clientId: string | null) => ["data", "dietRecipes", dietId, clientId, language],
    // Solo (comida, receta, revisada), sin nombres ni fotos: contador de pendientes y marca de las recetas propias
    dietRecipeIds: (dietId: number, clientId: string) => ["data", "dietRecipes", dietId, clientId, "ids"],
    // Busqueda de recetas para añadir a una dieta (InfiniteData). userId: cliente que da el score
    dietRecipeSearchBase: ["data", "dietRecipeSearch"],
    dietRecipeSearch: (showOwn: boolean) => ["data", "dietRecipeSearch", userId, language, searchStr, showOwn],
    raceIngredients: ["data", "raceIngredients", userId],
    // RPC scored_search_race_ingredients_for_user. userId: cliente de la carrera ("" sin cliente)
    scoredRaceIngredientsBase: ["data", "scoredRaceIngredients"],
    scoredRaceIngredients: ["data", "scoredRaceIngredients", userId, searchStr],
    customIngredientsBase: ["data", "customIngredients"],
    customIngredients: ["data", "customIngredients", language],
    // Productos de Open Food Facts buscados por código de barras, nombre o marca
    foodProducts: (search: string) => ["data", "foodProducts", language, search],
    unitsBase: ["data", "units"],
    units: ["data", "units", language],
    raceLandmarks: ["data", "raceLandmarks", language],
    posterI18n: ["data", "posterI18n", language],
    // Editor de recetas del catálogo (database editors): prefijo de la lista, cada receta y sus tipos
    editorRecipesBase: ["data", "editorRecipes"],
    editorRecipes: ["data", "editorRecipes", "list"],
    editorRecipe: (id: number) => ["data", "editorRecipes", "recipe", id],
    editorRecipeIdsOfType: (typeId: number) => ["data", "editorRecipes", "type", typeId],
    editorSavedFits: (id: number) => ["data", "editorRecipes", "fits", id],
    editorRecipePhoto: (id: number) => ["data", "editorRecipes", "photo", id],
    // Tabla por tipos de una receta sin guardar: la clave es la lista de líneas
    editorScaleDraftBase: ["data", "editorScaleDraft"],
    editorScaleDraft: (lines: string) => ["data", "editorScaleDraft", lines],
    editorRecipeGroups: ["data", "editorRecipeGroups", language],
    editorRecipeTags: ["data", "editorRecipeTags", language],
    editorRecipeTypesBase: ["data", "editorRecipeTypes"],
    editorRecipeTypes: ["data", "editorRecipeTypes", language],
    // Tipos de comida tal como los gestionan los editores (todos los idiomas y estados)
    editorTypes: ["data", "editorTypes"],
    editorCookingMethodsBase: ["data", "editorCookingMethods"],
    editorCookingMethods: ["data", "editorCookingMethods", language],
    // Ingredientes del catálogo tal como los gestionan los editores: la lista y, de cada uno, unidades y etiquetas
    editorIngredientsBase: ["data", "editorIngredients"],
    editorIngredients: ["data", "editorIngredients", "list"],
    editorIngredient: (id: number) => ["data", "editorIngredients", "ingredient", id],
    // Unidades, etiquetas, estados de pesaje y fuentes para el formulario
    editorIngredientOptionsBase: ["data", "editorIngredientOptions"],
    editorIngredientOptions: ["data", "editorIngredientOptions", language],
    // Cuántos ingredientes usan una unidad o un estado de pesaje, o cuántos ingredientes de recetas un método
    editorCatalogUsage: (kind: string, id: number) => ["data", "editorCatalogUsage", kind, id],
    // Novedades de la app para los editores: novedades con sus cambios y el feedback
    editorUpdatesBase: ["data", "editorUpdates"],
    editorUpdates: ["data", "editorUpdates", "list"],
    appointmentThemes: ["data", "appointmentThemes"],
    appointmentPoints: (themeId: number) => ["data", "appointmentThemes", themeId, "points"],
  },
  auth: {
    profileBase: ["auth", "profile"],
    profile: ["auth", "profile", userId],
    session: ["auth", "session"],
    subscriptionBase: ["auth", "subscription"],
    subscription: ["auth", "subscription", userId],
    // Plan del nutricionista (free / paid / blocked) y sus clientes: bajo subscriptionBase para invalidarse juntos
    subscriptionStatus: ["auth", "subscription", userId, "status"],
    // Si el usuario `userId` es editor de la base de datos (public_users.database_editors)
    databaseEditorBase: ["auth", "databaseEditor"],
    databaseEditor: ["auth", "databaseEditor", userId],
  },
});
