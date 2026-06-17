export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      conversations: {
        Row: {
          created_at: string;
          customer_id: string | null;
          id: string;
          last_message_at: string;
          phone: string;
        };
        Insert: {
          created_at?: string;
          customer_id?: string | null;
          id?: string;
          last_message_at?: string;
          phone: string;
        };
        Update: {
          created_at?: string;
          customer_id?: string | null;
          id?: string;
          last_message_at?: string;
          phone?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversations_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
      customers: {
        Row: {
          address_city: string | null;
          address_complement: string | null;
          address_neighborhood: string | null;
          address_number: string | null;
          address_postal_code: string | null;
          address_state: string | null;
          address_street: string | null;
          created_at: string;
          email: string | null;
          freight_estimate: number | null;
          freight_notes: string | null;
          freight_updated_at: string | null;
          id: string;
          name: string;
          notes: string | null;
          phone: string | null;
          updated_at: string;
        };
        Insert: {
          address_city?: string | null;
          address_complement?: string | null;
          address_neighborhood?: string | null;
          address_number?: string | null;
          address_postal_code?: string | null;
          address_state?: string | null;
          address_street?: string | null;
          created_at?: string;
          email?: string | null;
          freight_estimate?: number | null;
          freight_notes?: string | null;
          freight_updated_at?: string | null;
          id?: string;
          name: string;
          notes?: string | null;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          address_city?: string | null;
          address_complement?: string | null;
          address_neighborhood?: string | null;
          address_number?: string | null;
          address_postal_code?: string | null;
          address_state?: string | null;
          address_street?: string | null;
          created_at?: string;
          email?: string | null;
          freight_estimate?: number | null;
          freight_notes?: string | null;
          freight_updated_at?: string | null;
          id?: string;
          name?: string;
          notes?: string | null;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          body: string;
          conversation_id: string;
          created_at: string;
          direction: string;
          external_id: string | null;
          id: string;
        };
        Insert: {
          body: string;
          conversation_id: string;
          created_at?: string;
          direction: string;
          external_id?: string | null;
          id?: string;
        };
        Update: {
          body?: string;
          conversation_id?: string;
          created_at?: string;
          direction?: string;
          external_id?: string | null;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
        ];
      };
      order_items: {
        Row: {
          created_at: string;
          id: string;
          order_id: string;
          product_id: string;
          quantity: number;
          unit_price: number;
        };
        Insert: {
          created_at?: string;
          id?: string;
          order_id: string;
          product_id: string;
          quantity: number;
          unit_price?: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          order_id?: string;
          product_id?: string;
          quantity?: number;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          created_at: string;
          created_by: string | null;
          customer_id: string;
          id: string;
          notes: string | null;
          status: Database["public"]["Enums"]["order_status"];
          total: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          customer_id: string;
          id?: string;
          notes?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          total?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          customer_id?: string;
          id?: string;
          notes?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          total?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
      production_events: {
        Row: {
          created_at: string;
          created_by: string | null;
          event_type: Database["public"]["Enums"]["production_event_type"];
          from_value: string | null;
          id: string;
          notes: string | null;
          production_order_id: string;
          quantity: number | null;
          reservation_id: string | null;
          to_value: string | null;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          event_type: Database["public"]["Enums"]["production_event_type"];
          from_value?: string | null;
          id?: string;
          notes?: string | null;
          production_order_id: string;
          quantity?: number | null;
          reservation_id?: string | null;
          to_value?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          event_type?: Database["public"]["Enums"]["production_event_type"];
          from_value?: string | null;
          id?: string;
          notes?: string | null;
          production_order_id?: string;
          quantity?: number | null;
          reservation_id?: string | null;
          to_value?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "production_events_production_order_id_fkey";
            columns: ["production_order_id"];
            isOneToOne: false;
            referencedRelation: "production_orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "production_events_reservation_id_fkey";
            columns: ["reservation_id"];
            isOneToOne: false;
            referencedRelation: "production_reservations";
            referencedColumns: ["id"];
          },
        ];
      };
      production_orders: {
        Row: {
          allocated_customer_qty: number;
          completed_at: string | null;
          completed_by: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          notes: string | null;
          planned_qty: number;
          produced_qty: number | null;
          product_id: string;
          stage: Database["public"]["Enums"]["production_stage"];
          status: Database["public"]["Enums"]["production_status"];
          surplus_qty: number;
          updated_at: string;
        };
        Insert: {
          allocated_customer_qty?: number;
          completed_at?: string | null;
          completed_by?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          notes?: string | null;
          planned_qty: number;
          produced_qty?: number | null;
          product_id: string;
          stage?: Database["public"]["Enums"]["production_stage"];
          status?: Database["public"]["Enums"]["production_status"];
          surplus_qty?: number;
          updated_at?: string;
        };
        Update: {
          allocated_customer_qty?: number;
          completed_at?: string | null;
          completed_by?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          notes?: string | null;
          planned_qty?: number;
          produced_qty?: number | null;
          product_id?: string;
          stage?: Database["public"]["Enums"]["production_stage"];
          status?: Database["public"]["Enums"]["production_status"];
          surplus_qty?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "production_orders_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      production_reservations: {
        Row: {
          allocated_qty: number;
          created_at: string;
          created_by: string | null;
          id: string;
          order_item_id: string;
          pending_qty: number;
          production_order_id: string;
          quantity: number;
          status: Database["public"]["Enums"]["production_reservation_status"];
          updated_at: string;
        };
        Insert: {
          allocated_qty?: number;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          order_item_id: string;
          pending_qty?: number;
          production_order_id: string;
          quantity: number;
          status?: Database["public"]["Enums"]["production_reservation_status"];
          updated_at?: string;
        };
        Update: {
          allocated_qty?: number;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          order_item_id?: string;
          pending_qty?: number;
          production_order_id?: string;
          quantity?: number;
          status?: Database["public"]["Enums"]["production_reservation_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "production_reservations_order_item_id_fkey";
            columns: ["order_item_id"];
            isOneToOne: false;
            referencedRelation: "order_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "production_reservations_production_order_id_fkey";
            columns: ["production_order_id"];
            isOneToOne: false;
            referencedRelation: "production_orders";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          active: boolean;
          created_at: string;
          id: string;
          image_path: string | null;
          name: string;
          price: number;
          reserved_qty: number;
          sku: string | null;
          stock_qty: number;
          unit_measure_id: string | null;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          created_at?: string;
          id?: string;
          image_path?: string | null;
          name: string;
          price?: number;
          reserved_qty?: number;
          sku?: string | null;
          stock_qty?: number;
          unit_measure_id?: string | null;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          id?: string;
          image_path?: string | null;
          name?: string;
          price?: number;
          reserved_qty?: number;
          sku?: string | null;
          stock_qty?: number;
          unit_measure_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_unit_measure_id_fkey";
            columns: ["unit_measure_id"];
            isOneToOne: false;
            referencedRelation: "unit_measures";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id: string;
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
        };
        Relationships: [];
      };
      stock_movements: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          movement_type: Database["public"]["Enums"]["stock_movement_type"];
          notes: string | null;
          order_id: string | null;
          order_item_id: string | null;
          product_id: string;
          production_order_id: string | null;
          quantity: number;
          reserved_delta: number;
          stock_delta: number;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          movement_type: Database["public"]["Enums"]["stock_movement_type"];
          notes?: string | null;
          order_id?: string | null;
          order_item_id?: string | null;
          product_id: string;
          production_order_id?: string | null;
          quantity: number;
          reserved_delta?: number;
          stock_delta?: number;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          movement_type?: Database["public"]["Enums"]["stock_movement_type"];
          notes?: string | null;
          order_id?: string | null;
          order_item_id?: string | null;
          product_id?: string;
          production_order_id?: string | null;
          quantity?: number;
          reserved_delta?: number;
          stock_delta?: number;
        };
        Relationships: [
          {
            foreignKeyName: "stock_movements_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_movements_order_item_id_fkey";
            columns: ["order_item_id"];
            isOneToOne: false;
            referencedRelation: "order_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_movements_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_movements_production_order_id_fkey";
            columns: ["production_order_id"];
            isOneToOne: false;
            referencedRelation: "production_orders";
            referencedColumns: ["id"];
          },
        ];
      };
      unit_measures: {
        Row: {
          active: boolean;
          code: string;
          created_at: string;
          created_by: string | null;
          id: string;
          name: string;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          code: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          code?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_order_item_reserved_stock: {
        Args: { p_order_item_id: string; p_quantity: number };
        Returns: number;
      };
    };
    Enums: {
      app_role: "ADMIN" | "Colaborador";
      order_status: "em_espera" | "preparando" | "produzindo" | "pronto" | "entregue" | "cancelado";
      production_event_type:
        | "created"
        | "reserved"
        | "stage_changed"
        | "completed"
        | "surplus_added"
        | "ready_for_delivery"
        | "partial_fulfillment"
        | "fulfilled"
        | "released"
        | "cancelled"
        | "adjusted";
      production_reservation_status:
        | "reserved"
        | "ready_for_delivery"
        | "partially_fulfilled"
        | "fulfilled"
        | "released"
        | "cancelled";
      production_stage: "planejado" | "em_producao" | "acabamento" | "pronto";
      production_status: "draft" | "scheduled" | "in_progress" | "completed" | "cancelled";
      stock_movement_type:
        | "production_surplus_in"
        | "stock_replenishment_in"
        | "customer_fulfillment_out"
        | "reservation_release"
        | "partial_fulfillment"
        | "manual_adjustment";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["ADMIN", "Colaborador"],
      order_status: ["em_espera", "preparando", "produzindo", "pronto", "entregue", "cancelado"],
      production_event_type: [
        "created",
        "reserved",
        "stage_changed",
        "completed",
        "surplus_added",
        "ready_for_delivery",
        "partial_fulfillment",
        "fulfilled",
        "released",
        "cancelled",
        "adjusted",
      ],
      production_reservation_status: [
        "reserved",
        "ready_for_delivery",
        "partially_fulfilled",
        "fulfilled",
        "released",
        "cancelled",
      ],
      production_stage: ["planejado", "em_producao", "acabamento", "pronto"],
      production_status: ["draft", "scheduled", "in_progress", "completed", "cancelled"],
      stock_movement_type: [
        "production_surplus_in",
        "stock_replenishment_in",
        "customer_fulfillment_out",
        "reservation_release",
        "partial_fulfillment",
        "manual_adjustment",
      ],
    },
  },
} as const;
