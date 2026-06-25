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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      consumer_bills: {
        Row: {
          bill_date: string | null
          bill_month: string | null
          bill_type: string
          created_at: string
          file_name: string | null
          file_size: number | null
          file_url: string
          id: string
          profile_id: string
          trade_breakdown: Json | null
          updated_at: string
          uploaded_at: string
        }
        Insert: {
          bill_date?: string | null
          bill_month?: string | null
          bill_type: string
          created_at?: string
          file_name?: string | null
          file_size?: number | null
          file_url: string
          id?: string
          profile_id: string
          trade_breakdown?: Json | null
          updated_at?: string
          uploaded_at?: string
        }
        Update: {
          bill_date?: string | null
          bill_month?: string | null
          bill_type?: string
          created_at?: string
          file_name?: string | null
          file_size?: number | null
          file_url?: string
          id?: string
          profile_id?: string
          trade_breakdown?: Json | null
          updated_at?: string
          uploaded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consumer_bills_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "consumer_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      consumer_credits: {
        Row: {
          consumer_id: string
          consumer_name: string
          created_at: string
          credit_limit: number
          current_balance: number
          daily_consumption_estimate: number
          days_of_balance_remaining: number | null
          id: string
          last_payment_date: string | null
          status: string | null
          trader_id: string
          updated_at: string
        }
        Insert: {
          consumer_id: string
          consumer_name: string
          created_at?: string
          credit_limit?: number
          current_balance?: number
          daily_consumption_estimate?: number
          days_of_balance_remaining?: number | null
          id?: string
          last_payment_date?: string | null
          status?: string | null
          trader_id: string
          updated_at?: string
        }
        Update: {
          consumer_id?: string
          consumer_name?: string
          created_at?: string
          credit_limit?: number
          current_balance?: number
          daily_consumption_estimate?: number
          days_of_balance_remaining?: number | null
          id?: string
          last_payment_date?: string | null
          status?: string | null
          trader_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      consumer_industries: {
        Row: {
          address: string
          address_line_2: string | null
          bill_source: string | null
          billing_address_line_1: string | null
          billing_address_line_2: string | null
          billing_address_same: boolean | null
          billing_city_town: string | null
          billing_district: string | null
          billing_pin_code: string | null
          billing_state: string | null
          city_town: string | null
          consumer_number: string | null
          contact_alternate_phone: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          contact_whatsapp: string | null
          created_at: string
          discom: string
          district: string | null
          division: string | null
          id: string
          industry_name: string
          is_primary: boolean | null
          meter_number: string | null
          pin_code: string | null
          profile_id: string
          sanctioned_load: string | null
          state: string
          sub_division: string | null
          tariff: string | null
          updated_at: string
          voltage_level: string | null
        }
        Insert: {
          address: string
          address_line_2?: string | null
          bill_source?: string | null
          billing_address_line_1?: string | null
          billing_address_line_2?: string | null
          billing_address_same?: boolean | null
          billing_city_town?: string | null
          billing_district?: string | null
          billing_pin_code?: string | null
          billing_state?: string | null
          city_town?: string | null
          consumer_number?: string | null
          contact_alternate_phone?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          discom: string
          district?: string | null
          division?: string | null
          id?: string
          industry_name: string
          is_primary?: boolean | null
          meter_number?: string | null
          pin_code?: string | null
          profile_id: string
          sanctioned_load?: string | null
          state: string
          sub_division?: string | null
          tariff?: string | null
          updated_at?: string
          voltage_level?: string | null
        }
        Update: {
          address?: string
          address_line_2?: string | null
          bill_source?: string | null
          billing_address_line_1?: string | null
          billing_address_line_2?: string | null
          billing_address_same?: boolean | null
          billing_city_town?: string | null
          billing_district?: string | null
          billing_pin_code?: string | null
          billing_state?: string | null
          city_town?: string | null
          consumer_number?: string | null
          contact_alternate_phone?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          discom?: string
          district?: string | null
          division?: string | null
          id?: string
          industry_name?: string
          is_primary?: boolean | null
          meter_number?: string | null
          pin_code?: string | null
          profile_id?: string
          sanctioned_load?: string | null
          state?: string
          sub_division?: string | null
          tariff?: string | null
          updated_at?: string
          voltage_level?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consumer_industries_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "consumer_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      consumer_profiles: {
        Row: {
          bill_ocr_data: Json | null
          bill_pdf_url: string | null
          bill_uploaded_at: string | null
          created_at: string
          customer_id: string
          discom_meter_number: string | null
          email: string
          full_name: string
          gst_legal_name: string | null
          gst_number: string | null
          gst_principal_address: string | null
          gst_verified: boolean | null
          has_parent_company: boolean | null
          has_prolt_meter: boolean | null
          id: string
          oa_duration: string | null
          oa_start_date: string | null
          onboarding_completed: boolean | null
          parent_company_name: string | null
          phone: string
          profile_completion_percentage: number | null
          prolt_meter_number: string | null
          trader_company_name: string | null
          trader_contact_email: string | null
          trader_contact_name: string | null
          trader_contact_phone: string | null
          trader_rm_name: string | null
          updated_at: string
          user_id: string
          uses_open_access: boolean | null
        }
        Insert: {
          bill_ocr_data?: Json | null
          bill_pdf_url?: string | null
          bill_uploaded_at?: string | null
          created_at?: string
          customer_id: string
          discom_meter_number?: string | null
          email: string
          full_name: string
          gst_legal_name?: string | null
          gst_number?: string | null
          gst_principal_address?: string | null
          gst_verified?: boolean | null
          has_parent_company?: boolean | null
          has_prolt_meter?: boolean | null
          id?: string
          oa_duration?: string | null
          oa_start_date?: string | null
          onboarding_completed?: boolean | null
          parent_company_name?: string | null
          phone: string
          profile_completion_percentage?: number | null
          prolt_meter_number?: string | null
          trader_company_name?: string | null
          trader_contact_email?: string | null
          trader_contact_name?: string | null
          trader_contact_phone?: string | null
          trader_rm_name?: string | null
          updated_at?: string
          user_id: string
          uses_open_access?: boolean | null
        }
        Update: {
          bill_ocr_data?: Json | null
          bill_pdf_url?: string | null
          bill_uploaded_at?: string | null
          created_at?: string
          customer_id?: string
          discom_meter_number?: string | null
          email?: string
          full_name?: string
          gst_legal_name?: string | null
          gst_number?: string | null
          gst_principal_address?: string | null
          gst_verified?: boolean | null
          has_parent_company?: boolean | null
          has_prolt_meter?: boolean | null
          id?: string
          oa_duration?: string | null
          oa_start_date?: string | null
          onboarding_completed?: boolean | null
          parent_company_name?: string | null
          phone?: string
          profile_completion_percentage?: number | null
          prolt_meter_number?: string | null
          trader_company_name?: string | null
          trader_contact_email?: string | null
          trader_contact_name?: string | null
          trader_contact_phone?: string | null
          trader_rm_name?: string | null
          updated_at?: string
          user_id?: string
          uses_open_access?: boolean | null
        }
        Relationships: []
      }
      credit_alerts: {
        Row: {
          action_taken: string | null
          alert_type: Database["public"]["Enums"]["credit_alert_type"]
          amount: number | null
          consumer_credit_id: string
          created_at: string
          days_remaining: number | null
          id: string
          is_resolved: boolean | null
          message: string
          overdue_days: number | null
          resolved_at: string | null
          severity: Database["public"]["Enums"]["credit_alert_severity"]
          updated_at: string
        }
        Insert: {
          action_taken?: string | null
          alert_type: Database["public"]["Enums"]["credit_alert_type"]
          amount?: number | null
          consumer_credit_id: string
          created_at?: string
          days_remaining?: number | null
          id?: string
          is_resolved?: boolean | null
          message: string
          overdue_days?: number | null
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["credit_alert_severity"]
          updated_at?: string
        }
        Update: {
          action_taken?: string | null
          alert_type?: Database["public"]["Enums"]["credit_alert_type"]
          amount?: number | null
          consumer_credit_id?: string
          created_at?: string
          days_remaining?: number | null
          id?: string
          is_resolved?: boolean | null
          message?: string
          overdue_days?: number | null
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["credit_alert_severity"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_alerts_consumer_credit_id_fkey"
            columns: ["consumer_credit_id"]
            isOneToOne: false
            referencedRelation: "consumer_credits"
            referencedColumns: ["id"]
          },
        ]
      }
      energy_request_logs: {
        Row: {
          action: string
          created_by: string
          details: string | null
          id: string
          request_id: string
          timestamp: string
        }
        Insert: {
          action: string
          created_by: string
          details?: string | null
          id?: string
          request_id: string
          timestamp?: string
        }
        Update: {
          action?: string
          created_by?: string
          details?: string | null
          id?: string
          request_id?: string
          timestamp?: string
        }
        Relationships: [
          {
            foreignKeyName: "energy_request_logs_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "energy_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      energy_requests: {
        Row: {
          created_at: string
          delivery_date_end: string
          delivery_date_start: string
          id: string
          market_type: string
          priority: string
          profile_id: string
          remarks: string | null
          status: string
          tod_slots: Json
          total_load_mw: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          delivery_date_end: string
          delivery_date_start: string
          id?: string
          market_type?: string
          priority?: string
          profile_id: string
          remarks?: string | null
          status?: string
          tod_slots?: Json
          total_load_mw?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          delivery_date_end?: string
          delivery_date_start?: string
          id?: string
          market_type?: string
          priority?: string
          profile_id?: string
          remarks?: string | null
          status?: string
          tod_slots?: Json
          total_load_mw?: number
          updated_at?: string
        }
        Relationships: []
      }
      meter_request_tickets: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          profile_id: string
          status: string
          ticket_number: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          profile_id: string
          status?: string
          ticket_number: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          profile_id?: string
          status?: string
          ticket_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meter_request_tickets_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "consumer_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_history: {
        Row: {
          amount: number
          consumer_credit_id: string
          created_at: string
          days_overdue: number | null
          due_date: string | null
          id: string
          invoice_number: string | null
          notes: string | null
          payment_date: string
          payment_method: string | null
          reference_number: string | null
          status: string | null
        }
        Insert: {
          amount: number
          consumer_credit_id: string
          created_at?: string
          days_overdue?: number | null
          due_date?: string | null
          id?: string
          invoice_number?: string | null
          notes?: string | null
          payment_date?: string
          payment_method?: string | null
          reference_number?: string | null
          status?: string | null
        }
        Update: {
          amount?: number
          consumer_credit_id?: string
          created_at?: string
          days_overdue?: number | null
          due_date?: string | null
          id?: string
          invoice_number?: string | null
          notes?: string | null
          payment_date?: string
          payment_method?: string | null
          reference_number?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_history_consumer_credit_id_fkey"
            columns: ["consumer_credit_id"]
            isOneToOne: false
            referencedRelation: "consumer_credits"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_reminders: {
        Row: {
          consumer_credit_id: string
          created_at: string
          error_message: string | null
          id: string
          message_template: string | null
          reminder_type: string
          scheduled_for: string
          sent_at: string | null
          status: Database["public"]["Enums"]["reminder_status"] | null
          updated_at: string
        }
        Insert: {
          consumer_credit_id: string
          created_at?: string
          error_message?: string | null
          id?: string
          message_template?: string | null
          reminder_type: string
          scheduled_for: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["reminder_status"] | null
          updated_at?: string
        }
        Update: {
          consumer_credit_id?: string
          created_at?: string
          error_message?: string | null
          id?: string
          message_template?: string | null
          reminder_type?: string
          scheduled_for?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["reminder_status"] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_reminders_consumer_credit_id_fkey"
            columns: ["consumer_credit_id"]
            isOneToOne: false
            referencedRelation: "consumer_credits"
            referencedColumns: ["id"]
          },
        ]
      }
      trader_ledger_entries: {
        Row: {
          amount: number
          created_at: string
          entry_date: string
          entry_type: string
          id: string
          profile_id: string
          reference_number: string | null
          remarks: string | null
          running_balance: number
          status: string
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          entry_date: string
          entry_type: string
          id?: string
          profile_id: string
          reference_number?: string | null
          remarks?: string | null
          running_balance?: number
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          entry_date?: string
          entry_type?: string
          id?: string
          profile_id?: string
          reference_number?: string | null
          remarks?: string | null
          running_balance?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trader_ledger_entries_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "consumer_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      credit_alert_severity: "info" | "warning" | "critical"
      credit_alert_type: "insufficient_balance" | "payment_due" | "overdue"
      reminder_status: "pending" | "sent" | "failed" | "cancelled"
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
    Enums: {
      credit_alert_severity: ["info", "warning", "critical"],
      credit_alert_type: ["insufficient_balance", "payment_due", "overdue"],
      reminder_status: ["pending", "sent", "failed", "cancelled"],
    },
  },
} as const
