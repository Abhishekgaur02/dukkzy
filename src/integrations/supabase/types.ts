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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      admin_coupons: {
        Row: {
          code: string
          created_at: string
          created_by: string
          discount_type: string
          discount_value: number
          id: string
          is_active: boolean
          max_discount: number | null
          max_uses: number
          used_count: number
          valid_from: string
          valid_until: string
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string
          discount_type?: string
          discount_value?: number
          id?: string
          is_active?: boolean
          max_discount?: number | null
          max_uses?: number
          used_count?: number
          valid_from?: string
          valid_until?: string
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string
          discount_type?: string
          discount_value?: number
          id?: string
          is_active?: boolean
          max_discount?: number | null
          max_uses?: number
          used_count?: number
          valid_from?: string
          valid_until?: string
        }
        Relationships: []
      }
      admin_notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          notification_type: string
          recipient_name: string | null
          recipient_phone: string | null
          recipient_type: string
          title: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          notification_type?: string
          recipient_name?: string | null
          recipient_phone?: string | null
          recipient_type?: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          notification_type?: string
          recipient_name?: string | null
          recipient_phone?: string | null
          recipient_type?: string
          title?: string
        }
        Relationships: []
      }
      coupon_redemptions: {
        Row: {
          coupon_id: string
          discount_applied: number
          id: string
          owner_phone: string
          redeemed_at: string
          store_id: string
        }
        Insert: {
          coupon_id: string
          discount_applied?: number
          id?: string
          owner_phone: string
          redeemed_at?: string
          store_id: string
        }
        Update: {
          coupon_id?: string
          discount_applied?: number
          id?: string
          owner_phone?: string
          redeemed_at?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "admin_coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_order_items: {
        Row: {
          id: string
          order_id: string
          price: number
          product_id: string
          product_name: string
          quantity: number
          total: number
        }
        Insert: {
          id?: string
          order_id: string
          price?: number
          product_id: string
          product_name: string
          quantity?: number
          total?: number
        }
        Update: {
          id?: string
          order_id?: string
          price?: number
          product_id?: string
          product_name?: string
          quantity?: number
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "customer_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "customer_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_orders: {
        Row: {
          created_at: string | null
          customer_name: string
          customer_phone: string
          delivery_address: string | null
          delivery_charge: number | null
          id: string
          preferred_time: string | null
          status: string
          store_id: string
          subtotal: number | null
          total_amount: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          customer_name: string
          customer_phone: string
          delivery_address?: string | null
          delivery_charge?: number | null
          id?: string
          preferred_time?: string | null
          status?: string
          store_id: string
          subtotal?: number | null
          total_amount?: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          customer_name?: string
          customer_phone?: string
          delivery_address?: string | null
          delivery_charge?: number | null
          id?: string
          preferred_time?: string | null
          status?: string
          store_id?: string
          subtotal?: number | null
          total_amount?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          admin_response: string | null
          created_at: string
          id: string
          is_resolved: boolean
          message: string
          rating: number
          user_name: string
          user_type: string
        }
        Insert: {
          admin_response?: string | null
          created_at?: string
          id?: string
          is_resolved?: boolean
          message: string
          rating?: number
          user_name: string
          user_type?: string
        }
        Update: {
          admin_response?: string | null
          created_at?: string
          id?: string
          is_resolved?: boolean
          message?: string
          rating?: number
          user_name?: string
          user_type?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          key: string
          updated_at: string | null
          value: string
        }
        Insert: {
          key: string
          updated_at?: string | null
          value: string
        }
        Update: {
          key?: string
          updated_at?: string | null
          value?: string
        }
        Relationships: []
      }
      store_products: {
        Row: {
          category: string | null
          cost_price: number
          id: string
          min_stock_alert: number | null
          name: string
          price: number
          quantity: number
          store_id: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          cost_price?: number
          id: string
          min_stock_alert?: number | null
          name: string
          price?: number
          quantity?: number
          store_id: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          cost_price?: number
          id?: string
          min_stock_alert?: number | null
          name?: string
          price?: number
          quantity?: number
          store_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_subscriptions: {
        Row: {
          amount_paid: number
          coupon_code: string | null
          created_at: string
          discount_amount: number | null
          expires_at: string
          id: string
          is_active: boolean
          owner_phone: string
          payment_reference: string | null
          payment_status: string
          plan_type: string
          starts_at: string
          store_id: string
          updated_at: string
        }
        Insert: {
          amount_paid?: number
          coupon_code?: string | null
          created_at?: string
          discount_amount?: number | null
          expires_at?: string
          id?: string
          is_active?: boolean
          owner_phone: string
          payment_reference?: string | null
          payment_status?: string
          plan_type?: string
          starts_at?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          amount_paid?: number
          coupon_code?: string | null
          created_at?: string
          discount_amount?: number | null
          expires_at?: string
          id?: string
          is_active?: boolean
          owner_phone?: string
          payment_reference?: string | null
          payment_status?: string
          plan_type?: string
          starts_at?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      stores: {
        Row: {
          address: string | null
          created_at: string | null
          delivery_charge: number | null
          id: string
          is_active: boolean | null
          is_delivery_available: boolean | null
          is_suspended: boolean
          latitude: number | null
          longitude: number | null
          owner_phone: string
          shop_id: string
          shop_name: string
        }
        Insert: {
          address?: string | null
          created_at?: string | null
          delivery_charge?: number | null
          id: string
          is_active?: boolean | null
          is_delivery_available?: boolean | null
          is_suspended?: boolean
          latitude?: number | null
          longitude?: number | null
          owner_phone: string
          shop_id: string
          shop_name: string
        }
        Update: {
          address?: string | null
          created_at?: string | null
          delivery_charge?: number | null
          id?: string
          is_active?: boolean | null
          is_delivery_available?: boolean | null
          is_suspended?: boolean
          latitude?: number | null
          longitude?: number | null
          owner_phone?: string
          shop_id?: string
          shop_name?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          created_at: string | null
          id: string
          is_suspended: boolean
          latitude: number | null
          longitude: number | null
          name: string | null
          phone: string
          role: string
          store_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_suspended?: boolean
          latitude?: number | null
          longitude?: number | null
          name?: string | null
          phone: string
          role?: string
          store_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_suspended?: boolean
          latitude?: number | null
          longitude?: number | null
          name?: string | null
          phone?: string
          role?: string
          store_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
