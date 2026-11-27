export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      all_ingredients: {
        Row: {
          amount: NonNullable<Json>
          comment: NonNullable<Json>
          cooked_amount: Json | null
          id: number
          name: NonNullable<Json>
          recipe_id: number
          url: string
        }
        ComputedFields: never
        Insert: {
          amount: NonNullable<Json>
          comment: NonNullable<Json>
          cooked_amount?: Json | null
          id?: number
          name: NonNullable<Json>
          recipe_id: number
          url?: string
        }
        Update: {
          amount?: NonNullable<Json>
          comment?: NonNullable<Json>
          cooked_amount?: Json | null
          id?: number
          name?: NonNullable<Json>
          recipe_id?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "all_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      all_meals: {
        Row: {
          hour_end: number | null
          hour_start: number | null
          id: number
          name: NonNullable<Json>
          order: number
        }
        ComputedFields: never
        Insert: {
          hour_end?: number | null
          hour_start?: number | null
          id?: number
          name: NonNullable<Json>
          order?: number
        }
        Update: {
          hour_end?: number | null
          hour_start?: number | null
          id?: number
          name?: NonNullable<Json>
          order?: number
        }
        Relationships: []
      }
      all_recipe_groups: {
        Row: {
          comment: NonNullable<Json>
          id: number
        }
        ComputedFields: never
        Insert: {
          comment?: NonNullable<Json>
          id?: number
        }
        Update: {
          comment?: NonNullable<Json>
          id?: number
        }
        Relationships: []
      }
      all_recipe_tags: {
        Row: {
          id: number
          recipe_description: NonNullable<Json>
          recipe_name: NonNullable<Json>
          user_description: NonNullable<Json>
          user_name: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: number
          recipe_description: NonNullable<Json>
          recipe_name: NonNullable<Json>
          user_description: NonNullable<Json>
          user_name: NonNullable<Json>
        }
        Update: {
          id?: number
          recipe_description?: NonNullable<Json>
          recipe_name?: NonNullable<Json>
          user_description?: NonNullable<Json>
          user_name?: NonNullable<Json>
        }
        Relationships: []
      }
      all_recipes: {
        Row: {
          description: Json | null
          id: number
          name: Json | null
          type_id: number
          url: string
        }
        ComputedFields: never
        Insert: {
          description?: Json | null
          id?: number
          name?: Json | null
          type_id: number
          url?: string
        }
        Update: {
          description?: Json | null
          id?: number
          name?: Json | null
          type_id?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "all_recipes_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "recipe_type"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_recipe_ingredients: {
        Row: {
          amount: number
          custom_recipe_id: number
          ingredient_id: number
        }
        ComputedFields: never
        Insert: {
          amount?: number
          custom_recipe_id: number
          ingredient_id: number
        }
        Update: {
          amount?: number
          custom_recipe_id?: number
          ingredient_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "custom_recipe_ingredients_custom_recipe_id_fkey"
            columns: ["custom_recipe_id"]
            isOneToOne: false
            referencedRelation: "custom_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_recipe_ingredients_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "recipe_type_custom_ingredients"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_recipes: {
        Row: {
          description: string | null
          id: number
          name: string
          owner_id: string
          type_id: number
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: number
          name: string
          owner_id?: string
          type_id?: number
        }
        Update: {
          description?: string | null
          id?: number
          name?: string
          owner_id?: string
          type_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "custom_recipes_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "recipe_type"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_recipe: {
        Row: {
          nutri_id: string
          rating: number
          recipe_id: number
        }
        ComputedFields: never
        Insert: {
          nutri_id?: string
          rating?: number
          recipe_id: number
        }
        Update: {
          nutri_id?: string
          rating?: number
          recipe_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "nutri_recipe_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "nutri_recipe_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_recipe_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_groups: {
        Row: {
          group_id: number
          recipe_id: number
        }
        ComputedFields: never
        Insert: {
          group_id: number
          recipe_id: number
        }
        Update: {
          group_id?: number
          recipe_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "recipe_groups_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "all_recipe_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_groups_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_tags: {
        Row: {
          recipe_id: number
          tag_id: number
        }
        ComputedFields: never
        Insert: {
          recipe_id: number
          tag_id: number
        }
        Update: {
          recipe_id?: number
          tag_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "recipe_tags_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "all_recipe_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_type: {
        Row: {
          comment: Json | null
          fat: number
          hc: number
          id: number
          kcal: number
          name: Json | null
          prot: number
        }
        ComputedFields: never
        Insert: {
          comment?: Json | null
          fat?: number
          hc?: number
          id?: number
          kcal?: number
          name?: Json | null
          prot?: number
        }
        Update: {
          comment?: Json | null
          fat?: number
          hc?: number
          id?: number
          kcal?: number
          name?: Json | null
          prot?: number
        }
        Relationships: []
      }
      recipe_type_custom: {
        Row: {
          amount: number
          relation: number
          type_id: number
        }
        ComputedFields: never
        Insert: {
          amount?: number
          relation: number
          type_id: number
        }
        Update: {
          amount?: number
          relation?: number
          type_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "recipe_type_custom_relation_fkey"
            columns: ["relation"]
            isOneToOne: false
            referencedRelation: "recipe_type_custom_relation"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_type_custom_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "recipe_type"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_type_custom_ingredients: {
        Row: {
          amount: number
          cooked_amount: number | null
          error_to_grams: number
          fat: number
          hc: number
          id: number
          kcal: number
          min_step: number
          name: Json | null
          prot: number
          relation: number | null
          to_grams: number
          units: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          amount?: number
          cooked_amount?: number | null
          error_to_grams?: number
          fat?: number
          hc?: number
          id?: number
          kcal?: number
          min_step?: number
          name?: Json | null
          prot?: number
          relation?: number | null
          to_grams?: number
          units?: NonNullable<Json>
        }
        Update: {
          amount?: number
          cooked_amount?: number | null
          error_to_grams?: number
          fat?: number
          hc?: number
          id?: number
          kcal?: number
          min_step?: number
          name?: Json | null
          prot?: number
          relation?: number | null
          to_grams?: number
          units?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "recipe_type_custom_ingredients_relation_fkey"
            columns: ["relation"]
            isOneToOne: false
            referencedRelation: "recipe_type_custom_relation"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_type_custom_relation: {
        Row: {
          fat: number
          hc: number
          id: number
          macro_type: string | null
          meal_type: string | null
          name: NonNullable<Json>
          prot: number
        }
        ComputedFields: never
        Insert: {
          fat?: number
          hc?: number
          id?: number
          macro_type?: string | null
          meal_type?: string | null
          name?: NonNullable<Json>
          prot?: number
        }
        Update: {
          fat?: number
          hc?: number
          id?: number
          macro_type?: string | null
          meal_type?: string | null
          name?: NonNullable<Json>
          prot?: number
        }
        Relationships: []
      }
      user_food_tags: {
        Row: {
          tag_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          tag_id: number
          user_id: string
        }
        Update: {
          tag_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_food_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "all_recipe_tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_food_tags_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_food_tags_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_food_tags_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_planing: {
        Row: {
          comment: string
          custom_url: string | null
          date: string
          document_id: string | null
          event: string
          training_hc: number[]
          training_kcal: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string
          custom_url?: string | null
          date: string
          document_id?: string | null
          event?: string
          training_hc?: number[]
          training_kcal?: number
          user_id?: string
        }
        Update: {
          comment?: string
          custom_url?: string | null
          date?: string
          document_id?: string | null
          event?: string
          training_hc?: number[]
          training_kcal?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_planing_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "client_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_planing_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutri_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_planing_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutritionist_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_planing_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_planing_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_planing_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_planing_meal: {
        Row: {
          date: string
          is_fixed_recipe: boolean
          meal_id: number
          recipe_comment: string | null
          recipe_id: number | null
          type_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          date: string
          is_fixed_recipe?: boolean
          meal_id: number
          recipe_comment?: string | null
          recipe_id?: number | null
          type_id: number
          user_id: string
        }
        Update: {
          date?: string
          is_fixed_recipe?: boolean
          meal_id?: number
          recipe_comment?: string | null
          recipe_id?: number | null
          type_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_planing_meal_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "all_meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_planing_meal_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_planing_meal_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "recipe_type"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_planing_meal_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_planing_meal_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_planing_meal_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_planing_meal_ingredients: {
        Row: {
          amount: number
          date: string
          id: number
          ingredient_id: number
          meal_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          date: string
          id?: number
          ingredient_id: number
          meal_id: number
          user_id: string
        }
        Update: {
          amount?: number
          date?: string
          id?: number
          ingredient_id?: number
          meal_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_planing_meal_ingredients_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "recipe_type_custom_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_planing_meal_ingredients_meal_fkey"
            columns: ["meal_id", "user_id", "date"]
            isOneToOne: false
            referencedRelation: "user_planing_meal"
            referencedColumns: ["meal_id", "user_id", "date"]
          },
        ]
      }
      user_preset: {
        Row: {
          comment: string
          id: number
          name: string
          nutri_id: string
          training_hc: number[]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          comment?: string
          id?: number
          name: string
          nutri_id: string
          training_hc: number[]
          user_id?: string | null
        }
        Update: {
          comment?: string
          id?: number
          name?: string
          nutri_id?: string
          training_hc?: number[]
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_preset_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "user_preset_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_preset_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_preset_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_preset_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preset_meal: {
        Row: {
          meal_id: number
          preset_id: number
          type_id: number
        }
        ComputedFields: never
        Insert: {
          meal_id: number
          preset_id: number
          type_id: number
        }
        Update: {
          meal_id?: number
          preset_id?: number
          type_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_preset_meal_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "all_meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_preset_meal_preset_id_fkey"
            columns: ["preset_id"]
            isOneToOne: false
            referencedRelation: "user_preset"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_preset_meal_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "recipe_type"
            referencedColumns: ["id"]
          },
        ]
      }
      user_recipe: {
        Row: {
          rating: number
          recipe_id: number
          times_interacted: number
          times_used: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          rating?: number
          recipe_id: number
          times_interacted?: number
          times_used?: number
          user_id?: string
        }
        Update: {
          rating?: number
          recipe_id?: number
          times_interacted?: number
          times_used?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_recipe_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_recipe_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_recipe_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_recipe_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      all_measures: {
        Row: {
          allow_client: boolean
          description: Json | null
          id: number
          imageUrl: string | null
          name: Json | null
          units: Json | null
        }
        ComputedFields: never
        Insert: {
          allow_client?: boolean | null
          description?: Json | null
          id?: number | null
          imageUrl?: string | null
          name?: Json | null
          units?: Json | null
        }
        Update: {
          allow_client?: boolean | null
          description?: Json | null
          id?: number | null
          imageUrl?: string | null
          name?: Json | null
          units?: Json | null
        }
        Relationships: []
      }
      all_nutritionist: {
        Row: {
          created_at: string
          name: string
          nutri_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          name?: string | null
          nutri_id?: string | null
        }
        Update: {
          created_at?: string | null
          name?: string | null
          nutri_id?: string | null
        }
        Relationships: []
      }
      all_race_landmarks: {
        Row: {
          id: number
          name: NonNullable<Json>
          url: string
        }
        ComputedFields: never
        Insert: {
          id?: number | null
          name?: Json | null
          url?: string | null
        }
        Update: {
          id?: number | null
          name?: Json | null
          url?: string | null
        }
        Relationships: []
      }
      all_users: {
        Row: {
          birth_date: string | null
          created_at: string
          email: string
          gender: string
          goal: string
          health_consent_at: string | null
          invitation_code: string
          last_seen: string | null
          name: string
          nutri_id: string | null
          phone: string
          prefered_language: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          created_at?: string | null
          email?: string | null
          gender?: string | null
          goal?: string | null
          health_consent_at?: string | null
          invitation_code?: string | null
          last_seen?: string | null
          name?: string | null
          nutri_id?: string | null
          phone?: string | null
          prefered_language?: string | null
          user_id?: string | null
        }
        Update: {
          birth_date?: string | null
          created_at?: string | null
          email?: string | null
          gender?: string | null
          goal?: string | null
          health_consent_at?: string | null
          invitation_code?: string | null
          last_seen?: string | null
          name?: string | null
          nutri_id?: string | null
          phone?: string | null
          prefered_language?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_nutritionist_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "client_nutritionist_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      all_videos: {
        Row: {
          description: string
          id: number
          name: string
          nutri_id: string
          updated: string
          url: string
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: number | null
          name?: string | null
          nutri_id?: string | null
          updated?: string | null
          url?: string | null
        }
        Update: {
          description?: string | null
          id?: number | null
          name?: string | null
          nutri_id?: string | null
          updated?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nutri_videos_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "nutri_videos_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_points: {
        Row: {
          appointment_id: number
          client_theme_id: number | null
          id: number
          point: string
          position: number
          theme_point_id: number | null
          treated_at: string | null
        }
        ComputedFields: never
        Insert: {
          appointment_id?: number | null
          client_theme_id?: number | null
          id?: number | null
          point?: string | null
          position?: number | null
          theme_point_id?: number | null
          treated_at?: string | null
        }
        Update: {
          appointment_id?: number | null
          client_theme_id?: number | null
          id?: number | null
          point?: string | null
          position?: number | null
          theme_point_id?: number | null
          treated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nutri_points_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "nutri_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_points_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "user_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_points_client_theme_id_fkey"
            columns: ["client_theme_id"]
            isOneToOne: false
            referencedRelation: "client_themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_points_client_theme_id_fkey"
            columns: ["client_theme_id"]
            isOneToOne: false
            referencedRelation: "nutri_client_themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_points_theme_point_id_fkey"
            columns: ["theme_point_id"]
            isOneToOne: false
            referencedRelation: "appointment_theme_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_points_theme_point_id_fkey"
            columns: ["theme_point_id"]
            isOneToOne: false
            referencedRelation: "nutri_theme_points"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_theme_points: {
        Row: {
          document_id: string | null
          group_name: string | null
          id: number
          in_days: number
          point: string
          theme_id: number
        }
        ComputedFields: never
        Insert: {
          document_id?: string | null
          group_name?: string | null
          id?: number | null
          in_days?: number | null
          point?: string | null
          theme_id?: number | null
        }
        Update: {
          document_id?: string | null
          group_name?: string | null
          id?: number | null
          in_days?: number | null
          point?: string | null
          theme_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "theme_points_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "client_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "theme_points_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutri_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "theme_points_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutritionist_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "theme_points_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "nutri_appointment_themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "theme_points_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "nutri_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_cooking_methods: {
        Row: {
          id: number
          name: Json | null
          weight_factor: number | null
        }
        ComputedFields: never
        Insert: {
          id?: number | null
          name?: Json | null
          weight_factor?: number | null
        }
        Update: {
          id?: number | null
          name?: Json | null
          weight_factor?: number | null
        }
        Relationships: []
      }
      catalog_ingredient_tags: {
        Row: {
          id: number
          ingredient_description: Json | null
          ingredient_name: Json | null
          user_description: Json | null
          user_name: Json | null
        }
        ComputedFields: never
        Insert: {
          id?: number | null
          ingredient_description?: Json | null
          ingredient_name?: Json | null
          user_description?: Json | null
          user_name?: Json | null
        }
        Update: {
          id?: number | null
          ingredient_description?: Json | null
          ingredient_name?: Json | null
          user_description?: Json | null
          user_name?: Json | null
        }
        Relationships: []
      }
      catalog_ingredient_units: {
        Row: {
          grams: number | null
          ingredient_id: number
          min_scale: number | null
          unit_id: number
        }
        ComputedFields: never
        Insert: {
          grams?: number | null
          ingredient_id?: number | null
          min_scale?: number | null
          unit_id?: number | null
        }
        Update: {
          grams?: number | null
          ingredient_id?: number | null
          min_scale?: number | null
          unit_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "all_ingredient_units_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_ingredient_units_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "catalog_units"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_ingredients: {
        Row: {
          carbs: number | null
          fat: number | null
          fat_saturated: number | null
          fiber: number | null
          id: number
          kcal: number | null
          name: Json | null
          protein: number | null
          salt: number | null
          sugars: number | null
        }
        ComputedFields: never
        Insert: {
          carbs?: number | null
          fat?: number | null
          fat_saturated?: number | null
          fiber?: number | null
          id?: number | null
          kcal?: number | null
          name?: Json | null
          protein?: number | null
          salt?: number | null
          sugars?: number | null
        }
        Update: {
          carbs?: number | null
          fat?: number | null
          fat_saturated?: number | null
          fiber?: number | null
          id?: number | null
          kcal?: number | null
          name?: Json | null
          protein?: number | null
          salt?: number | null
          sugars?: number | null
        }
        Relationships: []
      }
      catalog_meals: {
        Row: {
          hour_end: number | null
          hour_start: number | null
          id: number
          name: NonNullable<Json>
          position: number
        }
        ComputedFields: never
        Insert: {
          hour_end?: number | null
          hour_start?: number | null
          id?: number | null
          name?: Json | null
          position?: number | null
        }
        Update: {
          hour_end?: number | null
          hour_start?: number | null
          id?: number | null
          name?: Json | null
          position?: number | null
        }
        Relationships: []
      }
      catalog_measurements: {
        Row: {
          allow_client: boolean
          description: Json | null
          id: number
          imageUrl: string | null
          name: Json | null
          units: Json | null
        }
        ComputedFields: never
        Insert: {
          allow_client?: boolean | null
          description?: Json | null
          id?: number | null
          imageUrl?: string | null
          name?: Json | null
          units?: Json | null
        }
        Update: {
          allow_client?: boolean | null
          description?: Json | null
          id?: number | null
          imageUrl?: string | null
          name?: Json | null
          units?: Json | null
        }
        Relationships: []
      }
      catalog_race_landmarks: {
        Row: {
          id: number
          name: NonNullable<Json>
          url: string
        }
        ComputedFields: never
        Insert: {
          id?: number | null
          name?: Json | null
          url?: string | null
        }
        Update: {
          id?: number | null
          name?: Json | null
          url?: string | null
        }
        Relationships: []
      }
      catalog_recipe_ingredients: {
        Row: {
          amount: number
          comment: Json | null
          cooking_method_id: number
          ingredient_id: number
          recipe_id: number
          scale_factor: number | null
          unit_id: number
          weight_factor: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "all_recipe_ingredients_cooking_method_id_fkey"
            columns: ["cooking_method_id"]
            isOneToOne: false
            referencedRelation: "catalog_cooking_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_ingredients_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_ingredients_ingredient_id_unit_id_fkey"
            columns: ["ingredient_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredient_units"
            referencedColumns: ["ingredient_id", "unit_id"]
          },
          {
            foreignKeyName: "all_recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "user_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_recipe_tags: {
        Row: {
          id: number
          recipe_description: Json | null
          recipe_name: Json | null
          user_description: Json | null
          user_name: Json | null
        }
        ComputedFields: never
        Insert: {
          id?: number | null
          recipe_description?: Json | null
          recipe_name?: Json | null
          user_description?: Json | null
          user_name?: Json | null
        }
        Update: {
          id?: number | null
          recipe_description?: Json | null
          recipe_name?: Json | null
          user_description?: Json | null
          user_name?: Json | null
        }
        Relationships: []
      }
      catalog_recipes: {
        Row: {
          description: Json | null
          id: number
          name: Json | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          description?: Json | null
          id?: number | null
          name?: Json | null
          url?: string | null
        }
        Update: {
          description?: Json | null
          id?: number | null
          name?: Json | null
          url?: string | null
        }
        Relationships: []
      }
      catalog_units: {
        Row: {
          id: number
          name: Json | null
        }
        ComputedFields: never
        Insert: {
          id?: number | null
          name?: Json | null
        }
        Update: {
          id?: number | null
          name?: Json | null
        }
        Relationships: []
      }
      client_documents: {
        Row: {
          created_at: string
          document_type: string
          extension: string | null
          id: string
          mime_type: string
          name: string
          nutri_id: string
          nutri_name: string
          path: string | null
          size_bytes: number
          updated_at: string
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "nutri_documents_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "nutri_documents_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      client_invitations: {
        Row: {
          client_id: string
          created_at: string
          expires_at: string
          message: string
          nutri_id: string
          nutri_name: string
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "client_invitation_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_invitation_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_invitation_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_invitation_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "client_invitation_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      client_notes: {
        Row: {
          appointment_id: number | null
          created_at: string
          id: number
          note: string
          nutri_id: string
          priority: number
          scheduled_date: string | null
          status: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: number | null
          created_at?: string | null
          id?: number | null
          note?: string | null
          nutri_id?: string | null
          priority?: number | null
          scheduled_date?: string | null
          status?: string | null
          user_id?: string | null
        }
        Update: {
          appointment_id?: number | null
          created_at?: string | null
          id?: number | null
          note?: string | null
          nutri_id?: string | null
          priority?: number | null
          scheduled_date?: string | null
          status?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notes_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "nutri_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "user_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "notes_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "notes_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      client_profile: {
        Row: {
          birth_date: string | null
          created_at: string
          email: string
          gender: string
          goal: string
          health_consent_at: string | null
          id: string
          invitation_code: string
          last_seen: string | null
          name: string
          nutri_id: string | null
          nutri_name: string | null
          phone: string
          prefered_language: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          created_at?: string | null
          email?: string | null
          gender?: string | null
          goal?: string | null
          health_consent_at?: string | null
          id?: string | null
          invitation_code?: string | null
          last_seen?: string | null
          name?: string | null
          nutri_id?: string | null
          nutri_name?: string | null
          phone?: string | null
          prefered_language?: string | null
          updated_at?: string | null
        }
        Update: {
          birth_date?: string | null
          created_at?: string | null
          email?: string | null
          gender?: string | null
          goal?: string | null
          health_consent_at?: string | null
          id?: string | null
          invitation_code?: string | null
          last_seen?: string | null
          name?: string | null
          nutri_id?: string | null
          nutri_name?: string | null
          phone?: string | null
          prefered_language?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_nutritionist_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "client_nutritionist_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      client_race_plans: {
        Row: {
          client_id: string
          distance_km: number
          id: number
          intakes: Json | null
          landmarks: Json | null
          name: string
          nutri_id: string
          race_date: string
          steps: Json | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          distance_km?: number | null
          id?: number | null
          intakes?: never
          landmarks?: never
          name?: string | null
          nutri_id?: string | null
          race_date?: string | null
          steps?: never
        }
        Update: {
          client_id?: string | null
          distance_km?: number | null
          id?: number | null
          intakes?: never
          landmarks?: never
          name?: string | null
          nutri_id?: string | null
          race_date?: string | null
          steps?: never
        }
        Relationships: [
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "races_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "races_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      client_races: {
        Row: {
          client_id: string
          created_at: string
          distance_km: number
          id: number
          image_path: string | null
          name: string
          nutri_id: string
          nutri_name: string
          race_date: string
          total_hc: number | null
          total_kcal: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "races_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "races_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      client_themes: {
        Row: {
          created_at: string
          id: number
          nutri_id: string
          start_date: string
          theme_id: number | null
          theme_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: number | null
          nutri_id?: string | null
          start_date?: string | null
          theme_id?: number | null
          theme_name?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: number | null
          nutri_id?: string | null
          start_date?: string | null
          theme_id?: number | null
          theme_name?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_themes_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_themes_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_themes_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_themes_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "client_themes_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_themes_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "nutri_appointment_themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_themes_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "nutri_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      client_videos: {
        Row: {
          description: string
          id: number
          name: string
          nutri_id: string
          nutri_name: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "nutri_videos_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "nutri_videos_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_appointment_documents: {
        Row: {
          appointment_id: number
          created_at: string
          document_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: number | null
          created_at?: string | null
          document_id?: string | null
        }
        Update: {
          appointment_id?: number | null
          created_at?: string | null
          document_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "nutri_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "user_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "client_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutri_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutritionist_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_appointment_themes: {
        Row: {
          created_at: string
          id: number
          is_deleted: boolean
          name: string
          nutri_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: number | null
          is_deleted?: boolean | null
          name?: string | null
          nutri_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: number | null
          is_deleted?: boolean | null
          name?: string | null
          nutri_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "themes_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "themes_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_appointments: {
        Row: {
          created_at: string
          description: string | null
          id: number
          nutri_id: string
          scheduled_on: string | null
          start_time: string | null
          status: string
          user_id: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: number | null
          nutri_id?: string | null
          scheduled_on?: string | null
          start_time?: string | null
          status?: string | null
          user_id?: string | null
          video_url?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: number | null
          nutri_id?: string | null
          scheduled_on?: string | null
          start_time?: string | null
          status?: string | null
          user_id?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "appointments_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "appointments_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_client_notes: {
        Row: {
          appointment_id: number | null
          client_id: string
          created_at: string
          id: number
          note: string
          nutri_id: string
          priority: number
          scheduled_date: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          appointment_id?: number | null
          client_id?: string | null
          created_at?: string | null
          id?: number | null
          note?: string | null
          nutri_id?: string | null
          priority?: number | null
          scheduled_date?: string | null
          status?: string | null
        }
        Update: {
          appointment_id?: number | null
          client_id?: string | null
          created_at?: string | null
          id?: number | null
          note?: string | null
          nutri_id?: string | null
          priority?: number | null
          scheduled_date?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notes_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "nutri_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "user_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "notes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "notes_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_client_races: {
        Row: {
          client_id: string
          client_language: string
          client_name: string
          created_at: string
          distance_km: number
          gpx_path: string | null
          id: number
          image_path: string | null
          name: string
          nutri_id: string
          race_date: string
          total_hc: number | null
          total_kcal: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "races_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "races_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_client_themes: {
        Row: {
          client_id: string
          created_at: string
          id: number
          nutri_id: string
          start_date: string
          theme_id: number | null
          theme_name: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string | null
          id?: number | null
          nutri_id?: string | null
          start_date?: string | null
          theme_id?: number | null
          theme_name?: string | null
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          id?: number | null
          nutri_id?: string | null
          start_date?: string | null
          theme_id?: number | null
          theme_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_themes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_themes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_themes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_themes_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "client_themes_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_themes_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "nutri_appointment_themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_themes_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "nutri_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_clients: {
        Row: {
          accepted_at: string | null
          birth_date: string | null
          created_at: string
          email: string
          gender: string
          goal: string
          id: string
          last_seen: string | null
          name: string
          nutri_id: string
          phone: string
          prefered_language: string
          updated_at: string
        }
        ComputedFields: never
        Update: {
          accepted_at?: string | null
          birth_date?: string | null
          created_at?: string | null
          email?: string | null
          gender?: string | null
          goal?: string | null
          id?: string | null
          last_seen?: string | null
          name?: string | null
          nutri_id?: string | null
          phone?: string | null
          prefered_language?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_nutritionist_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "client_nutritionist_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_documents: {
        Row: {
          created_at: string
          document_type: string
          extension: string | null
          id: string
          mime_type: string
          name: string
          nutri_id: string
          path: string | null
          size_bytes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          document_type?: string | null
          extension?: string | null
          id?: string | null
          mime_type?: string | null
          name?: string | null
          nutri_id?: string | null
          path?: string | null
          size_bytes?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          document_type?: string | null
          extension?: string | null
          id?: string | null
          mime_type?: string | null
          name?: string | null
          nutri_id?: string | null
          path?: string | null
          size_bytes?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nutri_documents_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "nutri_documents_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_invitations: {
        Row: {
          client_id: string
          created_at: string
          expires_at: string
          message: string
          nutri_id: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string | null
          expires_at?: string | null
          message?: string | null
          nutri_id?: string | null
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          expires_at?: string | null
          message?: string | null
          nutri_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_invitation_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_invitation_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_invitation_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_invitation_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "client_invitation_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_predefined_days: {
        Row: {
          client_id: string | null
          comment: string
          id: number
          name: string
          nutri_id: string
          training_hc: number[]
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          comment?: string | null
          id?: number | null
          name?: string | null
          nutri_id?: string | null
          training_hc?: number[] | null
        }
        Update: {
          client_id?: string | null
          comment?: string | null
          id?: number | null
          name?: string | null
          nutri_id?: string | null
          training_hc?: number[] | null
        }
        Relationships: [
          {
            foreignKeyName: "nutri_predefined_day_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "nutri_predefined_day_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_predefined_day_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_predefined_day_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "nutri_predefined_day_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_predefined_meals: {
        Row: {
          day_id: number
          meal_id: number
          type_id: number
        }
        ComputedFields: never
        Insert: {
          day_id?: number | null
          meal_id?: number | null
          type_id?: number | null
        }
        Update: {
          day_id?: number | null
          meal_id?: number | null
          type_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "nutri_predefined_meal_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "nutri_predefined_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_predefined_meal_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "catalog_meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_predefined_meal_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "recipe_type"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_profile: {
        Row: {
          created_at: string
          id: string
          language_code: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          language_code?: string | null
          name?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          language_code?: string | null
          name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      nutri_race_foods: {
        Row: {
          caffeine_amount: number | null
          created_at: string
          hc_amount: number | null
          id: number
          image_path: string | null
          is_deleted: boolean
          liquid_amount: number | null
          name: string
          nutri_id: string
          sodium_amount: number | null
        }
        ComputedFields: never
        Insert: {
          caffeine_amount?: number | null
          created_at?: string | null
          hc_amount?: number | null
          id?: number | null
          image_path?: string | null
          is_deleted?: boolean | null
          liquid_amount?: number | null
          name?: string | null
          nutri_id?: string | null
          sodium_amount?: number | null
        }
        Update: {
          caffeine_amount?: number | null
          created_at?: string | null
          hc_amount?: number | null
          id?: number | null
          image_path?: string | null
          is_deleted?: boolean | null
          liquid_amount?: number | null
          name?: string | null
          nutri_id?: string | null
          sodium_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "nutri_ingredients_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "nutri_ingredients_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_race_ingredients: {
        Row: {
          caffeine_amount: number | null
          created_at: string
          hc_amount: number | null
          id: number
          is_deleted: boolean
          liquid_amount: number | null
          name: string
          nutri_id: string
          sodium_amount: number | null
        }
        ComputedFields: never
        Insert: {
          caffeine_amount?: number | null
          created_at?: string | null
          hc_amount?: number | null
          id?: number | null
          is_deleted?: boolean | null
          liquid_amount?: number | null
          name?: string | null
          nutri_id?: string | null
          sodium_amount?: number | null
        }
        Update: {
          caffeine_amount?: number | null
          created_at?: string | null
          hc_amount?: number | null
          id?: number | null
          is_deleted?: boolean | null
          liquid_amount?: number | null
          name?: string | null
          nutri_id?: string | null
          sodium_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "nutri_ingredients_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "nutri_ingredients_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_race_plans: {
        Row: {
          client_id: string
          distance_km: number
          gpx_path: string | null
          id: number
          intakes: Json | null
          landmarks: Json | null
          name: string
          nutri_id: string
          race_date: string
          steps: Json | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "races_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "races_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_races: {
        Row: {
          created_at: string
          distance_km: number
          gpx_path: string | null
          id: number
          name: string
          nutri_id: string
          race_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          distance_km?: number | null
          gpx_path?: string | null
          id?: number | null
          name?: string | null
          nutri_id?: string | null
          race_date?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          distance_km?: number | null
          gpx_path?: string | null
          id?: number | null
          name?: string | null
          nutri_id?: string | null
          race_date?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "races_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "races_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "races_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_recipe_ratings: {
        Row: {
          nutri_id: string
          rating: number
          recipe_id: number
        }
        ComputedFields: never
        Insert: {
          nutri_id?: string | null
          rating?: number | null
          recipe_id?: number | null
        }
        Update: {
          nutri_id?: string | null
          rating?: number | null
          recipe_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "nutri_recipe_ratings_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "nutri_recipe_ratings_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_recipe_ratings_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_recipe_ratings_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "user_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_theme_points: {
        Row: {
          document_id: string | null
          group_name: string | null
          id: number
          in_days: number
          point: string
          theme_id: number
        }
        ComputedFields: never
        Insert: {
          document_id?: string | null
          group_name?: string | null
          id?: number | null
          in_days?: number | null
          point?: string | null
          theme_id?: number | null
        }
        Update: {
          document_id?: string | null
          group_name?: string | null
          id?: number | null
          in_days?: number | null
          point?: string | null
          theme_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "theme_points_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "client_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "theme_points_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutri_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "theme_points_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutritionist_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "theme_points_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "nutri_appointment_themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "theme_points_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "nutri_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_themes: {
        Row: {
          created_at: string
          id: number
          is_deleted: boolean
          name: string
          nutri_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: number | null
          is_deleted?: boolean | null
          name?: string | null
          nutri_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: number | null
          is_deleted?: boolean | null
          name?: string | null
          nutri_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "themes_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "themes_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_videos: {
        Row: {
          description: string
          id: number
          name: string
          nutri_id: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: number | null
          name?: string | null
          nutri_id?: string | null
          updated_at?: string | null
          url?: string | null
        }
        Update: {
          description?: string | null
          id?: number | null
          name?: string | null
          nutri_id?: string | null
          updated_at?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nutri_videos_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "nutri_videos_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      nutritionist_documents: {
        Row: {
          created_at: string
          document_type: string
          extension: string | null
          id: string
          mime_type: string
          name: string
          nutri_id: string
          size_bytes: number
          updated_at: string
          nutritionist_document_path: string | null
        }
        ComputedFields: "nutritionist_document_path"
        Insert: {
          created_at?: string | null
          document_type?: string | null
          extension?: string | null
          id?: string | null
          mime_type?: string | null
          name?: string | null
          nutri_id?: string | null
          size_bytes?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          document_type?: string | null
          extension?: string | null
          id?: string | null
          mime_type?: string | null
          name?: string | null
          nutri_id?: string | null
          size_bytes?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nutri_documents_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "nutri_documents_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      race_ingredients: {
        Row: {
          amount: number
          id: number
          ingredient_id: number
          km: number
          km_span: number | null
          race_id: number
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          id?: number | null
          ingredient_id?: number | null
          km?: number | null
          km_span?: number | null
          race_id?: number | null
        }
        Update: {
          amount?: number | null
          id?: number | null
          ingredient_id?: number | null
          km?: number | null
          km_span?: number | null
          race_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "intakes_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "nutri_race_foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intakes_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "nutri_race_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intakes_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "client_race_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intakes_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "client_races"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intakes_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "nutri_client_races"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intakes_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "nutri_race_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intakes_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "nutri_races"
            referencedColumns: ["id"]
          },
        ]
      }
      race_landmarks: {
        Row: {
          id: number
          km: number
          landmark_id: number
          name: string
          race_id: number
        }
        ComputedFields: never
        Insert: {
          id?: number | null
          km?: number | null
          landmark_id?: number | null
          name?: string | null
          race_id?: number | null
        }
        Update: {
          id?: number | null
          km?: number | null
          landmark_id?: number | null
          name?: string | null
          race_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "landmarks_landmark_id_fkey"
            columns: ["landmark_id"]
            isOneToOne: false
            referencedRelation: "all_race_landmarks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landmarks_landmark_id_fkey"
            columns: ["landmark_id"]
            isOneToOne: false
            referencedRelation: "catalog_race_landmarks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landmarks_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "client_race_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landmarks_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "client_races"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landmarks_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "nutri_client_races"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landmarks_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "nutri_race_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landmarks_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "nutri_races"
            referencedColumns: ["id"]
          },
        ]
      }
      race_steps: {
        Row: {
          aprox_time_start: string | null
          elevation_gain: number | null
          elevation_loss: number | null
          km_start: number
          max_altitude: number | null
          max_altitude_at: number | null
          min_altitude: number | null
          min_altitude_at: number | null
          race_id: number
        }
        ComputedFields: never
        Insert: {
          aprox_time_start?: string | null
          elevation_gain?: number | null
          elevation_loss?: number | null
          km_start?: number | null
          max_altitude?: number | null
          max_altitude_at?: number | null
          min_altitude?: number | null
          min_altitude_at?: number | null
          race_id?: number | null
        }
        Update: {
          aprox_time_start?: string | null
          elevation_gain?: number | null
          elevation_loss?: number | null
          km_start?: number | null
          max_altitude?: number | null
          max_altitude_at?: number | null
          min_altitude?: number | null
          min_altitude_at?: number | null
          race_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "steps_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "client_race_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "steps_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "client_races"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "steps_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "nutri_client_races"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "steps_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "nutri_race_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "steps_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "nutri_races"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_editors: {
        Row: {
          comment: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string | null
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_appointment_client_points: {
        Row: {
          appointment_id: number | null
          client_id: string
          created_at: string
          id: number
          nutri_id: string
          point: string
          position: number
          treated_at: string | null
        }
        ComputedFields: never
        Insert: {
          appointment_id?: number | null
          client_id?: string | null
          created_at?: string | null
          id?: number | null
          nutri_id?: string | null
          point?: string | null
          position?: number | null
          treated_at?: string | null
        }
        Update: {
          appointment_id?: number | null
          client_id?: string | null
          created_at?: string | null
          id?: number | null
          nutri_id?: string | null
          point?: string | null
          position?: number | null
          treated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_points_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "nutri_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_points_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "user_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_points_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_points_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_points_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_points_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "client_points_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      user_appointment_documents: {
        Row: {
          appointment_id: number
          created_at: string
          document_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: number | null
          created_at?: string | null
          document_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "nutri_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "user_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "client_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutri_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutritionist_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      user_appointment_nutri_points: {
        Row: {
          appointment_id: number
          client_theme_id: number | null
          document_id: string | null
          group_name: string | null
          id: number
          point: string
          position: number
          theme_name: string | null
          theme_point_id: number | null
          treated_at: string | null
        }
        ComputedFields: never
        Insert: {
          appointment_id?: number | null
          client_theme_id?: number | null
          document_id?: string | null
          group_name?: string | null
          id?: number | null
          point?: string | null
          position?: number | null
          theme_name?: string | null
          theme_point_id?: number | null
          treated_at?: string | null
        }
        Update: {
          appointment_id?: number | null
          client_theme_id?: number | null
          document_id?: string | null
          group_name?: string | null
          id?: number | null
          point?: string | null
          position?: number | null
          theme_name?: string | null
          theme_point_id?: number | null
          treated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nutri_points_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "nutri_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_points_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "user_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_points_client_theme_id_fkey"
            columns: ["client_theme_id"]
            isOneToOne: false
            referencedRelation: "client_themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_points_client_theme_id_fkey"
            columns: ["client_theme_id"]
            isOneToOne: false
            referencedRelation: "nutri_client_themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_points_theme_point_id_fkey"
            columns: ["theme_point_id"]
            isOneToOne: false
            referencedRelation: "appointment_theme_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_points_theme_point_id_fkey"
            columns: ["theme_point_id"]
            isOneToOne: false
            referencedRelation: "nutri_theme_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "theme_points_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "client_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "theme_points_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutri_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "theme_points_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutritionist_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      user_appointment_points: {
        Row: {
          appointment_id: number | null
          created_at: string
          id: number
          nutri_id: string
          point: string
          position: number
          treated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: number | null
          created_at?: string | null
          id?: number | null
          nutri_id?: string | null
          point?: string | null
          position?: number | null
          treated_at?: string | null
          user_id?: string | null
        }
        Update: {
          appointment_id?: number | null
          created_at?: string | null
          id?: number | null
          nutri_id?: string | null
          point?: string | null
          position?: number | null
          treated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_points_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "nutri_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_points_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "user_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_points_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_points_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_points_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_points_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "client_points_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      user_appointments: {
        Row: {
          client_id: string
          created_at: string
          description: string | null
          id: number
          nutri_id: string
          nutri_name: string
          scheduled_on: string | null
          start_time: string | null
          status: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: number | null
          nutri_id?: string | null
          nutri_name?: string | null
          scheduled_on?: string | null
          start_time?: string | null
          status?: string | null
          video_url?: string | null
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: number | null
          nutri_id?: string | null
          nutri_name?: string | null
          scheduled_on?: string | null
          start_time?: string | null
          status?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "appointments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "appointments_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      user_client_recipes: {
        Row: {
          client_id: string
          is_in_diet: boolean | null
          rating: number | null
          recipe_id: number
          score: number | null
          times_used: number | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          is_in_diet?: boolean | null
          rating?: number | null
          recipe_id?: number | null
          score?: number | null
          times_used?: number | null
        }
        Update: {
          client_id?: string | null
          is_in_diet?: boolean | null
          rating?: number | null
          recipe_id?: number | null
          score?: number | null
          times_used?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_recipes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_recipes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_recipes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_recipes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_recipes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "user_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_ingredient_tags: {
        Row: {
          client_id: string
          tag_id: number
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          tag_id?: number | null
        }
        Update: {
          client_id?: string | null
          tag_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_ingredient_tags_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_ingredient_tags_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_ingredient_tags_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_ingredient_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredient_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      user_invitation: {
        Row: {
          client_id: string
          created_at: string
          expires_at: string
          message: string
          nutri_id: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string | null
          expires_at?: string | null
          message?: string | null
          nutri_id?: string | null
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          expires_at?: string | null
          message?: string | null
          nutri_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_invitation_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_invitation_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_invitation_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_invitation_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "client_invitation_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      user_measurements: {
        Row: {
          allow_client: boolean
          client_id: string
          date: string
          description: Json | null
          imageUrl: string | null
          measure_id: number
          name: Json | null
          units: Json | null
          value: number
        }
        ComputedFields: never
        Insert: {
          allow_client?: boolean | null
          client_id?: string | null
          date?: string | null
          description?: Json | null
          imageUrl?: string | null
          measure_id?: number | null
          name?: Json | null
          units?: Json | null
          value?: number | null
        }
        Update: {
          allow_client?: boolean | null
          client_id?: string | null
          date?: string | null
          description?: Json | null
          imageUrl?: string | null
          measure_id?: number | null
          name?: Json | null
          units?: Json | null
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_measures_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_measures_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_measures_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_measures_measure_id_fkey"
            columns: ["measure_id"]
            isOneToOne: false
            referencedRelation: "all_measures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_measures_measure_id_fkey"
            columns: ["measure_id"]
            isOneToOne: false
            referencedRelation: "catalog_measurements"
            referencedColumns: ["id"]
          },
        ]
      }
      user_measures: {
        Row: {
          date: string
          measure_id: number
          user_id: string
          value: number
        }
        ComputedFields: never
        Insert: {
          date?: string | null
          measure_id?: number | null
          user_id?: string | null
          value?: number | null
        }
        Update: {
          date?: string | null
          measure_id?: number | null
          user_id?: string | null
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_measures_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_measures_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_measures_client_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_measures_measure_id_fkey"
            columns: ["measure_id"]
            isOneToOne: false
            referencedRelation: "all_measures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_measures_measure_id_fkey"
            columns: ["measure_id"]
            isOneToOne: false
            referencedRelation: "catalog_measurements"
            referencedColumns: ["id"]
          },
        ]
      }
      user_planning_days: {
        Row: {
          client_id: string
          comment: string
          custom_url: string | null
          date: string
          document_id: string | null
          event: string
          training_hc: number[]
          training_kcal: number
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          comment?: string | null
          custom_url?: string | null
          date?: string | null
          document_id?: string | null
          event?: string | null
          training_hc?: number[] | null
          training_kcal?: number | null
        }
        Update: {
          client_id?: string | null
          comment?: string | null
          custom_url?: string | null
          date?: string | null
          document_id?: string | null
          event?: string | null
          training_hc?: number[] | null
          training_kcal?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_day_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_day_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_day_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_day_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "client_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_day_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutri_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_day_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "nutritionist_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      user_planning_meal_ingredients: {
        Row: {
          amount: number
          client_id: string
          cooking_method_id: number
          date: string
          ingredient_id: number
          meal_id: number
          recipe_id: number | null
          unit_id: number
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          client_id?: string | null
          cooking_method_id?: number | null
          date?: string | null
          ingredient_id?: number | null
          meal_id?: number | null
          recipe_id?: number | null
          unit_id?: number | null
        }
        Update: {
          amount?: number | null
          client_id?: string | null
          cooking_method_id?: number | null
          date?: string | null
          ingredient_id?: number | null
          meal_id?: number | null
          recipe_id?: number | null
          unit_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_meal_ingredients_client_id_date_meal_id_fkey"
            columns: ["client_id", "date", "meal_id"]
            isOneToOne: false
            referencedRelation: "user_planning_meals"
            referencedColumns: ["client_id", "date", "meal_id"]
          },
          {
            foreignKeyName: "client_meal_ingredients_cooking_method_id_fkey"
            columns: ["cooking_method_id"]
            isOneToOne: false
            referencedRelation: "catalog_cooking_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_meal_ingredients_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_meal_ingredients_ingredient_id_unit_id_fkey"
            columns: ["ingredient_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredient_units"
            referencedColumns: ["ingredient_id", "unit_id"]
          },
          {
            foreignKeyName: "client_meal_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_meal_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "user_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_planning_meals: {
        Row: {
          client_id: string
          date: string
          is_fixed_recipe: boolean
          meal_id: number
          recipe_comment: string | null
          recipe_id: number | null
          type_id: number
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          date?: string | null
          is_fixed_recipe?: boolean | null
          meal_id?: number | null
          recipe_comment?: string | null
          recipe_id?: number | null
          type_id?: number | null
        }
        Update: {
          client_id?: string | null
          date?: string | null
          is_fixed_recipe?: boolean | null
          meal_id?: number | null
          recipe_comment?: string | null
          recipe_id?: number | null
          type_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_meal_client_id_date_fkey"
            columns: ["client_id", "date"]
            isOneToOne: false
            referencedRelation: "user_planning_days"
            referencedColumns: ["client_id", "date"]
          },
          {
            foreignKeyName: "client_meal_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "catalog_meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_meal_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "recipe_type"
            referencedColumns: ["id"]
          },
        ]
      }
      user_recipe_ingredients: {
        Row: {
          amount: number
          comment: Json | null
          cooking_method_id: number
          ingredient_id: number
          recipe_id: number
          scale_factor: number | null
          unit_id: number
          weight_factor: number | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          comment?: Json | null
          cooking_method_id?: number | null
          ingredient_id?: number | null
          recipe_id?: number | null
          scale_factor?: number | null
          unit_id?: number | null
          weight_factor?: number | null
        }
        Update: {
          amount?: number | null
          comment?: Json | null
          cooking_method_id?: number | null
          ingredient_id?: number | null
          recipe_id?: number | null
          scale_factor?: number | null
          unit_id?: number | null
          weight_factor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "all_recipe_ingredients_cooking_method_id_fkey"
            columns: ["cooking_method_id"]
            isOneToOne: false
            referencedRelation: "catalog_cooking_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_ingredients_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_ingredients_ingredient_id_unit_id_fkey"
            columns: ["ingredient_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredient_units"
            referencedColumns: ["ingredient_id", "unit_id"]
          },
          {
            foreignKeyName: "all_recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "user_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_recipe_tags: {
        Row: {
          client_id: string
          tag_id: number
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          tag_id?: number | null
        }
        Update: {
          client_id?: string | null
          tag_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_recipe_tags_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_recipe_tags_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_recipe_tags_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_recipe_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipe_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      user_recipe_type_ingredients: {
        Row: {
          amount: number | null
          comment: Json | null
          cooking_method_id: number
          grams: number | null
          ingredient_id: number
          recipe_id: number
          scale_factor: number | null
          scaled: boolean | null
          type_id: number
          unit_id: number
          weight_factor: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "all_recipe_ingredients_cooking_method_id_fkey"
            columns: ["cooking_method_id"]
            isOneToOne: false
            referencedRelation: "catalog_cooking_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_ingredients_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_ingredients_ingredient_id_unit_id_fkey"
            columns: ["ingredient_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredient_units"
            referencedColumns: ["ingredient_id", "unit_id"]
          },
          {
            foreignKeyName: "all_recipe_type_scaling_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "recipe_type"
            referencedColumns: ["id"]
          },
        ]
      }
      user_recipes: {
        Row: {
          approved_at: string | null
          description: Json | null
          id: number
          is_global: boolean | null
          name: Json | null
          revised_at: string | null
          url: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          description?: Json | null
          id?: number | null
          is_global?: boolean | null
          name?: Json | null
          revised_at?: string | null
          url?: string | null
          user_id?: string | null
        }
        Update: {
          approved_at?: string | null
          description?: Json | null
          id?: number | null
          is_global?: boolean | null
          name?: Json | null
          revised_at?: string | null
          url?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_invitation: {
        Args: { p_nutri_id: string }
        Returns: {
          birth_date: string | null
          created_at: string
          email: string
          gender: string
          goal: string
          health_consent_at: string | null
          invitation_code: string
          last_seen: string | null
          name: string
          nutri_id: string | null
          phone: string
          prefered_language: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "all_users"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      assign_appointment_theme: {
        Args: { p_start_date: string; p_theme_id: number; p_user_id: string }
        Returns: number
      }
      calculate_macros_for_date_range: {
        Args: { p_end_date: string; p_start_date: string; p_user_id: string }
        Returns: {
          bmr_kcal: number
          date: string
          final_kcal_balance: number
          total_burning_training_kcal: number
          total_burnt_kcal: number
          total_eating_fat: number
          total_eating_fat_per_kg: number
          total_eating_hc: number
          total_eating_hc_per_kg: number
          total_eating_kcal: number
          total_eating_prot: number
          total_eating_prot_per_kg: number
          total_eating_race_hc: number
          total_eating_race_kcal: number
          total_eating_training_hc: number
          total_intake_kcal: number
          weight_kg: number
        }[]
      }
      calculate_meal_macros_for_date_range: {
        Args: { p_end_date: string; p_start_date: string; p_user_id: string }
        Returns: {
          date: string
          extra_fat: number
          extra_hc: number
          extra_kcal: number
          extra_prot: number
          fat: number
          hc: number
          kcal: number
          meal_id: number
          prot: number
          recipe_id: number
          type_id: number
        }[]
      }
      can_write_custom_recipes_of: {
        Args: { p_owner_id: string }
        Returns: boolean
      }
      can_write_own_custom_recipes: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      check_date_range: {
        Args: { p_end_date: string; p_start_date: string }
        Returns: undefined
      }
      clone_day_planing: {
        Args: { p_from: string; p_to: string; p_user_id: string }
        Returns: undefined
      }
      clone_week_planing: {
        Args: { p_from_monday: string; p_to_monday: string; p_user_id: string }
        Returns: undefined
      }
      copy_planing_meal: {
        Args: {
          p_from_date: string
          p_from_meal: number
          p_to_date: string
          p_to_meal: number
          p_user_id: string
        }
        Returns: undefined
      }
      custom_ingredients_match_type: {
        Args: {
          p_amounts: number[]
          p_ingredient_ids: number[]
          p_type_id: number
        }
        Returns: boolean
      }
      custom_recipe_type_id: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      delete_expired_invitations: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      detach_client: {
        Args: { p_nutri_id: string; p_user_id: string }
        Returns: {
          birth_date: string | null
          created_at: string
          email: string
          gender: string
          goal: string
          health_consent_at: string | null
          invitation_code: string
          last_seen: string | null
          name: string
          nutri_id: string | null
          phone: string
          prefered_language: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "all_users"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      generate_meal_types_for_day: {
        Args: {
          p_changable_meal_ids: number[]
          p_date: string
          p_max_deficit_kcal?: number
          p_new_meal_kcal?: number
          p_new_training_hc?: number[]
          p_new_training_kcal?: number
          p_old_meal_kcal?: number
          p_old_training_hc?: number[]
          p_old_training_kcal?: number
          p_removed_meal_ids?: number[]
          p_seed: number
          p_target_kcal?: number
          p_training_kcal: number
          p_user_id: string
        }
        Returns: {
          date: string
          is_fixed_recipe: boolean
          meal_id: number
          recipe_comment: string | null
          recipe_id: number | null
          type_id: number
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_planing_meal"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_bmr: {
        Args: { end_date: string; start_date: string; user_uuid: string }
        Returns: number
      }
      get_custom_recipes_for_type: {
        Args: {
          p_after_id?: number
          p_page_size?: number
          p_public_recipes?: boolean
          p_search?: string
          p_type_id: number
          p_user_id: string
        }
        Returns: {
          description: string
          id: number
          name: string
          owner_id: string
          type_id: number
        }[]
      }
      get_recipe_alternatives: {
        Args: { p_lang: string; p_recipe_id: number; p_user_id: string }
        Returns: {
          id: number
          name: string
          type_id: number
        }[]
      }
      get_top_recipes_for_type: {
        Args: {
          p_after_id?: number
          p_after_score?: number
          p_lang: string
          p_page_size?: number
          p_search?: string
          p_type_id: number
          p_user_id: string
        }
        Returns: {
          id: number
          name: string
          nutri_rating: number
          score: number
          times_interacted: number
          times_used: number
          type_id: number
          user_rating: number
        }[]
      }
      get_weight: {
        Args: { end_date: string; start_date: string; user_uuid: string }
        Returns: number
      }
      has_active_subscription: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      has_appointment_access: {
        Args: { p_appointment_id: number }
        Returns: boolean
      }
      has_nutri_race_assigned: {
        Args: { p_nutri_id: string }
        Returns: boolean
      }
      has_race_access: { Args: { p_race_id: number }; Returns: boolean }
      invite_client: {
        Args: { p_code: string; p_message: string }
        Returns: string
      }
      is_appointment_editor: {
        Args: { p_appointment_id: number }
        Returns: boolean
      }
      is_nutritionist_document_owner: {
        Args: { p_document_id: string }
        Returns: boolean
      }
      is_race_owner: { Args: { p_race_id: number }; Returns: boolean }
      is_theme_point_document_of_user: {
        Args: { p_document_id: string }
        Returns: boolean
      }
      leave_nutritionist: {
        Args: Record<PropertyKey, never>
        Returns: {
          birth_date: string | null
          created_at: string
          email: string
          gender: string
          goal: string
          health_consent_at: string | null
          invitation_code: string
          last_seen: string | null
          name: string
          nutri_id: string | null
          phone: string
          prefered_language: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "all_users"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      nutri_active_subscriptions: {
        Args: { p_nutri_id: string }
        Returns: {
          created: number
          customer_id: string
          subscription_id: string
        }[]
      }
      nutri_client_themes_assign: {
        Args: { p_client_id: string; p_start_date: string; p_theme_id: number }
        Returns: number
      }
      nutri_has_active_subscription: {
        Args: { p_nutri_id: string }
        Returns: boolean
      }
      nutri_stripe_customer_id: {
        Args: { p_nutri_id: string }
        Returns: string
      }
      nutri_unused_gpx: { Args: { p_paths: string[] }; Returns: string[] }
      nutritionist_document_path: {
        Args: {
          p_doc: Omit<
            Database["public"]["Views"]["nutritionist_documents"]["Row"],
            Database["public"]["Views"]["nutritionist_documents"]["ComputedFields"]
          >
        }
        Returns: string
      }
      pick_recipe: {
        Args: {
          p_date: string
          p_group_ids?: number[]
          p_meal_id: number
          p_type_id: number
          p_user_id: string
        }
        Returns: number
      }
      race_image_race_id: { Args: { p_name: string }; Returns: number }
      recipe_fits_user: {
        Args: { p_recipe_id: number; p_user_id: string }
        Returns: boolean
      }
      recipe_type_matches_macros: {
        Args: { p_fat: number; p_hc: number; p_prot: number; p_type_id: number }
        Returns: boolean
      }
      remove_client: {
        Args: { p_user_id: string }
        Returns: {
          birth_date: string | null
          created_at: string
          email: string
          gender: string
          goal: string
          health_consent_at: string | null
          invitation_code: string
          last_seen: string | null
          name: string
          nutri_id: string | null
          phone: string
          prefered_language: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "all_users"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_race_plan: {
        Args: {
          p_distance_km: number
          p_gpx_path?: string
          p_id?: number
          p_ingredients?: Database["public"]["CompositeTypes"]["race_ingredient_input"][]
          p_landmarks?: Database["public"]["CompositeTypes"]["race_landmark_input"][]
          p_name: string
          p_race_date: string
          p_steps?: Database["public"]["CompositeTypes"]["race_step_input"][]
          p_user_id: string
        }
        Returns: number
      }
      scale_draft_recipe_by_type: {
        Args: { p_ingredients: Json }
        Returns: {
          carbs: number
          fat: number
          fits: boolean
          fits_carbs: boolean
          fits_fat: boolean
          fits_protein: boolean
          ingredients: Json
          kcal: number
          protein: number
          type_id: number
        }[]
      }
      scale_recipe_by_type: {
        Args: { p_recipe_id: number }
        Returns: {
          carbs: number
          fat: number
          fits: boolean
          fits_carbs: boolean
          fits_fat: boolean
          fits_protein: boolean
          ingredients: Json
          kcal: number
          protein: number
          type_id: number
        }[]
      }
      scale_recipe_for_type: {
        Args: { p_recipe_id: number; p_type_id: number }
        Returns: {
          carbs: number
          fat: number
          fits: boolean
          fits_carbs: boolean
          fits_fat: boolean
          fits_protein: boolean
          ingredients: Json
          kcal: number
          protein: number
          type_id: number
        }[]
      }
      scored_search_race_ingredients_for_user: {
        Args: {
          p_caffeine_amount: number
          p_carbs_amount: number
          p_liquid_amount: number
          p_search_text: string
          p_sodium_amount: number
          p_user_id: string
        }
        Returns: {
          caffeine_amount: number
          carbs_amount: number
          id: number
          image_path: string
          liquid_amount: number
          name: string
          score: number
          sodium_amount: number
        }[]
      }
      scored_search_recipe_types_for_client: {
        Args: {
          p_client_id: string
          p_current_date?: string
          p_meal_id?: number
          p_search_text: string
        }
        Returns: {
          comment: string
          fat: number
          hc: number
          id: number
          kcal: number
          name: string
          prot: number
          score: number
        }[]
      }
      scored_search_recipes_for_type: {
        Args: {
          p_after_id?: number
          p_after_score?: number
          p_client_id: string
          p_lang: string
          p_page_size?: number
          p_search?: string
          p_type_id: number
        }
        Returns: {
          id: number
          is_in_diet: boolean
          name: string
          nutri_rating: number
          score: number
          times_used: number
          user_rating: number
        }[]
      }
      search_documents_for_client_by_date_range: {
        Args: { p_end_date: string; p_name?: string; p_start_date: string }
        Returns: {
          date: string
          document: Json
        }[]
      }
      set_planing_meal_recipe: {
        Args: {
          p_date: string
          p_meal_id: number
          p_recipe_id: number
          p_type_id?: number
        }
        Returns: {
          date: string
          is_fixed_recipe: boolean
          meal_id: number
          recipe_comment: string | null
          recipe_id: number | null
          type_id: number
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "user_planing_meal"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_user_food_tags: {
        Args: { p_tag_ids: number[]; p_user_id: string }
        Returns: undefined
      }
      strava_set_training_kcal: {
        Args: { p_client_id: string; p_date: string; p_training_kcal: number }
        Returns: undefined
      }
      stripe_seat_count: { Args: { p_nutri_id: string }; Returns: number }
      unaccent: { Args: { "": string }; Returns: string }
      upsert_custom_recipe: {
        Args: {
          p_description: string
          p_id: number
          p_ingredients: Json
          p_name: string
          p_owner_id: string
          p_public_recipes?: boolean
          p_type_id?: number
        }
        Returns: number
      }
      user_measurements_upsert: {
        Args: {
          p_client_id: string
          p_date: string
          p_measure_id: number
          p_value: number
        }
        Returns: {
          allow_client: boolean
          client_id: string
          date: string
          description: Json | null
          imageUrl: string | null
          measure_id: number
          name: Json | null
          units: Json | null
          value: number
        }
        SetofOptions: {
          from: "*"
          to: "user_measurements"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      user_planning_days_clone: {
        Args: { p_client_id: string; p_from: string; p_to: string }
        Returns: undefined
      }
      user_planning_days_clone_week: {
        Args: {
          p_client_id: string
          p_from_monday: string
          p_to_monday: string
        }
        Returns: undefined
      }
      user_planning_days_macros: {
        Args: { p_client_id: string; p_end_date: string; p_start_date: string }
        Returns: {
          bmr_kcal: number
          date: string
          final_kcal_balance: number
          total_burning_training_kcal: number
          total_burnt_kcal: number
          total_eating_fat: number
          total_eating_fat_per_kg: number
          total_eating_hc: number
          total_eating_hc_per_kg: number
          total_eating_kcal: number
          total_eating_prot: number
          total_eating_prot_per_kg: number
          total_eating_race_hc: number
          total_eating_race_kcal: number
          total_eating_training_hc: number
          total_intake_kcal: number
          weight_kg: number
        }[]
      }
      user_planning_days_upsert: {
        Args: { p_client_id: string; p_date: string; p_values?: Json }
        Returns: {
          client_id: string
          comment: string
          custom_url: string | null
          date: string
          document_id: string | null
          event: string
          training_hc: number[]
          training_kcal: number
        }
        SetofOptions: {
          from: "*"
          to: "user_planning_days"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      user_planning_meals_copy: {
        Args: {
          p_client_id: string
          p_from_date: string
          p_from_meal: number
          p_to_date: string
          p_to_meal: number
        }
        Returns: undefined
      }
      user_planning_meals_generate: {
        Args: {
          p_changable_meal_ids: number[]
          p_client_id: string
          p_date: string
          p_max_deficit_kcal?: number
          p_new_meal_kcal?: number
          p_new_training_hc?: number[]
          p_new_training_kcal?: number
          p_old_meal_kcal?: number
          p_old_training_hc?: number[]
          p_old_training_kcal?: number
          p_removed_meal_ids?: number[]
          p_seed: number
          p_target_kcal?: number
          p_training_kcal: number
        }
        Returns: {
          client_id: string
          date: string
          is_fixed_recipe: boolean
          meal_id: number
          recipe_comment: string | null
          recipe_id: number | null
          type_id: number
        }[]
        SetofOptions: {
          from: "*"
          to: "user_planning_meals"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      user_planning_meals_macros: {
        Args: { p_client_id: string; p_end_date: string; p_start_date: string }
        Returns: {
          date: string
          extra_fat: number
          extra_hc: number
          extra_kcal: number
          extra_prot: number
          fat: number
          hc: number
          kcal: number
          meal_id: number
          prot: number
          recipe_id: number
          type_id: number
        }[]
      }
      user_planning_meals_set_recipe: {
        Args: {
          p_client_id: string
          p_date: string
          p_meal_id: number
          p_recipe_id: number
          p_type_id?: number
        }
        Returns: {
          client_id: string
          date: string
          is_fixed_recipe: boolean
          meal_id: number
          recipe_comment: string | null
          recipe_id: number | null
          type_id: number
        }
        SetofOptions: {
          from: "*"
          to: "user_planning_meals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      user_planning_meals_upsert: {
        Args: { p_client_id: string; p_meals: Json }
        Returns: {
          client_id: string
          date: string
          is_fixed_recipe: boolean
          meal_id: number
          recipe_comment: string | null
          recipe_id: number | null
          type_id: number
        }[]
        SetofOptions: {
          from: "*"
          to: "user_planning_meals"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      user_recipe_alternatives: {
        Args: {
          p_client_id: string
          p_lang: string
          p_recipe_id: number
          p_type_id: number
        }
        Returns: {
          id: number
          name: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      race_ingredient_input: {
        ingredient_id: number | null
        km: number | null
        amount: number | null
        km_span: number | null
      }
      race_landmark_input: {
        landmark_id: number | null
        km: number | null
        name: string | null
      }
      race_step_input: {
        km_start: number | null
        min_altitude: number | null
        min_altitude_at: number | null
        max_altitude: number | null
        max_altitude_at: number | null
        elevation_gain: number | null
        elevation_loss: number | null
        aprox_time_start: string | null
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
