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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      bloom_return_passes: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          created_at?: string
          id?: string
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      bloom_signups: {
        Row: {
          answer_details: NonNullable<Json>
          answers: NonNullable<Json>
          contact_type: string
          created_at: string
          email: string
          flower: string
          id: string
          journey: string
          name: string
          notes: string
          phone: string
          receipt_id: string
        }
        ComputedFields: never
        Insert: {
          answer_details: NonNullable<Json>
          answers: NonNullable<Json>
          contact_type?: string
          created_at?: string
          email?: string
          flower: string
          id?: string
          journey: string
          name: string
          notes?: string
          phone: string
          receipt_id: string
        }
        Update: {
          answer_details?: NonNullable<Json>
          answers?: NonNullable<Json>
          contact_type?: string
          created_at?: string
          email?: string
          flower?: string
          id?: string
          journey?: string
          name?: string
          notes?: string
          phone?: string
          receipt_id?: string
        }
        Relationships: []
      }
      card_batches: {
        Row: {
          created_at: string
          flower: string
          id: string
          image_url: string
          is_template: boolean
          name: string
          overlay_url: string | null
          owner_id: string | null
          quantity: number
          status: string
          target_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          flower: string
          id?: string
          image_url: string
          is_template?: boolean
          name: string
          overlay_url?: string | null
          owner_id?: string | null
          quantity?: number
          status?: string
          target_url?: string | null
        }
        Update: {
          created_at?: string
          flower?: string
          id?: string
          image_url?: string
          is_template?: boolean
          name?: string
          overlay_url?: string | null
          owner_id?: string | null
          quantity?: number
          status?: string
          target_url?: string | null
        }
        Relationships: []
      }
      card_unlocks: {
        Row: {
          answers: NonNullable<Json>
          batch_id: string
          created_at: string
          id: string
          name: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          batch_id: string
          created_at?: string
          id?: string
          name: string
          phone: string
        }
        Update: {
          answers?: NonNullable<Json>
          batch_id?: string
          created_at?: string
          id?: string
          name?: string
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_unlocks_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "card_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_access: {
        Row: {
          failed_attempts: number
          id: boolean
          locked_until: string | null
          pin_hash: string
        }
        ComputedFields: never
        Insert: {
          failed_attempts?: number
          id?: boolean
          locked_until?: string | null
          pin_hash: string
        }
        Update: {
          failed_attempts?: number
          id?: boolean
          locked_until?: string | null
          pin_hash?: string
        }
        Relationships: []
      }
      crm_sessions: {
        Row: {
          expires_at: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          token_hash: string
        }
        Update: {
          expires_at?: string
          token_hash?: string
        }
        Relationships: []
      }
      quiz_completions: {
        Row: {
          answers: NonNullable<Json>
          batch_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          batch_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          batch_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_completions_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "card_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      crm_check: { Args: { p_token: string }; Returns: boolean }
      crm_contacts: {
        Args: { p_page: number; p_search: string; p_token: string }
        Returns: Json
      }
      crm_delete_contact: {
        Args: { p_id: string; p_token: string }
        Returns: boolean
      }
      crm_save_notes: {
        Args: { p_id: string; p_notes: string; p_token: string }
        Returns: boolean
      }
      crm_sign_in: { Args: { p_pin: string }; Returns: Json }
      crm_sign_out: { Args: { p_token: string }; Returns: boolean }
      crm_token_valid: { Args: { p_token: string }; Returns: boolean }
      has_card_unlock: {
        Args: { p_batch: string; p_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      restore_internal_bloom: {
        Args: { p_journey: string; p_receipt: string }
        Returns: Json
      }
      submit_internal_bloom: {
        Args: {
          p_answers: Json
          p_details: Json
          p_flower: string
          p_journey: string
          p_name: string
          p_phone: string
        }
        Returns: string
      }
      unlock_card: {
        Args: {
          p_answers: Json
          p_batch: string
          p_name: string
          p_phone: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin"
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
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
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
