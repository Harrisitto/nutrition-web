import type { Database as GeneratedDatabase, Json } from './types'

// Prescribed macros of a planned meal (carbs, protein and fat of user_planning_meals): all three, or none
export type TargetMacros = { carbs: number; protein: number; fat: number }

// jsonb columns of nutri_race_plans, ordered by km (the same fields save_race_plan takes)
export type RacePlanStep = {
    km_start: number
    min_altitude: number | null
    min_altitude_at: number | null
    max_altitude: number | null
    max_altitude_at: number | null
    elevation_gain: number | null
    elevation_loss: number | null
    aprox_time_start: string | null
}
export type RacePlanIntake = { ingredient_id: number; km: number; amount: number; km_span: number | null }
export type RacePlanLandmark = { landmark_id: number; km: number; name: string }

// jsonb params of catalog_energy_algorithms: what each measurement adds to the basal metabolic rate, by sex. Empty in
// `fixed`, whose whole expenditure is the adjustment of the plan
export type EnergyCoefficients = Partial<Record<'weight' | 'height' | 'age' | 'lean_mass' | 'constant', number>>
export type EnergyParams = Partial<Record<'male' | 'female' | 'other', EnergyCoefficients>>

// jsonb text of public_recipes (recipes, ingredients, units, cooking methods), one entry per language
export type LocalizedText = Partial<Record<'es' | 'en' | 'fr' | 'de' | 'pt', string>>

// supabase gen types marks every view column as nullable and gives no Update type to views written
// through INSTEAD OF triggers (user_measurements). These overrides restore the NOT NULL columns of the
// underlying public_users tables and limit Insert/Update to the columns the view lets you write.
// Intersecting with the generated types narrows `string | null` to `string`.

type Views = GeneratedDatabase['public']['Views']

type NutriClientsRow = {
    id: string
    name: string
    goal: string
    gender: string
    email: string
    phone: string
    prefered_language: string
    nutri_id: string
    accepted_at: string
    created_at: string
    updated_at: string
    // 20261203150000_client_diets.sql: one diet at a time; null = none
    diet_id: number | null
    // Pending migration in ../supabase. Optional because the column does not exist until it is applied (never
    // name it in a select or a filter: read it only through `*`). Remove the `?` when the types are regenerated.
    // true = the client withdrew their health-data consent: goal/gender come as '', birth_date/diet_id as null
    is_health_data_hidden?: boolean
}

type NutriProfileRow = {
    id: string; name: string; created_at: string; updated_at: string; language_code: string
    // Pending migration in ../supabase (read-only columns, data processing agreement, GDPR art. 28).
    // Optional because they do not exist until it is applied: never name them in a select, they
    // arrive with select(). Remove the `?` when the types are regenerated.
    processing_agreement_accepted_at?: string | null
    processing_agreement_version?: number | null
    processing_agreement_pending?: boolean
    // 20261231110000_time_zones.sql: IANA name; null = not known yet
    time_zone: string | null
}

// Columns the nutritionist can change (GRANT UPDATE ... ON public.nutri_clients)
type NutriClientsUpdate = Partial<Pick<Views['nutri_clients']['Row'],
    'name' | 'goal' | 'birth_date' | 'gender' | 'email' | 'phone' | 'prefered_language' | 'diet_id'>>

type ViewOverrides = {
    public: {
        Views: {
            nutri_clients: {
                Row: NutriClientsRow
                Insert: never
                Update: NutriClientsUpdate
            }
            // Views of nutrition-proton/supabase/migrations/20261112120000_schema_users_views.sql.
            // Insert/Update follow the GRANTs of each view (id and nutri_id default to auth.uid())
            // language_code and time_zone are computed from user_settings, so gen types marks them never; the
            // INSTEAD OF UPDATE trigger writes them (GRANT UPDATE(language_code), UPDATE(time_zone))
            nutri_profile: {
                Row: NutriProfileRow
                Insert: { id?: string; name?: string }
                Update: { name?: string; language_code?: string; time_zone?: string }
            }
            nutri_videos: {
                Row: { id: number; nutri_id: string; url: string; name: string; description: string; updated_at: string }
                Insert: { nutri_id?: string; url: string; name: string; description?: string }
                Update: { url?: string; name?: string; description?: string }
            }
            // 20261209120100_updates.sql: UPDATE crea o actualiza la fila de feedback (INSTEAD OF)
            nutri_updates: {
                Row: { update_id: number; published_at: string; rating: number | null; comment: string | null; seen: boolean }
                Insert: never
                Update: { rating?: number | null; comment?: string | null; seen?: boolean }
            }
            // Same migration, only for database editors. `change` is { es, en, pt, fr, de: { title, body } }
            // changes: 20261230210000_atomic_saves.sql. Written with the update in one statement: on update, items with
            // id change, items without id are created and the missing ones are deleted
            catalog_updates: {
                Row: { id: number; published_at: string; changes: { id: number; change: Json }[] }
                Insert: { published_at?: string; changes?: { id?: number; change: Json }[] }
                Update: { published_at?: string; changes?: { id?: number; change: Json }[] }
            }
            catalog_update_changes: {
                Row: { id: number; update_id: number; change: Json }
                Insert: { update_id: number; change: Json }
                Update: { change: Json }
            }
            catalog_update_feedback: {
                Row: { update_id: number; nutri_id: string; rating: number | null; comment: string | null; seen: boolean; updated_at: string }
                Insert: never
                Update: never
            }
            nutri_invitations: {
                Row: { nutri_id: string; client_id: string; message: string; created_at: string; expires_at: string }
                Insert: never
                Update: never
            }
            catalog_measurements: {
                Row: { id: number; allow_client: boolean }
            }
            // Una sola fila: el id de cada medida del sistema
            catalog_measurement_ids: {
                Row: {
                    weight: number; height: number; compliance: number; hunger_level: number; activity_factor: number
                    muscle_mass: number; body_fat: number; post_meal_satisfaction: number
                }
                Insert: never
                Update: never
            }
            user_measurements: {
                Row: { client_id: string; measure_id: number; value: number; date: string; allow_client: boolean }
                Insert: { client_id?: string; measure_id: number; value: number; date?: string }
                Update: { value?: number }
            }
            // Views of nutrition-proton/supabase/migrations/20270101120000_client_energy_plans.sql (by hand, not generated
            // yet). Written through INSTEAD OF triggers, so no upsert: another plan on the same date gives 23505;
            // without subscription, 55000. client_id and start_date don't change. null = not prescribed
            user_energy_plans: {
                Row: {
                    client_id: string; start_date: string; algorithm_id: number
                    expenditure_adjustment_kcal: number; target_kcal_balance: number
                    target_hc_per_kg: number | null; min_hc_per_kg: number | null; max_hc_per_kg: number | null
                    target_prot_per_kg: number | null; min_prot_per_kg: number | null; max_prot_per_kg: number | null
                    target_fat_per_kg: number | null; min_fat_per_kg: number | null; max_fat_per_kg: number | null
                    comment: string
                }
                Insert: {
                    client_id: string; start_date: string; algorithm_id: number
                    expenditure_adjustment_kcal?: number; target_kcal_balance?: number
                    target_hc_per_kg?: number | null; min_hc_per_kg?: number | null; max_hc_per_kg?: number | null
                    target_prot_per_kg?: number | null; min_prot_per_kg?: number | null; max_prot_per_kg?: number | null
                    target_fat_per_kg?: number | null; min_fat_per_kg?: number | null; max_fat_per_kg?: number | null
                    comment?: string
                }
                Update: {
                    algorithm_id?: number; expenditure_adjustment_kcal?: number; target_kcal_balance?: number
                    target_hc_per_kg?: number | null; min_hc_per_kg?: number | null; max_hc_per_kg?: number | null
                    target_prot_per_kg?: number | null; min_prot_per_kg?: number | null; max_prot_per_kg?: number | null
                    target_fat_per_kg?: number | null; min_fat_per_kg?: number | null; max_fat_per_kg?: number | null
                    comment?: string
                }
                Relationships: []
            }
            catalog_energy_algorithms: {
                Row: { id: number; key: string; name: LocalizedText; description: LocalizedText; params: EnergyParams }
                Insert: never
                Update: never
                Relationships: []
            }
            // Views of nutrition-proton/supabase/migrations/20261112130000_schema_documents.sql. Documents are
            // uploaded and deleted through Storage (triggers on storage.objects); the view only renames
            nutri_documents: {
                Row: {
                    id: string; nutri_id: string; name: string; mime_type: string; document_type: string
                    extension: string | null; size_bytes: number; path: string; created_at: string; updated_at: string
                }
                Insert: never
                Update: { name?: string }
            }
            // Views of nutrition-proton/supabase/migrations/20261112130100_schema_races.sql. Races are created
            // and edited with the RPC save_race_plan; nutri_client_races only deletes
            nutri_client_races: {
                Row: {
                    id: number; nutri_id: string; client_id: string; client_name: string; client_language: string
                    name: string; race_date: string; distance_km: number; gpx_path: string | null
                    total_hc: number; total_kcal: number; image_path: string; created_at: string
                }
                Insert: never
                Update: never
            }
            nutri_race_plans: {
                Row: {
                    id: number; nutri_id: string; client_id: string; name: string; race_date: string
                    distance_km: number; gpx_path: string | null
                    steps: RacePlanStep[]; intakes: RacePlanIntake[]; landmarks: RacePlanLandmark[]
                }
                Insert: never
                Update: never
            }
            nutri_race_foods: {
                Row: {
                    id: number; nutri_id: string; name: string; hc_amount: number | null; sodium_amount: number | null
                    caffeine_amount: number | null; liquid_amount: number | null; is_deleted: boolean
                    image_path: string; created_at: string
                }
                Insert: {
                    nutri_id?: string; name: string; hc_amount?: number | null; sodium_amount?: number | null
                    caffeine_amount?: number | null; liquid_amount?: number | null; is_deleted?: boolean
                }
                Update: {
                    name?: string; hc_amount?: number | null; sodium_amount?: number | null
                    caffeine_amount?: number | null; liquid_amount?: number | null; is_deleted?: boolean
                }
            }
            catalog_race_landmarks: {
                Row: { id: number; name: Json; url: string }
            }
            // Views of nutrition-proton/supabase/migrations/20261115190000_schema_recipes_user_recipes.sql.
            // Text columns are jsonb by language ({ es, en, fr, de, pt }); amounts are raw, in unit_id
            user_recipes: {
                Row: {
                    id: number; user_id: string; name: LocalizedText; description: LocalizedText | null
                    url: string | null; is_global: boolean; revised_at: string | null; approved_at: string | null
                    status: ContentStatus
                }
                Insert: {
                    user_id?: string; name: LocalizedText; description?: LocalizedText | null
                    url?: string | null; is_global?: boolean
                }
                Update: { name?: LocalizedText; description?: LocalizedText | null; url?: string | null; is_global?: boolean }
            }
            user_recipe_ingredients: {
                Row: {
                    recipe_id: number; ingredient_id: number; amount: number; unit_id: number
                    // NULL = to taste (does not scale)
                    scale_factor: number | null
                    weight_factor: number | null; cooking_method_id: number; comment: LocalizedText | null
                }
                Insert: {
                    recipe_id: number; ingredient_id: number; amount: number; unit_id?: number
                    scale_factor?: number | null; weight_factor?: number | null; cooking_method_id?: number
                    comment?: LocalizedText | null
                }
                Update: {
                    amount?: number; unit_id?: number; scale_factor?: number | null; weight_factor?: number | null
                    cooking_method_id?: number; comment?: LocalizedText | null
                }
            }
            // Macros per 100 g (the columns have no NOT NULL)
            catalog_ingredients: {
                Row: {
                    id: number; name: LocalizedText; kcal: number | null; protein: number | null
                    carbs: number | null; sugars: number | null; fat: number | null
                    fat_saturated: number | null; fiber: number | null; salt: number | null
                }
            }
            // status and Insert/Update: pending migration 20261226170000_unit_weighing_state_status.sql in ../supabase
            // (by hand, not generated yet): REMOVE them (and catalog_weighing_states) when types.ts is regenerated.
            // Only editors write; the status only changes with the *_transition RPCs
            catalog_units: {
                Row: { id: number; name: LocalizedText; symbol: string | null; status: ContentStatus }
                Insert: { name: Json; status?: ContentStatus }
                Update: { name?: Json }
            }
            catalog_weighing_states: {
                Row: { id: number; name: LocalizedText; status: ContentStatus }
                Insert: { name: Json; status?: ContentStatus }
                Update: { name?: Json }
            }
            // status and url in Insert/Update: pending migration 20261226200000_source_status.sql in ../supabase (by
            // hand, not generated yet): REMOVE it when types.ts is regenerated. name is plain text. Only editors write;
            // the status only changes with catalog_sources_transition
            catalog_sources: {
                Row: { id: number; name: string; url: string | null; status: ContentStatus }
                Insert: { name: string; url?: string | null; status?: ContentStatus }
                Update: { name?: string; url?: string | null }
            }
            // grams of 1 unit of that ingredient; min_scale = smallest amount that can be planned; default_amount = the
            // usual amount in that unit (last times it was prescribed, or catalog recipes)
            catalog_ingredient_units: {
                Row: { ingredient_id: number; unit_id: number; grams: number | null; min_scale: number; default_amount: number }
            }
            // weight_factor = cooked / raw weight
            // status and Insert/Update: pending migration 20261226180000_cooking_method_status.sql in ../supabase
            // (by hand, not generated yet): REMOVE them when types.ts is regenerated. Only editors write; the status
            // only changes with catalog_cooking_methods_transition
            catalog_cooking_methods: {
                Row: { id: number; name: LocalizedText; weight_factor: number | null; status: ContentStatus; is_default: boolean }
                Insert: { name: Json; status?: ContentStatus }
                Update: { name?: Json }
            }
            // Views of nutrition-proton/supabase/migrations/20261119120100_schema_planning.sql and
            // 20261119120200_schema_planning_recipes.sql. Written through INSTEAD OF triggers and the
            // user_planning_*_upsert RPC (no upsert on the views)
            catalog_meals: {
                Row: { id: number; name: LocalizedText; position: number; hour_start: number | null; hour_end: number | null }
            }
            // revised_at, min_grams, max_grams and Update: 20261205130000_rls_recipes_editors.sql (editors write the
            // catalog; revised_at null unpublishes). By hand until types.ts is regenerated
            catalog_recipes: {
                Row: {
                    id: number; name: LocalizedText; description: LocalizedText | null; url: string | null
                    revised_at: string | null
                }
                Update: { name?: Json; description?: Json | null; revised_at?: string | null }
            }
            catalog_recipe_ingredients: {
                Row: {
                    recipe_id: number; ingredient_id: number; amount: number; unit_id: number
                    scale_factor: number | null; weight_factor: number | null; cooking_method_id: number
                    comment: LocalizedText | null; min_grams: number | null; max_grams: number | null
                }
            }
            // Lines of a recipe scaled to a type (all_recipe_type_scaling): the keys and amounts are never null
            user_recipe_type_ingredients: {
                Row: { recipe_id: number; type_id: number; ingredient_id: number; amount: number; unit_id: number }
            }
            user_planning_days: {
                Row: {
                    client_id: string; date: string; training_hc: number[]; training_kcal: number
                    comment: string; event: string; custom_url: string | null; document_id: string | null
                    training_kcal_from_garmin: boolean; training_devices: string[]
                }
            }
            user_planning_meals: {
                Row: {
                    client_id: string; date: string; meal_id: number
                    recipe_id: number | null; is_fixed_recipe: boolean; recipe_comment: string | null
                    // Macros the recipe is scaled to: the last prescribed ones. Writing carbs, protein and fat
                    // prescribes others; kcal (4/4/9) is read only. All null = nothing prescribed. type_id is legacy:
                    // the closest type is embedded with meal_type(...), null when none is close
                    kcal: number | null; carbs: number | null; protein: number | null; fat: number | null
                    // 20261230210000_atomic_saves.sql: all the foods of the meal (recipe_id null = extra)
                    ingredients: {
                        recipe_id: number | null; ingredient_id: number; amount: number; unit_id: number
                        cooking_method_id: number; product_id: string | null
                    }[]
                }
            }
            // amount in unit_id of that ingredient (catalog_ingredient_units). recipe_id (read-only): line of the
            // meal's recipe, removed with amount 0; NULL = extra. Only extras are inserted or deleted
            // product_id (and its relationship): by hand until types.ts is regenerated; migration
            // 20261226150000_client_meal_product.sql. The product only changes the macros
            user_planning_meal_ingredients: {
                Row: {
                    client_id: string; date: string; meal_id: number; ingredient_id: number
                    amount: number; unit_id: number; cooking_method_id: number; recipe_id: number | null
                    product_id: string | null
                }
                Insert: {
                    client_id: string; date: string; meal_id: number; ingredient_id: number
                    amount: number; unit_id?: number; cooking_method_id?: number; product_id?: string | null
                }
                Update: { amount?: number; unit_id?: number; cooking_method_id?: number; product_id?: string | null }
                Relationships: [
                    ...Views['user_planning_meal_ingredients']['Relationships'],
                    { foreignKeyName: "client_meal_ingredients_product_id_fkey"; columns: ["product_id"]; isOneToOne: false
                      referencedRelation: "catalog_food_products"; referencedColumns: ["barcode"] },
                ]
            }
            // name is jsonb by language
            catalog_food_products: {
                Row: { name: LocalizedText }
            }
            nutri_predefined_days: {
                Row: {
                    id: number; nutri_id: string; client_id: string | null; name: string
                    comment: string | null; training_hc: number[]
                    // 20261230210000_atomic_saves.sql: all the meals of the day, written in the same statement
                    meal_types: { meal_id: number; type_id: number }[]
                }
                Insert: {
                    name: string; client_id?: string | null; comment?: string | null; training_hc?: number[]
                    meal_types?: { meal_id: number; type_id: number }[]
                }
                Update: {
                    name?: string; comment?: string | null; training_hc?: number[]
                    meal_types?: { meal_id: number; type_id: number }[]
                }
            }
            nutri_predefined_meals: {
                Row: { day_id: number; meal_id: number; type_id: number }
                Insert: { day_id: number; meal_id: number; type_id: number }
                Update: { type_id?: number }
            }
            nutri_recipe_ratings: {
                Row: { nutri_id: string; recipe_id: number; rating: number }
                Insert: { recipe_id: number; rating: number; nutri_id?: string }
                Update: { rating?: number }
            }
            // Views of nutrition-proton/supabase/migrations/20261203150000_client_diets.sql. Written through INSTEAD OF triggers
            // (nutritionist writes without subscription give 55000). nutri_id defaults to auth.uid()
            nutri_diets: {
                // recipes (20261230210000_atomic_saves.sql): the template rows, only writable on insert
                Row: {
                    id: number; nutri_id: string; name: string | null; created_at: string
                    recipes: { meal_id: number; recipe_id: number }[]
                }
                Insert: { name: string; recipes?: { meal_id: number; recipe_id: number }[] }
                Update: { name?: string }
            }
            // client_id null = template row; revised_at null = request of the client, pending. Only revised_at
            // changes. Duplicates (diet, client, meal, recipe) give 23505
            nutri_diet_recipes: {
                Row: { diet_id: number; client_id: string | null; meal_id: number; recipe_id: number; revised_at: string | null }
                Insert: { diet_id: number; client_id?: string | null; meal_id: number; recipe_id: number; revised_at?: string | null }
                Update: { revised_at?: string | null }
            }
            // Rows of the client's current diet (clients.diet_id), approved and pending
            user_diet_recipes: {
                Row: { client_id: string; diet_id: number; meal_id: number; recipe_id: number; revised_at: string | null }
            }
            // Views of nutrition-proton/supabase/migrations/20261119200000_schema_appointments.sql, added by hand
            // (not generated yet: regenerate with the pinned CLI when the migration is in remote). Written
            // through INSTEAD OF triggers; nutritionist writes without subscription give 55000. Themes are
            // assigned with the RPC nutri_client_themes_assign. nutri_* only show accepted clients
            nutri_themes: {
                Row: { id: number; nutri_id: string; name: string; is_deleted: boolean; created_at: string }
                Insert: { nutri_id?: string; name: string; is_deleted?: boolean }
                Update: { name?: string; is_deleted?: boolean }
                Relationships: []
            }
            nutri_theme_points: {
                Row: {
                    id: number; theme_id: number; point: string; in_days: number
                    group_name: string | null; document_id: string | null
                }
                Insert: {
                    theme_id: number; point: string; in_days: number
                    group_name?: string | null; document_id?: string | null
                }
                Update: { point?: string; in_days?: number; group_name?: string | null; document_id?: string | null }
                Relationships: [
                    { foreignKeyName: "theme_points_theme_id_fkey"; columns: ["theme_id"]; isOneToOne: false
                      referencedRelation: "nutri_themes"; referencedColumns: ["id"] },
                    { foreignKeyName: "theme_points_document_id_fkey"; columns: ["document_id"]; isOneToOne: false
                      referencedRelation: "nutri_documents"; referencedColumns: ["id"] },
                ]
            }
            nutri_client_themes: {
                Row: {
                    id: number; nutri_id: string; client_id: string; theme_id: number | null
                    theme_name: string; start_date: string; created_at: string
                }
                Insert: never
                Update: never
                Relationships: [
                    { foreignKeyName: "client_themes_theme_id_fkey"; columns: ["theme_id"]; isOneToOne: false
                      referencedRelation: "nutri_themes"; referencedColumns: ["id"] },
                    { foreignKeyName: "client_themes_client_id_fkey"; columns: ["client_id"]; isOneToOne: false
                      referencedRelation: "nutri_clients"; referencedColumns: ["id"] },
                ]
            }
            user_appointments: {
                Row: {
                    id: number; nutri_id: string; nutri_name: string; client_id: string
                    scheduled_on: string | null; start_time: string | null; video_url: string | null
                    description: string | null; status: string; created_at: string; time_zone: string | null
                }
                Insert: {
                    nutri_id?: string; client_id: string; scheduled_on?: string | null; start_time?: string | null
                    video_url?: string | null; description?: string | null; status?: string; time_zone?: string | null
                }
                Update: {
                    scheduled_on?: string | null; start_time?: string | null; video_url?: string | null
                    description?: string | null; status?: string; time_zone?: string | null
                }
                Relationships: [
                    { foreignKeyName: "appointments_client_id_fkey"; columns: ["client_id"]; isOneToOne: false
                      referencedRelation: "nutri_clients"; referencedColumns: ["id"] },
                ]
            }
            // theme_name, group_name and document_id come from the assigned theme and its template point
            user_appointment_nutri_points: {
                Row: {
                    id: number; appointment_id: number; client_theme_id: number | null; theme_point_id: number | null
                    point: string; position: number; treated_at: string | null
                    theme_name: string | null; group_name: string | null; document_id: string | null
                }
                Insert: {
                    appointment_id: number; client_theme_id?: number | null; theme_point_id?: number | null
                    point: string; position?: number; treated_at?: string | null
                }
                Update: { appointment_id?: number; point?: string; position?: number; treated_at?: string | null }
                Relationships: [
                    { foreignKeyName: "nutri_points_appointment_id_fkey"; columns: ["appointment_id"]; isOneToOne: false
                      referencedRelation: "user_appointments"; referencedColumns: ["id"] },
                    { foreignKeyName: "nutri_points_client_theme_id_fkey"; columns: ["client_theme_id"]; isOneToOne: false
                      referencedRelation: "nutri_client_themes"; referencedColumns: ["id"] },
                    { foreignKeyName: "nutri_points_theme_point_id_fkey"; columns: ["theme_point_id"]; isOneToOne: false
                      referencedRelation: "nutri_theme_points"; referencedColumns: ["id"] },
                ]
            }
            user_appointment_client_points: {
                Row: {
                    id: number; nutri_id: string; client_id: string; appointment_id: number | null
                    point: string; position: number; treated_at: string | null; created_at: string
                }
                Insert: {
                    nutri_id?: string; client_id?: string; appointment_id?: number | null; point: string; position?: number
                }
                Update: { appointment_id?: number | null; point?: string; position?: number; treated_at?: string | null }
                Relationships: [
                    { foreignKeyName: "client_points_appointment_id_fkey"; columns: ["appointment_id"]; isOneToOne: false
                      referencedRelation: "user_appointments"; referencedColumns: ["id"] },
                ]
            }
            // status: null = note; "pending" or "done" = task
            nutri_client_notes: {
                Row: {
                    id: number; nutri_id: string; client_id: string; appointment_id: number | null; note: string
                    scheduled_date: string | null; priority: number; status: string | null; created_at: string
                }
                Insert: {
                    nutri_id?: string; client_id: string; appointment_id?: number | null; note: string
                    scheduled_date?: string | null; priority?: number; status?: string | null
                }
                Update: {
                    appointment_id?: number | null; note?: string; scheduled_date?: string | null
                    priority?: number; status?: string | null
                }
                Relationships: [
                    { foreignKeyName: "notes_appointment_id_fkey"; columns: ["appointment_id"]; isOneToOne: false
                      referencedRelation: "user_appointments"; referencedColumns: ["id"] },
                    { foreignKeyName: "notes_client_id_fkey"; columns: ["client_id"]; isOneToOne: false
                      referencedRelation: "nutri_clients"; referencedColumns: ["id"] },
                ]
            }
            user_appointment_documents: {
                Row: { appointment_id: number; document_id: string; created_at: string }
                Insert: { appointment_id: number; document_id: string }
                Update: never
                Relationships: [
                    { foreignKeyName: "documents_appointment_id_fkey"; columns: ["appointment_id"]; isOneToOne: false
                      referencedRelation: "user_appointments"; referencedColumns: ["id"] },
                    { foreignKeyName: "documents_document_id_fkey"; columns: ["document_id"]; isOneToOne: false
                      referencedRelation: "nutri_documents"; referencedColumns: ["id"] },
                ]
            }
            // nutrition-proton 20261205130000_rls_recipes_editors.sql (by hand until types.ts is regenerated):
            // drafts and requests of the catalog, only for editors. Lines, groups and tags are written by
            // save_catalog_recipe
            catalog_recipe_drafts: {
                Row: {
                    id: number; name: Json; description: Json | null; url: string | null
                    // null = editors' draft; otherwise the nutritionist who asked to publish it
                    user_id: string | null
                    revised_at: string | null
                    status: ContentStatus
                }
                Insert: never
                // revised_at with a date publishes it (23514 lists what is missing: a type, the photo, a group)
                Update: { name?: Json; description?: Json | null; revised_at?: string | null }
                Relationships: []
            }
            catalog_recipe_draft_ingredients: {
                Row: {
                    recipe_id: number; ingredient_id: number; amount: number; unit_id: number
                    scale_factor: number | null; weight_factor: number | null; cooking_method_id: number
                    comment: Json | null; min_grams: number | null; max_grams: number | null
                }
                Insert: never
                Update: never
                Relationships: []
            }
            catalog_recipe_groups: {
                Row: { id: number; name: Json; default_meal: string | null }
                Insert: never
                Update: never
                Relationships: []
            }
            catalog_recipe_group_members: {
                Row: { recipe_id: number; group_id: number }
                Insert: never
                Update: never
                Relationships: []
            }
            catalog_recipe_tag_assignments: {
                Row: { recipe_id: number; tag_id: number }
                Insert: never
                Update: never
                Relationships: []
            }
        }
    }
}

// supabase gen types never marks function args as nullable. Args can't be widened by intersection
// (string & (string | null) is string), so these functions replace the generated ones
type GeneratedFunctions = GeneratedDatabase['public']['Functions']

/** public_content.content_status (not an exposed enum, so views and the RPC come typed as a literal union) */
export type ContentStatus = "draft" | "in_review" | "published" | "rejected" | "retired"

type FunctionOverrides = {
    // Pending migration 20261226210000_scored_search_food_products.sql in ../supabase (by hand, not generated yet):
    // REMOVE this entry when types.ts is regenerated. Food products by name or brand, most popular first: every word
    // must match by prefix, ignoring accents and case; nothing with fewer than 3 letters
    scored_search_food_products: {
        Args: { p_search: string; p_limit?: number }
        Returns: ViewsWithOverrides['catalog_food_products']['Row'][]
        SetofOptions: { from: "*"; to: "catalog_food_products"; isOneToOne: false; isSetofReturn: true }
    }
    // Pending migration 20261226160000_catalog_ingredients_upsert.sql in ../supabase (by hand, not generated yet):
    // REMOVE this entry when types.ts is regenerated. Editors save a catalog ingredient in one transaction:
    // p_id null creates a draft (the status never changes); p_nutrients per 100 g { kcal, protein, carbs, fat,
    // sugars, fat_saturated, fiber, salt } (the last four nullable); p_units the full list, 1 to 20,
    // [{ unit_id, grams, min_scale }]; p_tag_ids the full list. 42501 not an editor; 22023 bad input; 23514 invalid
    // data or a published recipe would stop fitting every meal type; 23503 a removed unit is in use (or unknown id).
    // Returns the ingredient id
    catalog_ingredients_upsert: {
        Args: {
            p_id: number | null; p_name: Json; p_nutrients: Json; p_weighing_state_id: number | null
            p_source_id: number | null; p_units: Json; p_tag_ids: number[]
        }
        Returns: number
    }
    // Pending migration 20261226170000_unit_weighing_state_status.sql in ../supabase (by hand, not generated yet):
    // REMOVE these two entries when types.ts is regenerated. Editors publish or retire a unit or a weighing state.
    // 42501 not an editor; 23514 invalid change
    catalog_units_transition: {
        Args: { p_unit_id: number; p_to: "published" | "retired"; p_comment?: string }
        Returns: undefined
    }
    catalog_weighing_states_transition: {
        Args: { p_weighing_state_id: number; p_to: "published" | "retired"; p_comment?: string }
        Returns: undefined
    }
    // Pending migration 20261226180000_cooking_method_status.sql in ../supabase (by hand, not generated yet):
    // REMOVE this entry when types.ts is regenerated. Editors publish or retire a cooking method. 42501 not an
    // editor; 23514 invalid change
    catalog_cooking_methods_transition: {
        Args: { p_cooking_method_id: number; p_to: "published" | "retired"; p_comment?: string }
        Returns: undefined
    }
    // Pending migration 20261226200000_source_status.sql in ../supabase (by hand, not generated yet): REMOVE this
    // entry when types.ts is regenerated. Editors publish or retire an ingredient source. 42501 not an editor; 23514
    // invalid change
    catalog_sources_transition: {
        Args: { p_source_id: number; p_to: "published" | "retired"; p_comment?: string }
        Returns: undefined
    }
    // Pending migration in ../supabase (not written or applied yet): REMOVE these two entries when types.ts is
    // regenerated. nutri_clients_export: everything the accepted nutritionist holds about one client, one key
    // per table plus `files` (GPX, race images, documents to download from Storage). 42501 if the caller is not
    // the client's accepted nutritionist; 42501 with reason `health_consent_withdrawn` if the client withdrew
    // the health-data consent
    nutri_clients_export: {
        Args: { p_client_id: string }
        Returns: Json
    }
    // Pending migration: accepts the given version of the data processing agreement; returns the nutri_profile row
    nutri_profile_accept_processing_agreement: {
        Args: { p_version: number }
        Returns: NutriProfileRow
    }
    // Only in the local database for now (by hand, not generated yet): GDPR art. 15/20 export of the signed in
    // user's own data as one JSON document. REMOVE this entry once types.ts is regenerated with the function
    user_export_data: {
        Args: Record<PropertyKey, never>
        Returns: Json
    }
    // nutrition-proton 20261205130100_save_catalog_recipe.sql (by hand, not generated yet): editors save a catalog
    // recipe in one transaction. p_id null creates a draft; p_ingredients is the full list of lines
    // [{ ingredient_id, amount, unit_id, scale_factor, min_grams, max_grams }] plus three optional keys per line
    // (20261211120000_save_catalog_recipe_line_fields.sql): cooking_method_id (new line without it: 2; existing:
    // keeps its own; 23503 if it doesn't exist), weight_factor (omitted: the database computes it from the
    // ingredient and method, only for new lines or when the method changes) and comment ({es,en,pt,fr,de} or null;
    // key absent keeps the existing one, null removes it; an object without the five languages is 22023).
    // Returns the recipe id
    save_catalog_recipe: {
        Args: {
            p_id: number | null; p_name: Json; p_description: Json | null; p_ingredients: Json
            p_group_ids: number[]; p_tag_ids: number[]
        }
        Returns: number
    }
    // nutrition-proton 20261206120000_save_catalog_recipe_image.sql (by hand, not generated yet): after uploading
    // recipe_images/receta_<id>.jpg, editors mark it in all_recipe_images so the image generator doesn't overwrite it
    // (42501 not an editor or not a catalog recipe; 23514 no photo in the bucket)
    save_catalog_recipe_image: {
        Args: { p_recipe_id: number }
        Returns: undefined
    }
    // Recipe a meal with those macros gets when none is chosen, without saving anything. null = no recipe fits
    // (gen types says number)
    user_planning_meals_preview_recipe: {
        Args: { p_client_id: string; p_date: string; p_meal_id: number; p_macros: TargetMacros }
        Returns: number | null
    }
    // Lines that would be saved when that recipe is put in the meal with those macros, without saving anything.
    // p_macros NULL: the recipe's own amounts (gen types doesn't accept null)
    user_planning_meals_recipe_lines: {
        Args: { p_client_id: string; p_date: string; p_meal_id: number; p_recipe_id: number; p_macros: TargetMacros | null }
        Returns: { ingredient_id: number; unit_id: number; amount: number; cooking_method_id: number | null }[]
    }
    // nutrition-proton 20270101130000_get_bmr_pauta.sql (by hand, not generated yet). Mean measurements of up to 60
    // days, the ones the daily expenditure uses, with defaults for whatever the client has not recorded (70 kg, 170 cm,
    // 30 years, factor 1.4). Only body_fat has no default. One row
    shared_body_data: {
        Args: { p_client_id: string; p_start_date: string; p_end_date: string }
        Returns: {
            weight: number; height: number; age: number; sex: string; body_fat: number | null
            activity_factor: number; is_default_factor: boolean
        }[]
    }
    // Same migration: basal metabolic rate with the params of a formula. null if it needs the body fat and there is none
    shared_basal: {
        Args: {
            p_params: EnergyParams; p_weight: number; p_height: number; p_age: number; p_gender: string
            p_body_fat: number | null
        }
        Returns: number | null
    }
    // nutrition-proton pending/planning_clone_keep.sql: p_keep is the list of source meals whose recipe is
    // copied with its amounts, [{ date, meal_id, is_fixed }] (no date in the day one). The rest get another recipe
    // and end up not fixed
    user_planning_days_clone: {
        Args: { p_client_id: string; p_from: string; p_to: string; p_keep?: Json }
        Returns: undefined
    }
    user_planning_days_clone_week: {
        Args: { p_client_id: string; p_from_monday: string; p_to_monday: string; p_keep?: Json }
        Returns: undefined
    }
    // 20261119200000_schema_appointments.sql (by hand, not generated yet): assigns a theme from p_start_date,
    // creates the missing appointments and copies its points. Returns the nutri_client_themes id
    nutri_client_themes_assign: {
        Args: { p_client_id: string; p_theme_id: number; p_start_date: string }
        Returns: number
    }
    // nutrition-proton 20261113120000_scored_search_recipe_types_nullable_client.sql: p_client_id NULL
    // returns every type with score 0. The name is in the nutritionist's language_code (nutri_profile).
    // 20261113130000_scored_search_recipe_types_meal.sql: with p_meal_id the score only counts that meal
    // 20261203150300_recipe_types_diet_fit.sql: diet_fit (with client and meal) null = the diet doesn't limit the
    // meal; true = some diet recipe of that meal reaches the type (those come first); false = none does
    // p_current_date (today by default): the score counts from 30 days before it to 15 days after
    scored_search_recipe_types_for_client: {
        Args: {
            p_client_id: string | null; p_search_text: string | null; p_meal_id?: number | null
            p_current_date?: string
        }
        Returns: {
            id: number; name: string; comment: string | null
            kcal: number; hc: number; prot: number; fat: number; score: number
            diet_fit: boolean | null
        }[]
    }
    // p_type_id NULL returns every own recipe of the nutritionist and the client (client_meal_recipe_rows D14b)
    get_custom_recipes_for_type: {
        Args: {
            p_user_id: string; p_type_id: number | null; p_public_recipes?: boolean; p_search?: string
            p_page_size?: number; p_after_id?: number
        }
        Returns: GeneratedFunctions['get_custom_recipes_for_type']['Returns']
    }
    // 20261113121000_scored_search_race_ingredients_nullable_user.sql: p_user_id NULL searches without a
    // client. Every NULL amount neither filters nor scores
    scored_search_race_ingredients_for_user: {
        Args: {
            p_user_id: string | null; p_search_text: string | null
            p_carbs_amount: number | null; p_sodium_amount: number | null
            p_caffeine_amount: number | null; p_liquid_amount: number | null
        }
        Returns: {
            id: number; name: string; image_path: string
            // NULL if the ingredient has no amount (it still scores as 0)
            carbs_amount: number | null; sodium_amount: number | null
            caffeine_amount: number | null; liquid_amount: number | null
            score: number
        }[]
    }
}

type FunctionsWithOverrides = Omit<GeneratedFunctions, keyof FunctionOverrides> & FunctionOverrides

// Row intersects with the generated one. Insert, Update and Relationships written by hand replace the generated
// ones: gen types marks never the computed columns that an INSTEAD OF trigger writes (nutri_profile.language_code),
// and an intersection can't undo that; and the generator now also emits the appointments views (pointing at
// all_users), and intersecting two tuples breaks the embeds of nutri_clients
type GeneratedViews = GeneratedDatabase['public']['Views']
type OverrideViews = ViewOverrides['public']['Views']
type ReplacedViewKeys<O> = Extract<keyof O, 'Insert' | 'Update' | 'Relationships'>
type ViewsWithOverrides = {
    [K in keyof GeneratedViews | keyof OverrideViews]: K extends keyof OverrideViews
        ? (K extends keyof GeneratedViews ? Omit<GeneratedViews[K], ReplacedViewKeys<OverrideViews[K]>> : unknown) &
              OverrideViews[K]
        : K extends keyof GeneratedViews
          ? GeneratedViews[K]
          : never
}

export type Database = Omit<GeneratedDatabase, 'public'> & {
    public: Omit<GeneratedDatabase['public'], 'Functions' | 'Views'> & {
        Functions: FunctionsWithOverrides
        Views: ViewsWithOverrides
    }
}

export type ViewRow<T extends keyof Database['public']['Views']> = Database['public']['Views'][T]['Row']
export type ViewInsert<T extends keyof Database['public']['Views']> =
    Database['public']['Views'][T] extends { Insert: infer I } ? I : never
