export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }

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
          status: "draft" | "in_review" | "published" | "rejected" | "retired"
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
          status?: "draft" | "in_review" | "published" | "rejected" | "retired"
        }
        Update: {
          comment?: Json | null
          fat?: number
          hc?: number
          id?: number
          kcal?: number
          name?: Json | null
          prot?: number
          status?: "draft" | "in_review" | "published" | "rejected" | "retired"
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
          name: NonNullable<Json>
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
      catalog_brands: {
        Row: {
          id: number
          name: string
          origin: string
        }
        ComputedFields: never
        Insert: {
          id?: number | null
          name?: string | null
          origin?: string | null
        }
        Update: {
          id?: number | null
          name?: string | null
          origin?: string | null
        }
        Relationships: []
      }
      catalog_cooking_methods: {
        Row: {
          id: number
          is_default: boolean | null
          name: NonNullable<Json>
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
      catalog_food_product_markets: {
        Row: {
          barcode: string
          market_id: number
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          market_id?: number | null
        }
        Update: {
          barcode?: string | null
          market_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_markets_barcode_fkey"
            columns: ["barcode"]
            isOneToOne: false
            referencedRelation: "catalog_food_products"
            referencedColumns: ["barcode"]
          },
          {
            foreignKeyName: "product_markets_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "catalog_markets"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_food_product_regions: {
        Row: {
          barcode: string
          region_id: number
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          region_id?: number | null
        }
        Update: {
          barcode?: string | null
          region_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_regions_barcode_fkey"
            columns: ["barcode"]
            isOneToOne: false
            referencedRelation: "catalog_food_products"
            referencedColumns: ["barcode"]
          },
          {
            foreignKeyName: "product_regions_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "catalog_regions"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_food_products: {
        Row: {
          barcode: string
          brand: string | null
          brand_id: number | null
          carbs: number
          created_at: string
          fat: number
          fat_saturated: number | null
          fiber: number | null
          image_front_url: string | null
          kcal: number
          language: string | null
          name: NonNullable<Json>
          nova: number | null
          nutriscore: string | null
          origin: string
          popularity: number
          protein: number
          quantity: string | null
          salt: number | null
          serving_size: string | null
          sugars: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          brand?: string | null
          brand_id?: number | null
          carbs?: number | null
          created_at?: string | null
          fat?: number | null
          fat_saturated?: number | null
          fiber?: number | null
          image_front_url?: string | null
          kcal?: number | null
          language?: string | null
          name?: Json | null
          nova?: number | null
          nutriscore?: string | null
          origin?: string | null
          popularity?: number | null
          protein?: number | null
          quantity?: string | null
          salt?: number | null
          serving_size?: string | null
          sugars?: number | null
          updated_at?: string | null
        }
        Update: {
          barcode?: string | null
          brand?: string | null
          brand_id?: number | null
          carbs?: number | null
          created_at?: string | null
          fat?: number | null
          fat_saturated?: number | null
          fiber?: number | null
          image_front_url?: string | null
          kcal?: number | null
          language?: string | null
          name?: Json | null
          nova?: number | null
          nutriscore?: string | null
          origin?: string | null
          popularity?: number | null
          protein?: number | null
          quantity?: string | null
          salt?: number | null
          serving_size?: string | null
          sugars?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "catalog_brands"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_ingredient_cooking_factors: {
        Row: {
          cooking_method_id: number
          ingredient_id: number
          weight_factor: number | null
        }
        ComputedFields: never
        Insert: {
          cooking_method_id?: number | null
          ingredient_id?: number | null
          weight_factor?: number | null
        }
        Update: {
          cooking_method_id?: number | null
          ingredient_id?: number | null
          weight_factor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "all_ingredient_cooking_factors_cooking_method_id_fkey"
            columns: ["cooking_method_id"]
            isOneToOne: false
            referencedRelation: "catalog_cooking_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_ingredient_cooking_factors_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredients"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_ingredient_markets: {
        Row: {
          ingredient_id: number
          market_id: number
        }
        ComputedFields: never
        Insert: {
          ingredient_id?: number | null
          market_id?: number | null
        }
        Update: {
          ingredient_id?: number | null
          market_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "all_ingredient_markets_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_ingredient_markets_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "catalog_markets"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_ingredient_tag_assignments: {
        Row: {
          ingredient_id: number
          tag_id: number
        }
        ComputedFields: never
        Insert: {
          ingredient_id?: number | null
          tag_id?: number | null
        }
        Update: {
          ingredient_id?: number | null
          tag_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "all_ingredient_tag_assignments_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_ingredient_tag_assignments_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredient_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_ingredient_tags: {
        Row: {
          id: number
          ingredient_description: Json | null
          ingredient_name: NonNullable<Json>
          user_description: Json | null
          user_name: NonNullable<Json>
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
      catalog_ingredient_types: {
        Row: {
          carbs: number | null
          fat: number | null
          ingredient_ids: number[] | null
          ingredients: number
          protein: number | null
        }
        ComputedFields: never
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
          carbs: number
          fat: number
          fat_saturated: number | null
          fiber: number | null
          id: number
          image_path: string | null
          kcal: number
          name: NonNullable<Json>
          protein: number
          salt: number | null
          source_id: number | null
          status: "draft" | "in_review" | "published" | "rejected" | "retired"
          sugars: number | null
          weighing_state_id: number | null
        }
        ComputedFields: never
        Insert: {
          carbs?: number | null
          fat?: number | null
          fat_saturated?: number | null
          fiber?: number | null
          id?: number | null
          image_path?: string | null
          kcal?: number | null
          name?: Json | null
          protein?: number | null
          salt?: number | null
          source_id?: number | null
          status?:
            "draft" | "in_review" | "published" | "rejected" | "retired" | null
          sugars?: number | null
          weighing_state_id?: number | null
        }
        Update: {
          carbs?: number | null
          fat?: number | null
          fat_saturated?: number | null
          fiber?: number | null
          id?: number | null
          image_path?: string | null
          kcal?: number | null
          name?: Json | null
          protein?: number | null
          salt?: number | null
          source_id?: number | null
          status?:
            "draft" | "in_review" | "published" | "rejected" | "retired" | null
          sugars?: number | null
          weighing_state_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "all_ingredients_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "catalog_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_ingredients_weighing_state_id_fkey"
            columns: ["weighing_state_id"]
            isOneToOne: false
            referencedRelation: "catalog_weighing_states"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_market_regions: {
        Row: {
          market_id: number
          region_id: number
        }
        ComputedFields: never
        Insert: {
          market_id?: number | null
          region_id?: number | null
        }
        Update: {
          market_id?: number | null
          region_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "all_market_regions_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "catalog_markets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_market_regions_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "catalog_regions"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_markets: {
        Row: {
          id: number
          name: string | null
          origin: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number | null
          name?: string | null
          origin?: string | null
          url?: string | null
        }
        Update: {
          id?: number | null
          name?: string | null
          origin?: string | null
          url?: string | null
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
      catalog_measurement_ids: {
        Row: {
          activity_factor: number | null
          body_fat: number | null
          compliance: number | null
          height: number | null
          hunger_level: number | null
          muscle_mass: number | null
          post_meal_satisfaction: number | null
          weight: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      catalog_measurements: {
        Row: {
          allow_client: boolean
          description: Json | null
          id: number
          imageUrl: string | null
          name: NonNullable<Json>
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
      catalog_recipe_draft_ingredients: {
        Row: {
          amount: number
          comment: Json | null
          cooking_method_id: number
          ingredient_id: number
          max_grams: number | null
          min_grams: number | null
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
          max_grams?: number | null
          min_grams?: number | null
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
          max_grams?: number | null
          min_grams?: number | null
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
            referencedRelation: "catalog_recipe_drafts"
            referencedColumns: ["id"]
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
      catalog_recipe_drafts: {
        Row: {
          description: Json | null
          id: number
          name: NonNullable<Json>
          revised_at: string | null
          status: "draft" | "in_review" | "published" | "rejected" | "retired"
          url: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          description?: Json | null
          id?: number | null
          name?: Json | null
          revised_at?: string | null
          status?:
            "draft" | "in_review" | "published" | "rejected" | "retired" | null
          url?: string | null
          user_id?: string | null
        }
        Update: {
          description?: Json | null
          id?: number | null
          name?: Json | null
          revised_at?: string | null
          status?:
            "draft" | "in_review" | "published" | "rejected" | "retired" | null
          url?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      catalog_recipe_group_members: {
        Row: {
          group_id: number
          recipe_id: number
        }
        ComputedFields: never
        Insert: {
          group_id?: number | null
          recipe_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "all_recipe_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipe_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_group_members_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipe_drafts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_group_members_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_group_members_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "user_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_recipe_groups: {
        Row: {
          default_meal: string | null
          id: number
          name: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          default_meal?: string | null
          id?: number | null
          name?: Json | null
        }
        Update: {
          default_meal?: string | null
          id?: number | null
          name?: Json | null
        }
        Relationships: []
      }
      catalog_recipe_ingredients: {
        Row: {
          amount: number
          comment: Json | null
          cooking_method_id: number
          ingredient_id: number
          max_grams: number | null
          min_grams: number | null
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
          max_grams?: number | null
          min_grams?: number | null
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
          max_grams?: number | null
          min_grams?: number | null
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
            referencedRelation: "catalog_recipe_drafts"
            referencedColumns: ["id"]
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
      catalog_recipe_tag_assignments: {
        Row: {
          recipe_id: number
          tag_id: number
        }
        ComputedFields: never
        Insert: {
          recipe_id?: number | null
          tag_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "all_recipe_tag_assignments_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipe_drafts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_tag_assignments_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_tag_assignments_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "user_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_tag_assignments_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipe_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_recipe_tags: {
        Row: {
          id: number
          recipe_description: Json | null
          recipe_name: NonNullable<Json>
          user_description: Json | null
          user_name: NonNullable<Json>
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
          image_path: string | null
          name: NonNullable<Json>
          revised_at: string | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          description?: Json | null
          id?: number | null
          image_path?: string | null
          name?: Json | null
          revised_at?: string | null
          url?: string | null
        }
        Update: {
          description?: Json | null
          id?: number | null
          image_path?: string | null
          name?: Json | null
          revised_at?: string | null
          url?: string | null
        }
        Relationships: []
      }
      catalog_regions: {
        Row: {
          id: number
          latitude: number | null
          longitude: number | null
          name: NonNullable<Json>
          origin: string
          span: number | null
        }
        ComputedFields: never
        Insert: {
          id?: number | null
          latitude?: number | null
          longitude?: number | null
          name?: Json | null
          origin?: string | null
          span?: number | null
        }
        Update: {
          id?: number | null
          latitude?: number | null
          longitude?: number | null
          name?: Json | null
          origin?: string | null
          span?: number | null
        }
        Relationships: []
      }
      catalog_sources: {
        Row: {
          id: number
          name: string | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number | null
          name?: string | null
          url?: string | null
        }
        Update: {
          id?: number | null
          name?: string | null
          url?: string | null
        }
        Relationships: []
      }
      catalog_units: {
        Row: {
          id: number
          name: NonNullable<Json>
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
      catalog_update_changes: {
        Row: {
          change: NonNullable<Json>
          id: number
          update_id: number
        }
        ComputedFields: never
        Insert: {
          change?: Json | null
          id?: number | null
          update_id?: number | null
        }
        Update: {
          change?: Json | null
          id?: number | null
          update_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "update_changes_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "catalog_updates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "update_changes_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "nutri_updates"
            referencedColumns: ["update_id"]
          },
        ]
      }
      catalog_update_feedback: {
        Row: {
          comment: string | null
          nutri_id: string
          rating: number | null
          seen: boolean
          update_id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          nutri_id?: string | null
          rating?: number | null
          seen?: boolean | null
          update_id?: number | null
          updated_at?: string | null
        }
        Update: {
          comment?: string | null
          nutri_id?: string | null
          rating?: number | null
          seen?: boolean | null
          update_id?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nutri_updates_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "nutri_updates_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutri_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_updates_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "catalog_updates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_updates_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "nutri_updates"
            referencedColumns: ["update_id"]
          },
        ]
      }
      catalog_updates: {
        Row: {
          changes: Json | null
          id: number
          published_at: string
        }
        ComputedFields: never
        Insert: {
          changes?: Json | null
          id?: number | null
          published_at?: string | null
        }
        Update: {
          changes?: Json | null
          id?: number | null
          published_at?: string | null
        }
        Relationships: []
      }
      catalog_weighing_states: {
        Row: {
          id: number
          name: NonNullable<Json>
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
          diet_id: number | null
          email: string
          gender: string
          goal: string
          health_consent_at: string | null
          health_consent_pending: boolean | null
          health_consent_version: number | null
          health_consent_withdrawn_at: string | null
          id: string
          invitation_code: string
          last_seen: string | null
          name: string
          nutri_id: string | null
          nutri_name: string | null
          phone: string
          prefered_language: string
          time_zone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          created_at?: string | null
          diet_id?: number | null
          email?: string | null
          gender?: string | null
          goal?: string | null
          health_consent_at?: string | null
          health_consent_pending?: boolean | null
          health_consent_version?: number | null
          health_consent_withdrawn_at?: string | null
          id?: string | null
          invitation_code?: string | null
          last_seen?: string | null
          name?: string | null
          nutri_id?: string | null
          nutri_name?: string | null
          phone?: string | null
          prefered_language?: string | null
          time_zone?: string | null
          updated_at?: string | null
        }
        Update: {
          birth_date?: string | null
          created_at?: string | null
          diet_id?: number | null
          email?: string | null
          gender?: string | null
          goal?: string | null
          health_consent_at?: string | null
          health_consent_pending?: boolean | null
          health_consent_version?: number | null
          health_consent_withdrawn_at?: string | null
          id?: string | null
          invitation_code?: string | null
          last_seen?: string | null
          name?: string | null
          nutri_id?: string | null
          nutri_name?: string | null
          phone?: string | null
          prefered_language?: string | null
          time_zone?: string | null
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
          {
            foreignKeyName: "clients_diet_id_fkey"
            columns: ["diet_id"]
            isOneToOne: false
            referencedRelation: "nutri_diets"
            referencedColumns: ["id"]
          },
        ]
      }
      client_race_plans: {
        Row: {
          client_id: string
          distance_km: number
          id: number
          intakes: NonNullable<Json>
          landmarks: NonNullable<Json>
          name: string
          nutri_id: string
          race_date: string
          steps: NonNullable<Json>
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
          total_hc: number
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
      ingredient_options: {
        Row: {
          barcode: string
          brand: string | null
          brand_id: number | null
          carbs: number
          fat: number
          first_scan: string | null
          image_front_url: string | null
          ingredient_id: number
          ingredient_name: NonNullable<Json>
          kcal: number
          last_scan: string | null
          num_users: number
          nutriscore: string | null
          product_name: NonNullable<Json>
          product_origin: string
          protein: number
          times_scanned: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "client_ingredient_options_barcode_fkey"
            columns: ["barcode"]
            isOneToOne: false
            referencedRelation: "catalog_food_products"
            referencedColumns: ["barcode"]
          },
          {
            foreignKeyName: "client_ingredient_options_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "catalog_brands"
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
          total_hc: number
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
          diet_id: number | null
          email: string
          gender: string | null
          goal: string | null
          id: string
          is_health_data_hidden: boolean | null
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
          diet_id?: number | null
          email?: string | null
          gender?: string | null
          goal?: string | null
          id?: string | null
          is_health_data_hidden?: boolean | null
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
      nutri_diet_recipes: {
        Row: {
          client_id: string | null
          diet_id: number
          meal_id: number
          recipe_id: number
          revised_at: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          diet_id?: number | null
          meal_id?: number | null
          recipe_id?: number | null
          revised_at?: string | null
        }
        Update: {
          client_id?: string | null
          diet_id?: number | null
          meal_id?: number | null
          recipe_id?: number | null
          revised_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "diet_recipes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "diet_recipes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_recipes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_recipes_diet_id_fkey"
            columns: ["diet_id"]
            isOneToOne: false
            referencedRelation: "nutri_diets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_recipes_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "catalog_meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_recipes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipe_drafts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_recipes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_recipes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "user_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      nutri_diets: {
        Row: {
          created_at: string
          id: number
          name: string | null
          nutri_id: string
          recipes: Json | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: number | null
          name?: string | null
          nutri_id?: string | null
          recipes?: Json | null
        }
        Update: {
          created_at?: string | null
          id?: number | null
          name?: string | null
          nutri_id?: string | null
          recipes?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "diets_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "all_nutritionist"
            referencedColumns: ["nutri_id"]
          },
          {
            foreignKeyName: "diets_nutri_id_fkey"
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
          meal_types: Json | null
          name: string
          nutri_id: string
          training_hc: number[]
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          comment?: string | null
          id?: number | null
          meal_types?: Json | null
          name?: string | null
          nutri_id?: string | null
          training_hc?: number[] | null
        }
        Update: {
          client_id?: string | null
          comment?: string | null
          id?: number | null
          meal_types?: Json | null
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
          processing_agreement_accepted_at: string | null
          processing_agreement_pending: boolean | null
          processing_agreement_version: number | null
          time_zone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          language_code?: string | null
          name?: string | null
          processing_agreement_accepted_at?: string | null
          processing_agreement_pending?: boolean | null
          processing_agreement_version?: number | null
          time_zone?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          language_code?: string | null
          name?: string | null
          processing_agreement_accepted_at?: string | null
          processing_agreement_pending?: boolean | null
          processing_agreement_version?: number | null
          time_zone?: string | null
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
          intakes: NonNullable<Json>
          landmarks: NonNullable<Json>
          name: string
          nutri_id: string
          race_date: string
          steps: NonNullable<Json>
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
            referencedRelation: "catalog_recipe_drafts"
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
      nutri_update_changes: {
        Row: {
          body: string | null
          id: number
          title: string | null
          update_id: number
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "update_changes_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "catalog_updates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "update_changes_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "nutri_updates"
            referencedColumns: ["update_id"]
          },
        ]
      }
      nutri_updates: {
        Row: {
          comment: string | null
          published_at: string
          rating: number | null
          seen: boolean
          update_id: number
        }
        ComputedFields: never
        Update: {
          comment?: string | null
          published_at?: string | null
          rating?: number | null
          seen?: boolean | null
          update_id?: number | null
        }
        Relationships: []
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
          time_zone: string | null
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
          time_zone?: string | null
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
          time_zone?: string | null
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
          rating: number | null
          recipe_id: number
          score: number | null
          times_used: number | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          rating?: number | null
          recipe_id?: number | null
          score?: number | null
          times_used?: number | null
        }
        Update: {
          client_id?: string | null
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
            referencedRelation: "catalog_recipe_drafts"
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
      user_database_editor: {
        Row: {
          id: string
        }
        ComputedFields: never
        Insert: {
          id?: string | null
        }
        Update: {
          id?: string | null
        }
        Relationships: []
      }
      user_diet_recipes: {
        Row: {
          client_id: string | null
          diet_id: number
          meal_id: number
          recipe_id: number
          revised_at: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          diet_id?: number | null
          meal_id?: number | null
          recipe_id?: number | null
          revised_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "diet_recipes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "diet_recipes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_recipes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_recipes_diet_id_fkey"
            columns: ["diet_id"]
            isOneToOne: false
            referencedRelation: "nutri_diets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_recipes_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "catalog_meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_recipes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipe_drafts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_recipes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_recipes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "user_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_ingredient_options: {
        Row: {
          barcode: string
          client_id: string
          ingredient_id: number
          last_scan: string
          scan_count: number
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          client_id?: string | null
          ingredient_id?: number | null
          last_scan?: string | null
          scan_count?: number | null
        }
        Update: {
          barcode?: string | null
          client_id?: string | null
          ingredient_id?: number | null
          last_scan?: string | null
          scan_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_ingredient_options_barcode_fkey"
            columns: ["barcode"]
            isOneToOne: false
            referencedRelation: "catalog_food_products"
            referencedColumns: ["barcode"]
          },
          {
            foreignKeyName: "client_ingredient_options_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_ingredient_options_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_ingredient_options_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_ingredient_options_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredients"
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
      user_markets: {
        Row: {
          client_id: string
          created_at: string
          market_id: number
          name: string | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string | null
          market_id?: number | null
          name?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_markets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "all_users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "client_markets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_markets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "nutri_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_markets_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "catalog_markets"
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
          name: NonNullable<Json>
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
          training_kcal_calculated: number | null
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
          training_kcal_calculated?: number | null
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
          training_kcal_calculated?: number | null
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
      user_planning_meal_changes: {
        Row: {
          client_id: string
          created_at: string
          current_carbs: number
          current_fat: number
          current_protein: number
          date: string
          id: number
          meal_id: number
          reason: string
          reason_id: number
          reason_name: NonNullable<Json>
          target_carbs: number | null
          target_fat: number | null
          target_protein: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "client_meal_changes_client_id_date_meal_id_fkey"
            columns: ["client_id", "date", "meal_id"]
            isOneToOne: false
            referencedRelation: "user_planning_meals"
            referencedColumns: ["client_id", "date", "meal_id"]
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
          original_ingredient_id: number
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
          original_ingredient_id?: number | null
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
          original_ingredient_id?: number | null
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
            foreignKeyName: "client_meal_ingredients_original_ingredient_id_fkey"
            columns: ["original_ingredient_id"]
            isOneToOne: false
            referencedRelation: "catalog_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_meal_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "catalog_recipe_drafts"
            referencedColumns: ["id"]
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
          carbs: number | null
          client_id: string
          date: string
          fat: number | null
          ingredients: Json | null
          is_fixed_recipe: boolean
          kcal: number | null
          meal_id: number
          protein: number | null
          recipe_comment: string | null
          recipe_id: number | null
          type_id: number | null
          meal_type: {
            comment: Json | null
            fat: number
            hc: number
            id: number
            kcal: number
            name: Json | null
            prot: number
            status: "draft" | "in_review" | "published" | "rejected" | "retired"
          } | null
          recipe_type: {
            comment: Json | null
            fat: number
            hc: number
            id: number
            kcal: number
            name: Json | null
            prot: number
            status: "draft" | "in_review" | "published" | "rejected" | "retired"
          } | null
        }
        ComputedFields: "meal_type" | "recipe_type"
        Insert: {
          carbs?: number | null
          client_id?: string | null
          date?: string | null
          fat?: number | null
          ingredients?: Json | null
          is_fixed_recipe?: boolean | null
          kcal?: number | null
          meal_id?: number | null
          protein?: number | null
          recipe_comment?: string | null
          recipe_id?: number | null
          type_id?: number | null
        }
        Update: {
          carbs?: number | null
          client_id?: string | null
          date?: string | null
          fat?: number | null
          ingredients?: Json | null
          is_fixed_recipe?: boolean | null
          kcal?: number | null
          meal_id?: number | null
          protein?: number | null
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
            referencedRelation: "catalog_recipe_drafts"
            referencedColumns: ["id"]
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
          name: NonNullable<Json>
          revised_at: string | null
          status: "draft" | "in_review" | "published" | "rejected" | "retired"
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
          status?:
            "draft" | "in_review" | "published" | "rejected" | "retired" | null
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
          status?:
            "draft" | "in_review" | "published" | "rejected" | "retired" | null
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
      account_files: {
        Args: { p_user_id: string }
        Returns: {
          bucket_id: string
          name: string
        }[]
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
      catalog_ingredients_of_same_type: {
        Args: { p_ingredient_id: number; p_with?: number[] }
        Returns: {
          carbs: number
          fat: number
          fat_saturated: number | null
          fiber: number | null
          id: number
          image_path: string | null
          kcal: number
          name: NonNullable<Json>
          protein: number
          salt: number | null
          source_id: number | null
          status: "draft" | "in_review" | "published" | "rejected" | "retired"
          sugars: number | null
          weighing_state_id: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "catalog_ingredients"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      catalog_measurements_select_activity_factor: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      check_date_range: {
        Args: { p_end_date: string; p_start_date: string }
        Returns: undefined
      }
      client_profile_set_health_consent: {
        Args: { p_accepted: boolean; p_version: number }
        Returns: {
          birth_date: string | null
          created_at: string
          diet_id: number | null
          email: string
          gender: string
          goal: string
          health_consent_at: string | null
          health_consent_pending: boolean | null
          health_consent_version: number | null
          health_consent_withdrawn_at: string | null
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
        SetofOptions: {
          from: "*"
          to: "client_profile"
          isOneToOne: true
          isSetofReturn: false
        }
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
      health_set_training_kcal: {
        Args: { p_date: string; p_training_kcal: number }
        Returns: undefined
      }
      ingredient_transition: {
        Args: {
          p_comment?: string
          p_ingredient_id: number
          p_to: "draft" | "in_review" | "published" | "rejected" | "retired"
        }
        Returns: "draft" | "in_review" | "published" | "rejected" | "retired"
      }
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
      label_scan_reserve: {
        Args: { p_limit?: number; p_user_id: string }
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
      meal_type: {
        Args: { "": Database["public"]["Views"]["user_planning_meals"]["Row"] }
        Returns: {
          error: true
        } & "the function public.meal_type with parameter or with a single unnamed json/jsonb parameter, but no matches were found in the schema cache"
        SetofOptions: {
          from: "user_planning_meals"
          to: "recipe_type"
          isOneToOne: true
          isSetofReturn: true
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
      nutri_clients_export: { Args: { p_client_id: string }; Returns: Json }
      nutri_diets_create_for_client: {
        Args: {
          p_client_id: string
          p_is_for_all: boolean
          p_meal_id: number
          p_name: string
          p_recipe_id: number
        }
        Returns: number
      }
      nutri_has_active_subscription: {
        Args: { p_nutri_id: string }
        Returns: boolean
      }
      nutri_profile_accept_processing_agreement: {
        Args: { p_version: number }
        Returns: {
          created_at: string
          id: string
          language_code: string
          name: string
          processing_agreement_accepted_at: string | null
          processing_agreement_pending: boolean | null
          processing_agreement_version: number | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "nutri_profile"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      nutri_stripe_customer_id: {
        Args: { p_nutri_id: string }
        Returns: string
      }
      nutri_subscription_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          clients: number
          free_clients: number
          plan: string
        }[]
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
      off_release_write: { Args: { p_id: number }; Returns: undefined }
      off_reserve_write: {
        Args: { p_limit?: number; p_user_id: string }
        Returns: number
      }
      off_save_product: {
        Args: { p_product: Json; p_user_id: string }
        Returns: Json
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
      preview_recipe_for_type: {
        Args: {
          p_client_id: string
          p_lang: string
          p_recipe_id: number
          p_type_id: number
        }
        Returns: {
          amount: number
          comment: string
          grams: number
          ingredient_id: number
          is_to_taste: boolean
          name: string
          unit_id: number
        }[]
      }
      preview_recipes_for_macros: {
        Args: {
          p_client_id: string
          p_lang: string
          p_macros: Database["public"]["CompositeTypes"]["macros"]
          p_recipe_ids: number[]
        }
        Returns: {
          amount: number
          comment: string
          grams: number
          ingredient_id: number
          is_to_taste: boolean
          name: string
          recipe_id: number
          unit_id: number
        }[]
      }
      race_image_race_id: { Args: { p_name: string }; Returns: number }
      recipe_fits_user: {
        Args: { p_recipe_id: number; p_user_id: string }
        Returns: boolean
      }
      recipe_transition: {
        Args: {
          p_comment?: string
          p_recipe_id: number
          p_to: "draft" | "in_review" | "published" | "rejected" | "retired"
        }
        Returns: "draft" | "in_review" | "published" | "rejected" | "retired"
      }
      recipe_type: {
        Args: { "": Database["public"]["Views"]["user_planning_meals"]["Row"] }
        Returns: {
          error: true
        } & "the function public.recipe_type with parameter or with a single unnamed json/jsonb parameter, but no matches were found in the schema cache"
        SetofOptions: {
          from: "user_planning_meals"
          to: "recipe_type"
          isOneToOne: true
          isSetofReturn: true
        }
      }
      recipe_type_matches_macros: {
        Args: { p_fat: number; p_hc: number; p_prot: number; p_type_id: number }
        Returns: boolean
      }
      recipe_type_transition: {
        Args: {
          p_comment?: string
          p_to: "draft" | "in_review" | "published" | "rejected" | "retired"
          p_type_id: number
        }
        Returns: "draft" | "in_review" | "published" | "rejected" | "retired"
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
      save_catalog_recipe: {
        Args: {
          p_description: Json
          p_group_ids: number[]
          p_id: number
          p_ingredients: Json
          p_name: Json
          p_tag_ids: number[]
        }
        Returns: number
      }
      save_catalog_recipe_image: {
        Args: { p_recipe_id: number }
        Returns: undefined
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
        Args: {
          p_ingredients: Json
          p_macros?: Database["public"]["CompositeTypes"]["macros"]
        }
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
      scored_search_draft_recipe_ingredients: {
        Args: {
          p_ingredients: Json
          p_lang?: string
          p_limit?: number
          p_macros?: Database["public"]["CompositeTypes"]["macros"]
          p_search?: string
          p_step: string
          p_type_id: number
        }
        Returns: {
          amount: number
          carbs: number
          fat: number
          fits: boolean
          fits_carbs: boolean
          fits_fat: boolean
          fits_protein: boolean
          ingredient_id: number
          protein: number
          score: number
          unit_id: number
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
          diet_fit: boolean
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
          p_after_in_diet?: boolean
          p_after_score?: number
          p_client_id: string
          p_lang?: string
          p_macros?: Database["public"]["CompositeTypes"]["macros"]
          p_meal_id?: number
          p_page_size?: number
          p_search?: string
          p_show_diet?: boolean
          p_show_ezfood?: boolean
          p_show_nutritionist?: boolean
          p_show_own?: boolean
          p_type_id?: number
        }
        Returns: {
          id: number
          in_diet: boolean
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
      stripe_livemode: { Args: Record<PropertyKey, never>; Returns: boolean }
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
      user_export_data: { Args: Record<PropertyKey, never>; Returns: Json }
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
          name: NonNullable<Json>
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
      user_planning_days_apply_preset: {
        Args: { p_client_id: string; p_date: string; p_preset_id: number }
        Returns: undefined
      }
      user_planning_days_clone: {
        Args: { p_client_id: string; p_from: string; p_to: string }
        Returns: undefined
      }
      user_planning_days_clone_many: {
        Args: { p_client_id: string; p_from: string; p_keep?: Json; p_to: string[] }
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
      user_planning_days_clone_weeks: {
        Args: { p_client_id: string; p_from_monday: string; p_keep?: Json; p_to_mondays: string[] }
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
          training_kcal_calculated: number | null
        }
        SetofOptions: {
          from: "*"
          to: "user_planning_days"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      user_planning_meal_ingredients_set_unit: {
        Args: {
          p_client_id: string
          p_date: string
          p_ingredient_id: number
          p_meal_id: number
          p_recipe_id: number
          p_unit_id: number
        }
        Returns: {
          amount: number
          client_id: string
          cooking_method_id: number
          date: string
          ingredient_id: number
          meal_id: number
          original_ingredient_id: number
          recipe_id: number | null
          unit_id: number
        }[]
        SetofOptions: {
          from: "*"
          to: "user_planning_meal_ingredients"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      user_planning_meal_ingredients_swap: {
        Args: {
          p_client_id: string
          p_date: string
          p_ingredient_id: number
          p_meal_id: number
          p_new_ingredient_id: number
          p_recipe_id: number
        }
        Returns: {
          amount: number
          client_id: string
          cooking_method_id: number
          date: string
          ingredient_id: number
          meal_id: number
          original_ingredient_id: number
          recipe_id: number | null
          unit_id: number
        }
        SetofOptions: {
          from: "*"
          to: "user_planning_meal_ingredients"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      user_planning_meals_copy: {
        Args: {
          p_client_id: string
          p_from_date: string
          p_from_meal: number
          p_keep_recipe?: boolean
          p_to_date: string
          p_to_meal: number
        }
        Returns: Json
      }
      user_planning_meals_copy_many: {
        Args: {
          p_client_id: string
          p_from_date: string
          p_from_meal: number
          p_keep_recipe?: boolean
          p_to: Json
        }
        Returns: Json
      }
      user_planning_days_planned: {
        Args: { p_client_id: string; p_end_date: string; p_start_date: string }
        Returns: {
          date: string
        }[]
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
          carbs: number | null
          client_id: string
          date: string
          fat: number | null
          is_fixed_recipe: boolean
          kcal: number | null
          meal_id: number
          protein: number | null
          recipe_comment: string | null
          recipe_id: number | null
          type_id: number | null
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
      user_planning_meals_save_as_recipe: {
        Args: {
          p_client_id: string
          p_date: string
          p_is_for_all?: boolean
          p_meal_id: number
          p_name: string
        }
        Returns: number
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
          carbs: number | null
          client_id: string
          date: string
          fat: number | null
          is_fixed_recipe: boolean
          kcal: number | null
          meal_id: number
          protein: number | null
          recipe_comment: string | null
          recipe_id: number | null
          type_id: number | null
        }
        SetofOptions: {
          from: "*"
          to: "user_planning_meals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      user_planning_meals_undo_copies: {
        Args: { p_client_id: string; p_copies: Json }
        Returns: number
      }
      user_planning_meals_undo_copy: {
        Args: { p_client_id: string; p_copy: Json }
        Returns: undefined
      }
      user_planning_meals_upsert: {
        Args: { p_client_id: string; p_meals: Json }
        Returns: {
          carbs: number | null
          client_id: string
          date: string
          fat: number | null
          is_fixed_recipe: boolean
          kcal: number | null
          meal_id: number
          protein: number | null
          recipe_comment: string | null
          recipe_id: number | null
          type_id: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "user_planning_meals"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      user_planning_meals_usual: {
        Args: { p_client_id: string; p_date: string; p_only_habitual?: boolean }
        Returns: {
          meal_id: number
        }[]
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
      user_scan_product: {
        Args: { p_barcode: string; p_ingredient_id: number }
        Returns: {
          barcode: string
          client_id: string
          ingredient_id: number
          last_scan: string
          scan_count: number
        }
        SetofOptions: {
          from: "*"
          to: "user_ingredient_options"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      macros: {
        carbs: number | null
        protein: number | null
        fat: number | null
      }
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
  public_planning: {
    Tables: {
      all_macro_change_reasons: {
        Row: {
          id: number
          key: string
          name: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id: number
          key: string
          name: NonNullable<Json>
        }
        Update: {
          id?: number
          key?: string
          name?: NonNullable<Json>
        }
        Relationships: []
      }
      all_meals: {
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
          id?: number
          name: NonNullable<Json>
          position?: number
        }
        Update: {
          hour_end?: number | null
          hour_start?: number | null
          id?: number
          name?: NonNullable<Json>
          position?: number
        }
        Relationships: []
      }
      client_day: {
        Row: {
          client_id: string
          comment: string
          custom_url: string | null
          date: string
          document_id: string | null
          event: string
          training_hc: number[]
          training_kcal: number
          training_kcal_calculated: number | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          comment?: string
          custom_url?: string | null
          date: string
          document_id?: string | null
          event?: string
          training_hc?: number[]
          training_kcal?: number
          training_kcal_calculated?: number | null
        }
        Update: {
          client_id?: string
          comment?: string
          custom_url?: string | null
          date?: string
          document_id?: string | null
          event?: string
          training_hc?: number[]
          training_kcal?: number
          training_kcal_calculated?: number | null
        }
        Relationships: []
      }
      client_meal: {
        Row: {
          client_id: string
          date: string
          is_fixed_recipe: boolean
          meal_id: number
          recipe_comment: string | null
          type_id: number
        }
        ComputedFields: never
        Insert: {
          client_id: string
          date: string
          is_fixed_recipe?: boolean
          meal_id: number
          recipe_comment?: string | null
          type_id: number
        }
        Update: {
          client_id?: string
          date?: string
          is_fixed_recipe?: boolean
          meal_id?: number
          recipe_comment?: string | null
          type_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "client_meal_client_id_date_fkey"
            columns: ["client_id", "date"]
            isOneToOne: false
            referencedRelation: "client_day"
            referencedColumns: ["client_id", "date"]
          },
          {
            foreignKeyName: "client_meal_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "all_meals"
            referencedColumns: ["id"]
          },
        ]
      }
      client_meal_changes: {
        Row: {
          client_id: string
          created_at: string
          current_carbs: number
          current_fat: number
          current_protein: number
          date: string
          id: number
          meal_id: number
          reason_id: number
          target_carbs: number | null
          target_fat: number | null
          target_protein: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          current_carbs: number
          current_fat: number
          current_protein: number
          date: string
          id?: never
          meal_id: number
          reason_id: number
          target_carbs?: number | null
          target_fat?: number | null
          target_protein?: number | null
          user_id?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string
          current_carbs?: number
          current_fat?: number
          current_protein?: number
          date?: string
          id?: never
          meal_id?: number
          reason_id?: number
          target_carbs?: number | null
          target_fat?: number | null
          target_protein?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_meal_changes_client_id_date_meal_id_fkey"
            columns: ["client_id", "date", "meal_id"]
            isOneToOne: false
            referencedRelation: "client_meal"
            referencedColumns: ["client_id", "date", "meal_id"]
          },
          {
            foreignKeyName: "client_meal_changes_reason_id_fkey"
            columns: ["reason_id"]
            isOneToOne: false
            referencedRelation: "all_macro_change_reasons"
            referencedColumns: ["id"]
          },
        ]
      }
      client_meal_ingredients: {
        Row: {
          amount: number
          client_id: string
          cooking_method_id: number
          date: string
          ingredient_id: number
          meal_id: number
          original_ingredient_id: number
          recipe_id: number | null
          swapped_at: string | null
          unit_id: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_id: string
          cooking_method_id?: number
          date: string
          ingredient_id: number
          meal_id: number
          original_ingredient_id: number
          recipe_id?: number | null
          swapped_at?: string | null
          unit_id?: number
        }
        Update: {
          amount?: number
          client_id?: string
          cooking_method_id?: number
          date?: string
          ingredient_id?: number
          meal_id?: number
          original_ingredient_id?: number
          recipe_id?: number | null
          swapped_at?: string | null
          unit_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "client_meal_ingredients_client_id_date_meal_id_fkey"
            columns: ["client_id", "date", "meal_id"]
            isOneToOne: false
            referencedRelation: "client_meal"
            referencedColumns: ["client_id", "date", "meal_id"]
          },
        ]
      }
      diet_recipes: {
        Row: {
          client_id: string | null
          diet_id: number
          meal_id: number
          recipe_id: number
          revised_at: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          diet_id: number
          meal_id: number
          recipe_id: number
          revised_at?: string | null
        }
        Update: {
          client_id?: string | null
          diet_id?: number
          meal_id?: number
          recipe_id?: number
          revised_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "diet_recipes_diet_id_fkey"
            columns: ["diet_id"]
            isOneToOne: false
            referencedRelation: "diets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_recipes_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "all_meals"
            referencedColumns: ["id"]
          },
        ]
      }
      diets: {
        Row: {
          created_at: string
          id: number
          name: string | null
          nutri_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          name?: string | null
          nutri_id: string
        }
        Update: {
          created_at?: string
          id?: never
          name?: string | null
          nutri_id?: string
        }
        Relationships: []
      }
      legacy_catalog_recipes: {
        Row: {
          recipe_id: number
        }
        ComputedFields: never
        Insert: {
          recipe_id: number
        }
        Update: {
          recipe_id?: number
        }
        Relationships: []
      }
      nutri_predefined_day: {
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
          comment?: string
          id?: number
          name: string
          nutri_id: string
          training_hc?: number[]
        }
        Update: {
          client_id?: string | null
          comment?: string
          id?: number
          name?: string
          nutri_id?: string
          training_hc?: number[]
        }
        Relationships: []
      }
      nutri_predefined_meal: {
        Row: {
          day_id: number
          meal_id: number
          type_id: number
        }
        ComputedFields: never
        Insert: {
          day_id: number
          meal_id: number
          type_id: number
        }
        Update: {
          day_id?: number
          meal_id?: number
          type_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "nutri_predefined_meal_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "nutri_predefined_day"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_predefined_meal_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "all_meals"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      shared_check_client_reader: {
        Args: { p_client_id: string }
        Returns: undefined
      }
      shared_check_client_recipe: {
        Args: { p_client_id: string; p_rating: number; p_recipe_id: number }
        Returns: undefined
      }
      shared_check_planning_copier: {
        Args: { p_client_id: string }
        Returns: undefined
      }
      shared_closest_type: {
        Args: {
          p_fits?: boolean
          p_macros: Database["public"]["CompositeTypes"]["macros"]
        }
        Returns: number
      }
      shared_copy_legacy_client_recipe: {
        Args: {
          p_client_id: string
          p_rating?: boolean
          p_recipe_id: number
          p_times_used?: boolean
        }
        Returns: undefined
      }
      shared_copy_legacy_meal_ingredients: {
        Args: {
          p_client_id: string
          p_date: string
          p_meal_id: number
          p_recipe_lines?: Database["public_planning"]["Tables"]["client_meal_ingredients"]["Row"][]
          p_type_id?: number
        }
        Returns: undefined
      }
      shared_copy_legacy_nutri_rating: {
        Args: { p_nutri_id: string; p_recipe_id: number }
        Returns: undefined
      }
      shared_copy_meal: {
        Args: {
          p_client_id: string
          p_from_date: string
          p_from_meal: number
          p_reason_id: number
          p_to_date: string
          p_to_meal: number
        }
        Returns: undefined
      }
      shared_day_macros: {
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
      shared_diet_recipes: {
        Args: { p_client_id: string; p_meal_id: number }
        Returns: number[]
      }
      shared_drop_recipe: { Args: { p_recipe_id: number }; Returns: undefined }
      shared_ensure_day: {
        Args: { p_client_id: string; p_date: string }
        Returns: undefined
      }
      shared_is_catalog_recipe: {
        Args: { p_recipe_id: number }
        Returns: boolean
      }
      shared_is_private_recipe: {
        Args: { p_client_id: string; p_recipe_id: number }
        Returns: boolean
      }
      shared_is_recipe_for_client: {
        Args: { p_client_id: string; p_recipe_id: number }
        Returns: boolean
      }
      shared_is_recipe_of_type: {
        Args: { p_client_id: string; p_recipe_id: number; p_type_id: number }
        Returns: boolean
      }
      shared_is_recipe_visible: {
        Args: { p_client_id: string; p_recipe_id: number }
        Returns: boolean
      }
      shared_legacy_meal_ingredients: {
        Args: { p_client_id: string; p_date: string; p_meal_id: number }
        Returns: {
          amount: number
          client_id: string
          date: string
          ingredient_id: number
          meal_id: number
          unit_id: number
        }[]
      }
      shared_legacy_recipe_id: {
        Args: { p_recipe_id: number }
        Returns: number
      }
      shared_lines_sum: {
        Args: {
          p_lines: Database["public_planning"]["Tables"]["client_meal_ingredients"]["Row"][]
          p_only_recipe?: boolean
        }
        Returns: Database["public"]["CompositeTypes"]["macros"]
        SetofOptions: {
          from: "*"
          to: "macros"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      shared_lines_without: {
        Args: {
          p_ingredient_id: number
          p_lines: Database["public_planning"]["Tables"]["client_meal_ingredients"]["Row"][]
          p_recipe_id: number
        }
        Returns: Database["public_planning"]["Tables"]["client_meal_ingredients"]["Row"][]
      }
      shared_meal_lines: {
        Args: {
          p_client_id: string
          p_date: string
          p_extras_only?: boolean
          p_meal_id: number
        }
        Returns: Database["public_planning"]["Tables"]["client_meal_ingredients"]["Row"][]
      }
      shared_meal_macros: {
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
      shared_meal_prescription: {
        Args: { p_client_id: string; p_date: string; p_meal_id: number }
        Returns: Database["public"]["CompositeTypes"]["macros"]
        SetofOptions: {
          from: "*"
          to: "macros"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      shared_meal_recipe: {
        Args: {
          p_chosen: boolean
          p_client_id: string
          p_date: string
          p_is_fixed: boolean
          p_meal_id: number
          p_recipe_id: number
          p_type_id: number
        }
        Returns: number
      }
      shared_pick_recipe: {
        Args: {
          p_client_id: string
          p_date: string
          p_group_ids?: number[]
          p_history_days?: number
          p_ignore_own?: boolean
          p_meal_id: number
          p_type_id: number
        }
        Returns: number
      }
      shared_recipe_fits_meal: {
        Args: {
          p_client_id: string
          p_macros: Database["public"]["CompositeTypes"]["macros"]
          p_recipe_id: number
        }
        Returns: boolean
      }
      shared_recipe_lines: {
        Args: {
          p_client_id: string
          p_date: string
          p_macros: Database["public"]["CompositeTypes"]["macros"]
          p_meal_id: number
          p_recipe_id: number
        }
        Returns: Database["public_planning"]["Tables"]["client_meal_ingredients"]["Row"][]
      }
      shared_recipe_prescribes: {
        Args: {
          p_client_id: string
          p_macros: Database["public"]["CompositeTypes"]["macros"]
          p_recipe_id: number
        }
        Returns: boolean
      }
      shared_recipes_for_type: {
        Args: { p_client_id: string; p_type_id: number }
        Returns: number[]
      }
      shared_repick_client_meals: {
        Args: { p_client_id: string }
        Returns: undefined
      }
      shared_scale_lines: {
        Args: {
          p_fixed: number[]
          p_lines: Database["public_planning"]["Tables"]["client_meal_ingredients"]["Row"][]
          p_macros: Database["public"]["CompositeTypes"]["macros"]
        }
        Returns: Database["public_planning"]["Tables"]["client_meal_ingredients"]["Row"][]
      }
      shared_select_breakfast: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      shared_select_dinner: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      shared_select_lunch: { Args: Record<PropertyKey, never>; Returns: number }
      shared_set_meal_lines: {
        Args: {
          p_client_id: string
          p_date: string
          p_lines: Database["public_planning"]["Tables"]["client_meal_ingredients"]["Row"][]
          p_meal_id: number
          p_prescribes?: boolean
          p_reason_id: number
          p_target?: Database["public"]["CompositeTypes"]["macros"]
          p_type_id?: number
        }
        Returns: undefined
      }
      shared_type_macros: {
        Args: { p_type_id: number }
        Returns: Database["public"]["CompositeTypes"]["macros"]
        SetofOptions: {
          from: "*"
          to: "macros"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      shared_unit_amount: {
        Args: { p_grams: number; p_ingredient_id: number; p_unit_id: number }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public_recipes: {
    Tables: {
      all_cooking_methods: {
        Row: {
          id: number
          name: NonNullable<Json>
          weight_factor: number | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          name: NonNullable<Json>
          weight_factor?: number | null
        }
        Update: {
          id?: number
          name?: NonNullable<Json>
          weight_factor?: number | null
        }
        Relationships: []
      }
      all_ingredient_cooking_factors: {
        Row: {
          cooking_method_id: number
          ingredient_id: number
          weight_factor: number | null
        }
        ComputedFields: never
        Insert: {
          cooking_method_id: number
          ingredient_id: number
          weight_factor?: number | null
        }
        Update: {
          cooking_method_id?: number
          ingredient_id?: number
          weight_factor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "all_ingredient_cooking_factors_cooking_method_id_fkey"
            columns: ["cooking_method_id"]
            isOneToOne: false
            referencedRelation: "all_cooking_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_ingredient_cooking_factors_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "all_ingredients"
            referencedColumns: ["id"]
          },
        ]
      }
      all_ingredient_images: {
        Row: {
          attempts: number
          ingredient_id: number
          requested_at: string | null
          saved_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          ingredient_id: number
          requested_at?: string | null
          saved_at?: string | null
        }
        Update: {
          attempts?: number
          ingredient_id?: number
          requested_at?: string | null
          saved_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "all_ingredient_images_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: true
            referencedRelation: "all_ingredients"
            referencedColumns: ["id"]
          },
        ]
      }
      all_ingredient_markets: {
        Row: {
          ingredient_id: number
          market_id: number
        }
        ComputedFields: never
        Insert: {
          ingredient_id: number
          market_id: number
        }
        Update: {
          ingredient_id?: number
          market_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "all_ingredient_markets_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "all_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_ingredient_markets_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "all_markets"
            referencedColumns: ["id"]
          },
        ]
      }
      all_ingredient_tag_assignments: {
        Row: {
          ingredient_id: number
          tag_id: number
        }
        ComputedFields: never
        Insert: {
          ingredient_id: number
          tag_id: number
        }
        Update: {
          ingredient_id?: number
          tag_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "all_ingredient_tag_assignments_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "all_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_ingredient_tag_assignments_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "all_ingredient_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      all_ingredient_tags: {
        Row: {
          id: number
          ingredient_description: Json | null
          ingredient_name: NonNullable<Json>
          user_description: Json | null
          user_name: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: number
          ingredient_description?: Json | null
          ingredient_name: NonNullable<Json>
          user_description?: Json | null
          user_name: NonNullable<Json>
        }
        Update: {
          id?: number
          ingredient_description?: Json | null
          ingredient_name?: NonNullable<Json>
          user_description?: Json | null
          user_name?: NonNullable<Json>
        }
        Relationships: []
      }
      all_ingredient_units: {
        Row: {
          grams: number | null
          ingredient_id: number
          min_scale: number | null
          unit_id: number
        }
        ComputedFields: never
        Insert: {
          grams?: number | null
          ingredient_id: number
          min_scale?: number | null
          unit_id: number
        }
        Update: {
          grams?: number | null
          ingredient_id?: number
          min_scale?: number | null
          unit_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "all_ingredient_units_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "all_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_ingredient_units_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "all_units"
            referencedColumns: ["id"]
          },
        ]
      }
      all_ingredients: {
        Row: {
          carbs: number
          fat: number
          fat_saturated: number | null
          fiber: number | null
          id: number
          kcal: number
          name: NonNullable<Json>
          protein: number
          salt: number | null
          source_id: number | null
          status: "draft" | "in_review" | "published" | "rejected" | "retired"
          sugars: number | null
          weighing_state_id: number | null
        }
        ComputedFields: never
        Insert: {
          carbs: number
          fat: number
          fat_saturated?: number | null
          fiber?: number | null
          id?: number
          kcal: number
          name: NonNullable<Json>
          protein: number
          salt?: number | null
          source_id?: number | null
          status?: "draft" | "in_review" | "published" | "rejected" | "retired"
          sugars?: number | null
          weighing_state_id?: number | null
        }
        Update: {
          carbs?: number
          fat?: number
          fat_saturated?: number | null
          fiber?: number | null
          id?: number
          kcal?: number
          name?: NonNullable<Json>
          protein?: number
          salt?: number | null
          source_id?: number | null
          status?: "draft" | "in_review" | "published" | "rejected" | "retired"
          sugars?: number | null
          weighing_state_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "all_ingredients_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "all_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_ingredients_weighing_state_id_fkey"
            columns: ["weighing_state_id"]
            isOneToOne: false
            referencedRelation: "all_weighing_states"
            referencedColumns: ["id"]
          },
        ]
      }
      all_market_regions: {
        Row: {
          market_id: number
          region_id: number
        }
        ComputedFields: never
        Insert: {
          market_id: number
          region_id: number
        }
        Update: {
          market_id?: number
          region_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "all_market_regions_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "all_markets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_market_regions_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "all_regions"
            referencedColumns: ["id"]
          },
        ]
      }
      all_markets: {
        Row: {
          id: number
          name: string | null
          origin: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          name?: string | null
          origin?: string
          url?: string | null
        }
        Update: {
          id?: number
          name?: string | null
          origin?: string
          url?: string | null
        }
        Relationships: []
      }
      all_recipe_group_members: {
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
            foreignKeyName: "all_recipe_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "all_recipe_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_group_members_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      all_recipe_groups: {
        Row: {
          default_meal: string | null
          id: number
          name: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          default_meal?: string | null
          id?: number
          name: NonNullable<Json>
        }
        Update: {
          default_meal?: string | null
          id?: number
          name?: NonNullable<Json>
        }
        Relationships: []
      }
      all_recipe_images: {
        Row: {
          attempts: number
          recipe_id: number
          saved_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          recipe_id: number
          saved_at?: string | null
        }
        Update: {
          attempts?: number
          recipe_id?: number
          saved_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "all_recipe_images_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: true
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      all_recipe_ingredients: {
        Row: {
          amount: number
          comment: Json | null
          cooking_method_id: number
          ingredient_id: number
          max_grams: number | null
          min_grams: number | null
          recipe_id: number
          scale_factor: number | null
          unit_id: number
          weight_factor: number | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          comment?: Json | null
          cooking_method_id: number
          ingredient_id: number
          max_grams?: number | null
          min_grams?: number | null
          recipe_id: number
          scale_factor?: number | null
          unit_id: number
          weight_factor?: number | null
        }
        Update: {
          amount?: number
          comment?: Json | null
          cooking_method_id?: number
          ingredient_id?: number
          max_grams?: number | null
          min_grams?: number | null
          recipe_id?: number
          scale_factor?: number | null
          unit_id?: number
          weight_factor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "all_recipe_ingredients_cooking_method_id_fkey"
            columns: ["cooking_method_id"]
            isOneToOne: false
            referencedRelation: "all_cooking_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_ingredients_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "all_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_ingredients_ingredient_id_unit_id_fkey"
            columns: ["ingredient_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "all_ingredient_units"
            referencedColumns: ["ingredient_id", "unit_id"]
          },
          {
            foreignKeyName: "all_recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      all_recipe_macro_facets: {
        Row: {
          center: number
          facet: number
          half_width: number
          nx: number
          ny: number
          nz: number
          recipe_id: number
        }
        ComputedFields: never
        Insert: {
          center: number
          facet: number
          half_width: number
          nx: number
          ny: number
          nz: number
          recipe_id: number
        }
        Update: {
          center?: number
          facet?: number
          half_width?: number
          nx?: number
          ny?: number
          nz?: number
          recipe_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "all_recipe_macro_facets_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      all_recipe_tag_assignments: {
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
            foreignKeyName: "all_recipe_tag_assignments_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_recipe_tag_assignments_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "all_recipe_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      all_recipe_tags: {
        Row: {
          id: number
          recipe_description: Json | null
          recipe_name: NonNullable<Json>
          user_description: Json | null
          user_name: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: number
          recipe_description?: Json | null
          recipe_name: NonNullable<Json>
          user_description?: Json | null
          user_name: NonNullable<Json>
        }
        Update: {
          id?: number
          recipe_description?: Json | null
          recipe_name?: NonNullable<Json>
          user_description?: Json | null
          user_name?: NonNullable<Json>
        }
        Relationships: []
      }
      all_recipe_type_scaling: {
        Row: {
          grams: number
          ingredient_id: number
          recipe_id: number
          type_id: number
        }
        ComputedFields: never
        Insert: {
          grams: number
          ingredient_id: number
          recipe_id: number
          type_id: number
        }
        Update: {
          grams?: number
          ingredient_id?: number
          recipe_id?: number
          type_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "all_recipe_type_scaling_recipe_id_ingredient_id_fkey"
            columns: ["recipe_id", "ingredient_id"]
            isOneToOne: false
            referencedRelation: "all_recipe_ingredients"
            referencedColumns: ["recipe_id", "ingredient_id"]
          },
        ]
      }
      all_recipes: {
        Row: {
          approved_at: string | null
          description: Json | null
          id: number
          is_global: boolean | null
          name: NonNullable<Json>
          revised_at: string | null
          status: "draft" | "in_review" | "published" | "rejected" | "retired"
          url: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          description?: Json | null
          id?: number
          is_global?: boolean | null
          name: NonNullable<Json>
          revised_at?: string | null
          status?: "draft" | "in_review" | "published" | "rejected" | "retired"
          url?: string | null
          user_id?: string | null
        }
        Update: {
          approved_at?: string | null
          description?: Json | null
          id?: number
          is_global?: boolean | null
          name?: NonNullable<Json>
          revised_at?: string | null
          status?: "draft" | "in_review" | "published" | "rejected" | "retired"
          url?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      all_regions: {
        Row: {
          id: number
          latitude: number | null
          longitude: number | null
          name: NonNullable<Json>
          origin: string
          span: number | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          latitude?: number | null
          longitude?: number | null
          name: NonNullable<Json>
          origin?: string
          span?: number | null
        }
        Update: {
          id?: number
          latitude?: number | null
          longitude?: number | null
          name?: NonNullable<Json>
          origin?: string
          span?: number | null
        }
        Relationships: []
      }
      all_sources: {
        Row: {
          id: number
          name: string | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          name?: string | null
          url?: string | null
        }
        Update: {
          id?: number
          name?: string | null
          url?: string | null
        }
        Relationships: []
      }
      all_units: {
        Row: {
          id: number
          name: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: number
          name: NonNullable<Json>
        }
        Update: {
          id?: number
          name?: NonNullable<Json>
        }
        Relationships: []
      }
      all_weighing_states: {
        Row: {
          id: number
          name: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id: number
          name: NonNullable<Json>
        }
        Update: {
          id?: number
          name?: NonNullable<Json>
        }
        Relationships: []
      }
      client_default_units: {
        Row: {
          client_id: string
          position: number | null
          unit_id: number
        }
        ComputedFields: never
        Insert: {
          client_id: string
          position?: number | null
          unit_id: number
        }
        Update: {
          client_id?: string
          position?: number | null
          unit_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "client_default_units_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "all_units"
            referencedColumns: ["id"]
          },
        ]
      }
      client_ingredient_options: {
        Row: {
          barcode: string
          client_id: string
          ingredient_id: number
          last_scan: string
          scan_count: number
        }
        ComputedFields: never
        Insert: {
          barcode: string
          client_id: string
          ingredient_id: number
          last_scan?: string
          scan_count?: number
        }
        Update: {
          barcode?: string
          client_id?: string
          ingredient_id?: number
          last_scan?: string
          scan_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "client_ingredient_options_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "all_ingredients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_ingredient_tags: {
        Row: {
          client_id: string
          tag_id: number
        }
        ComputedFields: never
        Insert: {
          client_id: string
          tag_id: number
        }
        Update: {
          client_id?: string
          tag_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "client_ingredient_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "all_ingredient_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      client_recipe_tags: {
        Row: {
          client_id: string
          tag_id: number
        }
        ComputedFields: never
        Insert: {
          client_id: string
          tag_id: number
        }
        Update: {
          client_id?: string
          tag_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "client_recipe_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "all_recipe_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      client_recipes: {
        Row: {
          client_id: string
          rating: number | null
          recipe_id: number
          score: number | null
          times_used: number | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          rating?: number | null
          recipe_id: number
          score?: number | null
          times_used?: number | null
        }
        Update: {
          client_id?: string
          rating?: number | null
          recipe_id?: number
          score?: number | null
          times_used?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_recipes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_custom_ingredients: {
        Row: {
          ingredient_id: number
          is_copy: boolean
          legacy_id: number
          unit_id: number
        }
        ComputedFields: never
        Insert: {
          ingredient_id: number
          is_copy: boolean
          legacy_id: number
          unit_id: number
        }
        Update: {
          ingredient_id?: number
          is_copy?: boolean
          legacy_id?: number
          unit_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "legacy_custom_ingredients_ingredient_id_unit_id_fkey"
            columns: ["ingredient_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "all_ingredient_units"
            referencedColumns: ["ingredient_id", "unit_id"]
          },
        ]
      }
      legacy_custom_recipes: {
        Row: {
          custom_recipe_id: number
          recipe_id: number
        }
        ComputedFields: never
        Insert: {
          custom_recipe_id: number
          recipe_id: number
        }
        Update: {
          custom_recipe_id?: number
          recipe_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "legacy_custom_recipes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: true
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      merged_recipes: {
        Row: {
          kept_recipe_id: number
          recipe_id: number
        }
        ComputedFields: never
        Insert: {
          kept_recipe_id: number
          recipe_id: number
        }
        Update: {
          kept_recipe_id?: number
          recipe_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "merged_recipes_kept_recipe_id_fkey"
            columns: ["kept_recipe_id"]
            isOneToOne: false
            referencedRelation: "all_recipes"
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
          nutri_id: string
          rating: number
          recipe_id: number
        }
        Update: {
          nutri_id?: string
          rating?: number
          recipe_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "nutri_recipe_ratings_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "all_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      data_ingredient_swaps: {
        Row: {
          client_id: string | null
          count: number | null
          from_ingredient_id: number | null
          to_ingredient_id: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "client_meal_ingredients_ingredient_id_fkey"
            columns: ["to_ingredient_id"]
            isOneToOne: false
            referencedRelation: "all_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_meal_ingredients_original_ingredient_id_fkey"
            columns: ["from_ingredient_id"]
            isOneToOne: false
            referencedRelation: "all_ingredients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      gemini_generate_ingredient_images: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      gemini_generate_recipe_images: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      shared_check_macros: {
        Args: { p: Database["public"]["CompositeTypes"]["macros"] }
        Returns: undefined
      }
      shared_check_recipe_ingredient: {
        Args: {
          p_amount: number
          p_cooking_method_id: number
          p_unit_id: number
        }
        Returns: undefined
      }
      shared_check_recipe_writer: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      shared_copy_legacy_ingredient: {
        Args: {
          p_is_copy?: boolean
          p_legacy_id: number
          p_name?: Json
          p_unit_grams?: number
          p_unit_id?: number
        }
        Returns: number
      }
      shared_copy_legacy_recipe: {
        Args: { p_create?: boolean; p_custom_recipe_id: number }
        Returns: number
      }
      shared_default_weight_factor: {
        Args: { p_cooking_method_id: number; p_ingredient_id: number }
        Returns: number
      }
      shared_is_recipe_of_type: {
        Args: { p_recipe_id: number; p_type_id: number }
        Returns: boolean
      }
      shared_is_recipe_reader: {
        Args: { p_recipe_id: number }
        Returns: boolean
      }
      shared_legacy_unit: {
        Args: { p_units: Json }
        Returns: Record<string, unknown>
      }
      shared_next_ingredient_id: { Args: { p_id: number }; Returns: number }
      shared_next_unit_id: { Args: { p_id: number }; Returns: number }
      shared_recipe_fits_macros: {
        Args: {
          p_macros: Database["public"]["CompositeTypes"]["macros"]
          p_recipe_id: number
        }
        Returns: boolean
      }
      shared_recipe_scale_lines: {
        Args: { p_recipe_id: number }
        Returns: Database["public_recipes"]["CompositeTypes"]["scale_line"][]
      }
      shared_recipes_of_type: { Args: { p_type_id: number }; Returns: number[] }
      shared_refresh_recipe_macro_facets: {
        Args: { p_recipe_id: number }
        Returns: undefined
      }
      shared_refresh_recipe_type_scaling: {
        Args: { p_recipe_id: number; p_type_id?: number }
        Returns: undefined
      }
      shared_release_recipe: { Args: { p_recipe_id: number }; Returns: boolean }
      shared_scale_recipe: {
        Args: {
          p_lines: Database["public_recipes"]["CompositeTypes"]["scale_line"][]
          p_macros?: Database["public"]["CompositeTypes"]["macros"]
          p_search_neighbours?: boolean
          p_type_id?: number
        }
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
      shared_text_all_languages: { Args: { p_text: string }; Returns: Json }
      shared_unit_step: {
        Args: { p_grams: number; p_min_scale: number; p_unit_id: number }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      scale_line: {
        ingredient_id: number | null
        grams: number | null
        scale_factor: number | null
        min_grams: number | null
        max_grams: number | null
        unit_grams: number | null
        unit_step: number | null
      }
    }
  }
  public_users: {
    Tables: {
      all_health_consent_versions: {
        Row: {
          created_at: string
          required_from: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          required_from?: string | null
          version: number
        }
        Update: {
          created_at?: string
          required_from?: string | null
          version?: number
        }
        Relationships: []
      }
      all_measures: {
        Row: {
          allow_client: boolean
          description: Json | null
          id: number
          imageUrl: string | null
          name: NonNullable<Json>
          units: Json | null
        }
        ComputedFields: never
        Insert: {
          allow_client?: boolean
          description?: Json | null
          id?: number
          imageUrl?: string | null
          name: NonNullable<Json>
          units?: Json | null
        }
        Update: {
          allow_client?: boolean
          description?: Json | null
          id?: number
          imageUrl?: string | null
          name?: NonNullable<Json>
          units?: Json | null
        }
        Relationships: []
      }
      all_processing_agreement_versions: {
        Row: {
          created_at: string
          required_from: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          required_from?: string | null
          version: number
        }
        Update: {
          created_at?: string
          required_from?: string | null
          version?: number
        }
        Relationships: []
      }
      all_updates: {
        Row: {
          id: number
          published_at: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          published_at?: string
        }
        Update: {
          id?: never
          published_at?: string
        }
        Relationships: []
      }
      client_health_consents: {
        Row: {
          action: string
          client_id: string
          created_at: string
          id: number
          version: number | null
        }
        ComputedFields: never
        Insert: {
          action: string
          client_id: string
          created_at?: string
          id?: never
          version?: number | null
        }
        Update: {
          action?: string
          client_id?: string
          created_at?: string
          id?: never
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_health_consents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_health_consents_version_fkey"
            columns: ["version"]
            isOneToOne: false
            referencedRelation: "all_health_consent_versions"
            referencedColumns: ["version"]
          },
        ]
      }
      client_invitation: {
        Row: {
          client_id: string
          created_at: string
          expires_at: string
          message: string
          nutri_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          expires_at?: string
          message?: string
          nutri_id?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          expires_at?: string
          message?: string
          nutri_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_invitation_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_invitation_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutritionist"
            referencedColumns: ["id"]
          },
        ]
      }
      client_markets: {
        Row: {
          client_id: string
          created_at: string
          market_id: number
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          market_id: number
        }
        Update: {
          client_id?: string
          created_at?: string
          market_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "client_markets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_measures: {
        Row: {
          client_id: string
          date: string
          measure_id: number
          value: number
        }
        ComputedFields: never
        Insert: {
          client_id: string
          date?: string
          measure_id: number
          value: number
        }
        Update: {
          client_id?: string
          date?: string
          measure_id?: number
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "client_measures_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_measures_measure_id_fkey"
            columns: ["measure_id"]
            isOneToOne: false
            referencedRelation: "all_measures"
            referencedColumns: ["id"]
          },
        ]
      }
      client_nutritionist: {
        Row: {
          accepted_at: string | null
          client_id: string
          created_at: string
          nutri_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          client_id: string
          created_at?: string
          nutri_id: string
        }
        Update: {
          accepted_at?: string | null
          client_id?: string
          created_at?: string
          nutri_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_nutritionist_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_nutritionist_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutritionist"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          birth_date: string | null
          created_at: string
          diet_id: number | null
          email: string
          gender: string
          goal: string
          health_consent_at: string | null
          health_consent_version: number | null
          health_consent_withdrawn_at: string | null
          id: string
          invitation_code: string
          last_seen: string | null
          name: string
          phone: string
          region_id: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          created_at?: string
          diet_id?: number | null
          email?: string
          gender?: string
          goal?: string
          health_consent_at?: string | null
          health_consent_version?: number | null
          health_consent_withdrawn_at?: string | null
          id?: string
          invitation_code?: string
          last_seen?: string | null
          name?: string
          phone?: string
          region_id?: number | null
          updated_at?: string
        }
        Update: {
          birth_date?: string | null
          created_at?: string
          diet_id?: number | null
          email?: string
          gender?: string
          goal?: string
          health_consent_at?: string | null
          health_consent_version?: number | null
          health_consent_withdrawn_at?: string | null
          id?: string
          invitation_code?: string
          last_seen?: string | null
          name?: string
          phone?: string
          region_id?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_health_consent_version_fkey"
            columns: ["health_consent_version"]
            isOneToOne: false
            referencedRelation: "all_health_consent_versions"
            referencedColumns: ["version"]
          },
        ]
      }
      database_editors: {
        Row: {
          comment: string
          created_at: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          comment?: string
          created_at?: string
          id: string
          updated_at?: string
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      label_scans: {
        Row: {
          created_at: string
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          user_id?: string
        }
        Relationships: []
      }
      nutri_processing_agreements: {
        Row: {
          accepted_at: string
          nutri_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          nutri_id: string
          version: number
        }
        Update: {
          accepted_at?: string
          nutri_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "nutri_processing_agreements_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutritionist"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_processing_agreements_version_fkey"
            columns: ["version"]
            isOneToOne: false
            referencedRelation: "all_processing_agreement_versions"
            referencedColumns: ["version"]
          },
        ]
      }
      nutri_updates: {
        Row: {
          comment: string | null
          nutri_id: string
          rating: number | null
          seen: boolean
          update_id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          nutri_id: string
          rating?: number | null
          seen?: boolean
          update_id: number
          updated_at?: string
        }
        Update: {
          comment?: string | null
          nutri_id?: string
          rating?: number | null
          seen?: boolean
          update_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nutri_updates_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutritionist"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutri_updates_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "all_updates"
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
          description?: string
          id?: number
          name: string
          nutri_id?: string
          updated_at?: string
          url: string
        }
        Update: {
          description?: string
          id?: number
          name?: string
          nutri_id?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "nutri_videos_nutri_id_fkey"
            columns: ["nutri_id"]
            isOneToOne: false
            referencedRelation: "nutritionist"
            referencedColumns: ["id"]
          },
        ]
      }
      nutritionist: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          name?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      stripe_seat_sync_queue: {
        Row: {
          attempts: number
          dirty_at: string
          next_attempt_at: string
          nutri_id: string
          request_id: number | null
          taken_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          dirty_at?: string
          next_attempt_at?: string
          nutri_id: string
          request_id?: number | null
          taken_at?: string | null
        }
        Update: {
          attempts?: number
          dirty_at?: string
          next_attempt_at?: string
          nutri_id?: string
          request_id?: number | null
          taken_at?: string | null
        }
        Relationships: []
      }
      stripe_settings: {
        Row: {
          id: boolean
          livemode: boolean
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          livemode?: boolean
        }
        Update: {
          id?: boolean
          livemode?: boolean
        }
        Relationships: []
      }
      update_changes: {
        Row: {
          change: NonNullable<Json>
          id: number
          update_id: number
        }
        ComputedFields: never
        Insert: {
          change: NonNullable<Json>
          id?: never
          update_id: number
        }
        Update: {
          change?: NonNullable<Json>
          id?: never
          update_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "update_changes_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "all_updates"
            referencedColumns: ["id"]
          },
        ]
      }
      user_settings: {
        Row: {
          created_at: string
          language: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          language?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          language?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      legacy_rls_violation: { Args: { p_table: string }; Returns: undefined }
      shared_check_client_writer: {
        Args: { p_client_id: string }
        Returns: undefined
      }
      shared_check_columns: {
        Args: { p_new: Json; p_old: Json; p_view: string; p_writable: string[] }
        Returns: undefined
      }
      shared_check_database_editor: {
        Args: { p_view: string }
        Returns: undefined
      }
      shared_check_nutri: { Args: { p_message: string }; Returns: undefined }
      shared_check_nutri_of: {
        Args: { p_client_id: string; p_message: string }
        Returns: undefined
      }
      shared_check_self: {
        Args: { p_message: string; p_user_id: string }
        Returns: undefined
      }
      shared_check_subscription: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      shared_free_clients: { Args: Record<PropertyKey, never>; Returns: number }
      shared_is_database_editor: {
        Args: { p_user_id: string }
        Returns: boolean
      }
      shared_is_free_tier: {
        Args: { p_new_clients: number; p_nutri_id: string }
        Returns: boolean
      }
      shared_is_nutri_linked: {
        Args: { p_client_id: string; p_nutri_id: string }
        Returns: boolean
      }
      shared_is_nutri_of: {
        Args: { p_client_id: string; p_nutri_id: string }
        Returns: boolean
      }
      shared_is_translated: { Args: { p_text: Json }; Returns: boolean }
      shared_next_measure_id: { Args: { p_id: number }; Returns: number }
      shared_user_language: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      stripe_process_seat_sync_queue: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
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
  public_planning: {
    Enums: {},
  },
  public_recipes: {
    Enums: {},
  },
  public_users: {
    Enums: {},
  },
} as const
