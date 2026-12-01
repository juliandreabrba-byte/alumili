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
      adjustments: {
        Row: {
          movement_id: string
        }
        ComputedFields: never
        Insert: {
          movement_id: string
        }
        Update: {
          movement_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "adjustments_movement_id_fkey"
            columns: ["movement_id"]
            isOneToOne: true
            referencedRelation: "movements"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      entries: {
        Row: {
          movement_id: string
        }
        ComputedFields: never
        Insert: {
          movement_id: string
        }
        Update: {
          movement_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entries_movement_id_fkey"
            columns: ["movement_id"]
            isOneToOne: true
            referencedRelation: "movements"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          category: string
          date: string
          description: string
          id: string
          status: string
          time: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          date: string
          description?: string
          id?: string
          status?: string
          time?: string
          title: string
        }
        Update: {
          category?: string
          date?: string
          description?: string
          id?: string
          status?: string
          time?: string
          title?: string
        }
        Relationships: []
      }
      exits: {
        Row: {
          movement_id: string
        }
        ComputedFields: never
        Insert: {
          movement_id: string
        }
        Update: {
          movement_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exits_movement_id_fkey"
            columns: ["movement_id"]
            isOneToOne: true
            referencedRelation: "movements"
            referencedColumns: ["id"]
          },
        ]
      }
      manager_invitation: {
        Row: {
          email: string
          id: boolean
        }
        ComputedFields: never
        Insert: {
          email: string
          id?: boolean
        }
        Update: {
          email?: string
          id?: boolean
        }
        Relationships: []
      }
      materials: {
        Row: {
          active: boolean
          category: string
          code: string
          created_at: string
          description: string
          id: string
          location: string
          minimum: number
          name: string
          quantity: number
          supplier: string
          unit: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          code: string
          created_at?: string
          description?: string
          id?: string
          location?: string
          minimum?: number
          name: string
          quantity?: number
          supplier?: string
          unit: string
        }
        Update: {
          active?: boolean
          category?: string
          code?: string
          created_at?: string
          description?: string
          id?: string
          location?: string
          minimum?: number
          name?: string
          quantity?: number
          supplier?: string
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "materials_unit_fkey"
            columns: ["unit"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["name"]
          },
        ]
      }
      movements: {
        Row: {
          id: string
          kind: string
          material_id: string
          new_balance: number
          notes: string
          occurred_at: string
          party: string
          previous_balance: number
          quantity: number
          recorded_at: string
          reference: string
          replenishment_id: string | null
          unit: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: string
          material_id: string
          new_balance: number
          notes?: string
          occurred_at?: string
          party?: string
          previous_balance: number
          quantity: number
          recorded_at?: string
          reference?: string
          replenishment_id?: string | null
          unit: string
          user_id: string
        }
        Update: {
          id?: string
          kind?: string
          material_id?: string
          new_balance?: number
          notes?: string
          occurred_at?: string
          party?: string
          previous_balance?: number
          quantity?: number
          recorded_at?: string
          reference?: string
          replenishment_id?: string | null
          unit?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "movements_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "balances"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "movements_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movements_replenishment_id_fkey"
            columns: ["replenishment_id"]
            isOneToOne: false
            referencedRelation: "replenishments"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string
          id: string
          name?: string
        }
        Update: {
          avatar_url?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      replenishments: {
        Row: {
          created_at: string
          expected_date: string | null
          id: string
          material_id: string
          quantity: number
          status: string
          supplier: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expected_date?: string | null
          id?: string
          material_id: string
          quantity: number
          status?: string
          supplier?: string
        }
        Update: {
          created_at?: string
          expected_date?: string | null
          id?: string
          material_id?: string
          quantity?: number
          status?: string
          supplier?: string
        }
        Relationships: [
          {
            foreignKeyName: "replenishments_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "balances"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "replenishments_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          contact: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          contact?: string
          id?: string
          name: string
        }
        Update: {
          contact?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      units: {
        Row: {
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          role: string
          singleton: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role?: string
          singleton?: boolean
          user_id: string
        }
        Update: {
          role?: string
          singleton?: boolean
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      balances: {
        Row: {
          material_id: string | null
          quantity: number | null
          unit: string | null
        }
        ComputedFields: never
        Insert: {
          material_id?: string | null
          quantity?: number | null
          unit?: string | null
        }
        Update: {
          material_id?: string | null
          quantity?: number | null
          unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "materials_unit_fkey"
            columns: ["unit"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["name"]
          },
        ]
      }
    }
    Functions: {
      is_manager: { Args: Record<PropertyKey, never>; Returns: boolean }
      record_movement: { Args: { p: Json }; Returns: string }
      save_material: { Args: { p: Json }; Returns: string }
      save_replenishment: { Args: { p: Json }; Returns: string }
      warehouse_snapshot: { Args: Record<PropertyKey, never>; Returns: Json }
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
    Enums: {},
  },
} as const
