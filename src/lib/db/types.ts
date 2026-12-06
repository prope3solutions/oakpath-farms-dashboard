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
      attachments: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          farm_id: string
          id: string
          path: string
          record_id: string
          record_type: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id: string
          id?: string
          path: string
          record_id: string
          record_type: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id?: string
          id?: string
          path?: string
          record_id?: string
          record_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "attachments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attachments_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: Database["public"]["Enums"]["audit_action"]
          created_at: string
          created_by: string | null
          deleted_at: string | null
          farm_id: string
          id: number
          new_data: Json | null
          old_data: Json | null
          row_id: string
          table_name: string
        }
        Insert: {
          action: Database["public"]["Enums"]["audit_action"]
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id: string
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          row_id: string
          table_name: string
        }
        Update: {
          action?: Database["public"]["Enums"]["audit_action"]
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id?: string
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          row_id?: string
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount_kobo: number
          category: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          description: string
          farm_id: string
          id: string
          note: string | null
          spent_on: string
        }
        Insert: {
          amount_kobo: number
          category: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          description: string
          farm_id: string
          id?: string
          note?: string | null
          spent_on?: string
        }
        Update: {
          amount_kobo?: number
          category?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          description?: string
          farm_id?: string
          id?: string
          note?: string | null
          spent_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      farm_requests: {
        Row: {
          best_time: string | null
          city: string | null
          color_accent: string | null
          color_primary: string | null
          contact_via: string | null
          created_at: string
          deleted_at: string | null
          email: string
          farm_id: string | null
          farm_name: string
          farm_types: string[]
          full_name: string
          id: string
          invite_id: string | null
          logo_path: string | null
          message: string | null
          phone: string
          reviewed_at: string | null
          reviewed_by: string | null
          state: string
          status: Database["public"]["Enums"]["farm_request_status"]
          team_size: string | null
        }
        Insert: {
          best_time?: string | null
          city?: string | null
          color_accent?: string | null
          color_primary?: string | null
          contact_via?: string | null
          created_at?: string
          deleted_at?: string | null
          email: string
          farm_id?: string | null
          farm_name: string
          farm_types?: string[]
          full_name: string
          id?: string
          invite_id?: string | null
          logo_path?: string | null
          message?: string | null
          phone: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          state: string
          status?: Database["public"]["Enums"]["farm_request_status"]
          team_size?: string | null
        }
        Update: {
          best_time?: string | null
          city?: string | null
          color_accent?: string | null
          color_primary?: string | null
          contact_via?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string
          farm_id?: string | null
          farm_name?: string
          farm_types?: string[]
          full_name?: string
          id?: string
          invite_id?: string | null
          logo_path?: string | null
          message?: string | null
          phone?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          state?: string
          status?: Database["public"]["Enums"]["farm_request_status"]
          team_size?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "farm_requests_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farm_requests_invite_id_fkey"
            columns: ["invite_id"]
            isOneToOne: false
            referencedRelation: "invites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farm_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      farms: {
        Row: {
          color_accent: string | null
          color_primary: string | null
          created_at: string
          created_by: string | null
          currency: string
          deleted_at: string | null
          id: string
          logo_url: string | null
          name: string
          timezone: string
        }
        Insert: {
          color_accent?: string | null
          color_primary?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          deleted_at?: string | null
          id?: string
          logo_url?: string | null
          name: string
          timezone?: string
        }
        Update: {
          color_accent?: string | null
          color_primary?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          deleted_at?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          timezone?: string
        }
        Relationships: [
          {
            foreignKeyName: "farms_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fields: {
        Row: {
          area_ha: number | null
          created_at: string
          created_by: string | null
          crop: string | null
          deleted_at: string | null
          farm_id: string
          harvest_on: string | null
          id: string
          issue: string | null
          name: string
          planted_on: string | null
          stage: Database["public"]["Enums"]["field_stage"]
        }
        Insert: {
          area_ha?: number | null
          created_at?: string
          created_by?: string | null
          crop?: string | null
          deleted_at?: string | null
          farm_id: string
          harvest_on?: string | null
          id?: string
          issue?: string | null
          name: string
          planted_on?: string | null
          stage?: Database["public"]["Enums"]["field_stage"]
        }
        Update: {
          area_ha?: number | null
          created_at?: string
          created_by?: string | null
          crop?: string | null
          deleted_at?: string | null
          farm_id?: string
          harvest_on?: string | null
          id?: string
          issue?: string | null
          name?: string
          planted_on?: string | null
          stage?: Database["public"]["Enums"]["field_stage"]
        }
        Relationships: [
          {
            foreignKeyName: "fields_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fields_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      health_doses: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          farm_id: string
          given_on: string
          group_id: string
          id: string
          item_id: string | null
          kind: string
          note: string | null
          quantity: number | null
          reason: string | null
          step_id: string | null
          stock_movement_id: string | null
          title: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id: string
          given_on: string
          group_id: string
          id: string
          item_id?: string | null
          kind?: string
          note?: string | null
          quantity?: number | null
          reason?: string | null
          step_id?: string | null
          stock_movement_id?: string | null
          title?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id?: string
          given_on?: string
          group_id?: string
          id?: string
          item_id?: string | null
          kind?: string
          note?: string | null
          quantity?: number | null
          reason?: string | null
          step_id?: string | null
          stock_movement_id?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "health_doses_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "health_doses_farm_id_group_id_fkey"
            columns: ["farm_id", "group_id"]
            isOneToOne: false
            referencedRelation: "livestock_groups"
            referencedColumns: ["farm_id", "id"]
          },
          {
            foreignKeyName: "health_doses_farm_id_item_id_fkey"
            columns: ["farm_id", "item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["farm_id", "id"]
          },
          {
            foreignKeyName: "health_doses_farm_id_step_id_fkey"
            columns: ["farm_id", "step_id"]
            isOneToOne: false
            referencedRelation: "health_program_steps"
            referencedColumns: ["farm_id", "id"]
          },
          {
            foreignKeyName: "health_doses_stock_movement_id_fkey"
            columns: ["stock_movement_id"]
            isOneToOne: false
            referencedRelation: "stock_movements"
            referencedColumns: ["id"]
          },
        ]
      }
      health_program_steps: {
        Row: {
          created_at: string
          created_by: string | null
          day_from: number
          day_to: number | null
          deleted_at: string | null
          farm_id: string
          id: string
          item_id: string | null
          kind: string
          program_id: string
          remark: string | null
          route: string | null
          title: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          day_from: number
          day_to?: number | null
          deleted_at?: string | null
          farm_id: string
          id?: string
          item_id?: string | null
          kind?: string
          program_id: string
          remark?: string | null
          route?: string | null
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day_from?: number
          day_to?: number | null
          deleted_at?: string | null
          farm_id?: string
          id?: string
          item_id?: string | null
          kind?: string
          program_id?: string
          remark?: string | null
          route?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_program_steps_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "health_program_steps_farm_id_item_id_fkey"
            columns: ["farm_id", "item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["farm_id", "id"]
          },
          {
            foreignKeyName: "health_program_steps_farm_id_program_id_fkey"
            columns: ["farm_id", "program_id"]
            isOneToOne: false
            referencedRelation: "health_programs"
            referencedColumns: ["farm_id", "id"]
          },
        ]
      }
      health_programs: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          farm_id: string
          id: string
          name: string
          notes: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id: string
          id?: string
          name: string
          notes?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id?: string
          id?: string
          name?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "health_programs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "health_programs_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_items: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          farm_id: string
          id: string
          name: string
          reorder_level: number
          unit: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id: string
          id?: string
          name: string
          reorder_level?: number
          unit: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id?: string
          id?: string
          name?: string
          reorder_level?: number
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          email: string
          expires_at: string
          farm_id: string
          id: string
          job_title: string | null
          role: Database["public"]["Enums"]["farm_role"]
          token: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          email: string
          expires_at?: string
          farm_id: string
          id?: string
          job_title?: string | null
          role: Database["public"]["Enums"]["farm_role"]
          token?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          email?: string
          expires_at?: string
          farm_id?: string
          id?: string
          job_title?: string | null
          role?: Database["public"]["Enums"]["farm_role"]
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "invites_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      labour_payments: {
        Row: {
          amount_kobo: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          expense_id: string | null
          farm_id: string
          for_what: string | null
          id: string
          method: string
          note: string | null
          paid_on: string
          person_id: string
        }
        Insert: {
          amount_kobo: number
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          expense_id?: string | null
          farm_id: string
          for_what?: string | null
          id: string
          method?: string
          note?: string | null
          paid_on: string
          person_id: string
        }
        Update: {
          amount_kobo?: number
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          expense_id?: string | null
          farm_id?: string
          for_what?: string | null
          id?: string
          method?: string
          note?: string | null
          paid_on?: string
          person_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "labour_payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "labour_payments_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "labour_payments_farm_id_person_id_fkey"
            columns: ["farm_id", "person_id"]
            isOneToOne: false
            referencedRelation: "payroll_people"
            referencedColumns: ["farm_id", "id"]
          },
        ]
      }
      lease_payments: {
        Row: {
          amount_kobo: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          expense_id: string | null
          farm_id: string
          id: string
          lease_id: string
          method: string
          note: string | null
          paid_on: string
          period_start: string
        }
        Insert: {
          amount_kobo: number
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          expense_id?: string | null
          farm_id: string
          id: string
          lease_id: string
          method?: string
          note?: string | null
          paid_on: string
          period_start: string
        }
        Update: {
          amount_kobo?: number
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          expense_id?: string | null
          farm_id?: string
          id?: string
          lease_id?: string
          method?: string
          note?: string | null
          paid_on?: string
          period_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "lease_payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lease_payments_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lease_payments_farm_id_lease_id_fkey"
            columns: ["farm_id", "lease_id"]
            isOneToOne: false
            referencedRelation: "leases"
            referencedColumns: ["farm_id", "id"]
          },
        ]
      }
      leases: {
        Row: {
          active: boolean
          amount_kobo: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          ends_on: string | null
          farm_id: string
          frequency: string
          id: string
          landlord: string | null
          landlord_phone: string | null
          name: string
          note: string | null
          starts_on: string
        }
        Insert: {
          active?: boolean
          amount_kobo: number
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          ends_on?: string | null
          farm_id: string
          frequency?: string
          id?: string
          landlord?: string | null
          landlord_phone?: string | null
          name: string
          note?: string | null
          starts_on: string
        }
        Update: {
          active?: boolean
          amount_kobo?: number
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          ends_on?: string | null
          farm_id?: string
          frequency?: string
          id?: string
          landlord?: string | null
          landlord_phone?: string | null
          name?: string
          note?: string | null
          starts_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "leases_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leases_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      livestock_groups: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          farm_id: string
          feed_stage: string | null
          head_count: number
          id: string
          kind: string
          name: string
          notes: string | null
          program_id: string | null
          started_on: string | null
          status: Database["public"]["Enums"]["livestock_status"]
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id: string
          feed_stage?: string | null
          head_count?: number
          id?: string
          kind: string
          name: string
          notes?: string | null
          program_id?: string | null
          started_on?: string | null
          status?: Database["public"]["Enums"]["livestock_status"]
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id?: string
          feed_stage?: string | null
          head_count?: number
          id?: string
          kind?: string
          name?: string
          notes?: string | null
          program_id?: string | null
          started_on?: string | null
          status?: Database["public"]["Enums"]["livestock_status"]
        }
        Relationships: [
          {
            foreignKeyName: "livestock_groups_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livestock_groups_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livestock_groups_farm_id_program_id_fkey"
            columns: ["farm_id", "program_id"]
            isOneToOne: false
            referencedRelation: "health_programs"
            referencedColumns: ["farm_id", "id"]
          },
        ]
      }
      livestock_records: {
        Row: {
          avg_weight_g: number | null
          created_at: string
          created_by: string | null
          deaths: number
          deleted_at: string | null
          eggs: number | null
          eggs_broken: number | null
          farm_id: string
          feed_item_id: string | null
          feed_quantity: number | null
          feed_stage: string | null
          group_id: string
          id: string
          note: string | null
          recorded_on: string
          stock_movement_id: string | null
        }
        Insert: {
          avg_weight_g?: number | null
          created_at?: string
          created_by?: string | null
          deaths?: number
          deleted_at?: string | null
          eggs?: number | null
          eggs_broken?: number | null
          farm_id: string
          feed_item_id?: string | null
          feed_quantity?: number | null
          feed_stage?: string | null
          group_id: string
          id: string
          note?: string | null
          recorded_on: string
          stock_movement_id?: string | null
        }
        Update: {
          avg_weight_g?: number | null
          created_at?: string
          created_by?: string | null
          deaths?: number
          deleted_at?: string | null
          eggs?: number | null
          eggs_broken?: number | null
          farm_id?: string
          feed_item_id?: string | null
          feed_quantity?: number | null
          feed_stage?: string | null
          group_id?: string
          id?: string
          note?: string | null
          recorded_on?: string
          stock_movement_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "livestock_records_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livestock_records_farm_id_feed_item_id_fkey"
            columns: ["farm_id", "feed_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["farm_id", "id"]
          },
          {
            foreignKeyName: "livestock_records_farm_id_group_id_fkey"
            columns: ["farm_id", "group_id"]
            isOneToOne: false
            referencedRelation: "livestock_groups"
            referencedColumns: ["farm_id", "id"]
          },
          {
            foreignKeyName: "livestock_records_stock_movement_id_fkey"
            columns: ["stock_movement_id"]
            isOneToOne: false
            referencedRelation: "stock_movements"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          farm_id: string
          id: string
          job_title: string | null
          role: Database["public"]["Enums"]["farm_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id: string
          id?: string
          job_title?: string | null
          role: Database["public"]["Enums"]["farm_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id?: string
          id?: string
          job_title?: string | null
          role?: Database["public"]["Enums"]["farm_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_people: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          deleted_at: string | null
          farm_id: string
          id: string
          job_title: string | null
          monthly_kobo: number
          name: string
          note: string | null
          pay_day: number
          pay_type: string
          started_on: string
          user_id: string | null
          usual_kobo: number | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id: string
          id?: string
          job_title?: string | null
          monthly_kobo: number
          name: string
          note?: string | null
          pay_day?: number
          pay_type?: string
          started_on?: string
          user_id?: string | null
          usual_kobo?: number | null
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id?: string
          id?: string
          job_title?: string | null
          monthly_kobo?: number
          name?: string
          note?: string | null
          pay_day?: number
          pay_type?: string
          started_on?: string
          user_id?: string | null
          usual_kobo?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "payroll_people_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_people_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_people_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_admins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          farm_id: string
          id: string
          name: string
          unit: string
          unit_price_kobo: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id: string
          id?: string
          name: string
          unit: string
          unit_price_kobo?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id?: string
          id?: string
          name?: string
          unit?: string
          unit_price_kobo?: number
        }
        Relationships: [
          {
            foreignKeyName: "products_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          email: string
          full_name: string
          id: string
          phone: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          email: string
          full_name?: string
          id: string
          phone?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
        }
        Relationships: []
      }
      salary_payments: {
        Row: {
          amount_kobo: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          expense_id: string | null
          farm_id: string
          id: string
          method: string
          note: string | null
          paid_on: string
          period: string
          person_id: string
        }
        Insert: {
          amount_kobo: number
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          expense_id?: string | null
          farm_id: string
          id: string
          method?: string
          note?: string | null
          paid_on: string
          period: string
          person_id: string
        }
        Update: {
          amount_kobo?: number
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          expense_id?: string | null
          farm_id?: string
          id?: string
          method?: string
          note?: string | null
          paid_on?: string
          period?: string
          person_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "salary_payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salary_payments_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salary_payments_farm_id_person_id_fkey"
            columns: ["farm_id", "person_id"]
            isOneToOne: false
            referencedRelation: "payroll_people"
            referencedColumns: ["farm_id", "id"]
          },
        ]
      }
      sales: {
        Row: {
          amount_kobo: number
          created_at: string
          created_by: string | null
          customer_name: string | null
          deleted_at: string | null
          due_on: string | null
          farm_id: string
          id: string
          note: string | null
          order_id: string | null
          product_id: string
          quantity: number
          sold_on: string
          status: Database["public"]["Enums"]["sale_status"]
          unit_price_kobo: number
        }
        Insert: {
          amount_kobo: number
          created_at?: string
          created_by?: string | null
          customer_name?: string | null
          deleted_at?: string | null
          due_on?: string | null
          farm_id: string
          id?: string
          note?: string | null
          order_id?: string | null
          product_id: string
          quantity: number
          sold_on?: string
          status?: Database["public"]["Enums"]["sale_status"]
          unit_price_kobo: number
        }
        Update: {
          amount_kobo?: number
          created_at?: string
          created_by?: string | null
          customer_name?: string | null
          deleted_at?: string | null
          due_on?: string | null
          farm_id?: string
          id?: string
          note?: string | null
          order_id?: string | null
          product_id?: string
          quantity?: number
          sold_on?: string
          status?: Database["public"]["Enums"]["sale_status"]
          unit_price_kobo?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_farm_id_product_id_fkey"
            columns: ["farm_id", "product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["farm_id", "id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          farm_id: string
          id: string
          item_id: string
          kind: Database["public"]["Enums"]["movement_kind"]
          note: string | null
          occurred_at: string
          quantity: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id: string
          id?: string
          item_id: string
          kind: Database["public"]["Enums"]["movement_kind"]
          note?: string | null
          occurred_at?: string
          quantity: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          farm_id?: string
          id?: string
          item_id?: string
          kind?: Database["public"]["Enums"]["movement_kind"]
          note?: string | null
          occurred_at?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_farm_id_item_id_fkey"
            columns: ["farm_id", "item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["farm_id", "id"]
          },
        ]
      }
      tasks: {
        Row: {
          assigned_to: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          done_at: string | null
          done_by: string | null
          due_at: string | null
          farm_id: string
          field_id: string | null
          id: string
          livestock_group_id: string | null
          note: string | null
          priority: Database["public"]["Enums"]["task_priority"]
          title: string
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          done_at?: string | null
          done_by?: string | null
          due_at?: string | null
          farm_id: string
          field_id?: string | null
          id?: string
          livestock_group_id?: string | null
          note?: string | null
          priority?: Database["public"]["Enums"]["task_priority"]
          title: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          done_at?: string | null
          done_by?: string | null
          due_at?: string | null
          farm_id?: string
          field_id?: string | null
          id?: string
          livestock_group_id?: string | null
          note?: string | null
          priority?: Database["public"]["Enums"]["task_priority"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_done_by_fkey"
            columns: ["done_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_farm_id_assigned_to_fkey"
            columns: ["farm_id", "assigned_to"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["farm_id", "user_id"]
          },
          {
            foreignKeyName: "tasks_farm_id_field_id_fkey"
            columns: ["farm_id", "field_id"]
            isOneToOne: false
            referencedRelation: "fields"
            referencedColumns: ["farm_id", "id"]
          },
          {
            foreignKeyName: "tasks_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_farm_id_livestock_group_id_fkey"
            columns: ["farm_id", "livestock_group_id"]
            isOneToOne: false
            referencedRelation: "livestock_groups"
            referencedColumns: ["farm_id", "id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invite: { Args: { p_token: string }; Returns: string }
      approve_farm_request: {
        Args: {
          p_color_accent?: string
          p_color_primary?: string
          p_logo_url?: string
          p_request: string
        }
        Returns: string
      }
      create_farm: { Args: { p_name: string }; Returns: string }
      decline_farm_request: { Args: { p_request: string }; Returns: undefined }
      due_reminders: {
        Args: { p_key: string }
        Returns: {
          farm_id: string
          farm_name: string
          owner_emails: string[]
          owner_names: string[]
          salaries: Json
          vaccines: Json
        }[]
      }
      expenses_by_category: {
        Args: { p_farm: string; p_from: string; p_to: string }
        Returns: {
          category: string
          entries: number
          total_kobo: number
        }[]
      }
      expenses_weekly: {
        Args: { p_farm: string; p_weeks?: number }
        Returns: {
          entries: number
          total_kobo: number
          week_start: string
        }[]
      }
      farm_request_invites: {
        Args: never
        Returns: {
          accepted: boolean
          expires_at: string
          request_id: string
          token: string
        }[]
      }
      field_summary: {
        Args: { p_farm: string }
        Returns: {
          attention_count: number
          field_count: number
          ready_ha: number
          total_ha: number
          under_crop_ha: number
        }[]
      }
      get_invite: {
        Args: { p_token: string }
        Returns: {
          email: string
          farm_name: string
          invitee_name: string
          is_open: boolean
          role: Database["public"]["Enums"]["farm_role"]
        }[]
      }
      give_dose: {
        Args: {
          p_date?: string
          p_group: string
          p_id: string
          p_item?: string
          p_note?: string
          p_quantity?: number
          p_step: string
        }
        Returns: undefined
      }
      give_medicine: {
        Args: {
          p_date?: string
          p_group: string
          p_id: string
          p_item?: string
          p_note?: string
          p_quantity?: number
          p_reason?: string
          p_title: string
        }
        Returns: undefined
      }
      health_schedule: {
        Args: { p_farm: string }
        Returns: {
          dose_id: string
          due_from: string
          due_to: string
          given_by: string
          given_on: string
          group_id: string
          group_name: string
          item_id: string
          item_name: string
          item_unit: string
          kind: string
          remark: string
          route: string
          status: string
          step_id: string
          title: string
        }[]
      }
      lease_status: {
        Args: { p_farm: string }
        Returns: {
          amount_kobo: number
          ends_on: string
          frequency: string
          landlord: string
          landlord_phone: string
          last_paid_on: string
          lease_id: string
          name: string
          next_due: string
          note: string
          paid_kobo_year: number
          starts_on: string
          status: string
        }[]
      }
      livestock_daily: {
        Args: { p_farm: string; p_from: string; p_to: string }
        Returns: {
          day: string
          deaths: number
          eggs: number
        }[]
      }
      livestock_group_stats: {
        Args: { p_farm: string }
        Returns: {
          deaths_30d: number
          deaths_7d: number
          eggs_7d: number
          eggs_today: number
          group_id: string
          last_record_on: string
          last_weight_g: number
          lay_rate_7d: number
        }[]
      }
      livestock_summary: {
        Args: { p_farm: string }
        Returns: {
          groups: number
          head_count: number
          kind: string
          needs_attention: number
        }[]
      }
      low_stock_alerts: {
        Args: { p_farm: string }
        Returns: {
          days_left: number
          item_id: string
          name: string
          on_hand: number
          reorder_level: number
          unit: string
          used_per_day: number
        }[]
      }
      money_series: {
        Args: { p_farm: string; p_from: string; p_step: string; p_to: string }
        Returns: {
          bucket_end: string
          bucket_start: string
          expenses_kobo: number
          revenue_kobo: number
        }[]
      }
      monthly_totals: {
        Args: { p_farm: string; p_months?: number }
        Returns: {
          expenses_kobo: number
          month: string
          revenue_kobo: number
        }[]
      }
      nav_counts: {
        Args: { p_farm: string }
        Returns: {
          fields_attention: number
          low_stock: number
          open_tasks: number
          overdue_sales: number
        }[]
      }
      overview_alerts: {
        Args: { p_farm: string }
        Returns: {
          detail: string
          ref_id: string
          screen: string
          severity: string
          title: string
        }[]
      }
      pay_labour: {
        Args: {
          p_amount_kobo: number
          p_for?: string
          p_id: string
          p_method?: string
          p_note?: string
          p_paid_on?: string
          p_person: string
        }
        Returns: undefined
      }
      pay_lease: {
        Args: {
          p_amount_kobo: number
          p_id: string
          p_lease: string
          p_method?: string
          p_note?: string
          p_paid_on?: string
          p_period: string
        }
        Returns: undefined
      }
      pay_salary: {
        Args: {
          p_amount_kobo: number
          p_id: string
          p_method?: string
          p_note?: string
          p_paid_on?: string
          p_period: string
          p_person: string
        }
        Returns: undefined
      }
      payroll_month: {
        Args: { p_farm: string; p_month: string }
        Returns: {
          balance_kobo: number
          credit_kobo: number
          due_on: string
          job_title: string
          method: string
          monthly_kobo: number
          name: string
          over_kobo: number
          paid_kobo: number
          paid_on: string
          payment_id: string
          person_id: string
          status: string
        }[]
      }
      period_totals: {
        Args: { p_farm: string; p_from: string; p_to: string }
        Returns: {
          expense_count: number
          expenses_kobo: number
          revenue_kobo: number
          sales_count: number
          unpaid_kobo: number
        }[]
      }
      record_livestock_day: {
        Args: {
          p_avg_weight_g?: number
          p_date?: string
          p_deaths?: number
          p_eggs?: number
          p_eggs_broken?: number
          p_feed_item?: string
          p_feed_quantity?: number
          p_feed_stage?: string
          p_group: string
          p_id: string
          p_note?: string
        }
        Returns: undefined
      }
      request_farm: {
        Args: {
          p_best_time: string
          p_city: string
          p_color_accent: string
          p_color_primary: string
          p_contact_via: string
          p_email: string
          p_farm_name: string
          p_farm_types: string[]
          p_full_name: string
          p_logo_path?: string
          p_message: string
          p_phone: string
          p_state: string
          p_team_size: string
        }
        Returns: undefined
      }
      revenue_by_product: {
        Args: { p_farm: string; p_from: string; p_to: string }
        Returns: {
          name: string
          product_id: string
          quantity: number
          revenue_kobo: number
          unit: string
        }[]
      }
      sales_summary: {
        Args: { p_farm: string; p_from: string; p_to: string }
        Returns: {
          collected_kobo: number
          orders: number
          overdue_count: number
          overdue_kobo: number
          to_collect_kobo: number
        }[]
      }
      staff_activity: {
        Args: { p_farm: string; p_from: string; p_to: string }
        Returns: {
          animal_records: number
          doses: number
          expenses: number
          full_name: string
          job_title: string
          last_active: string
          role: Database["public"]["Enums"]["farm_role"]
          sales: number
          stock_entries: number
          tasks_done: number
          tasks_missed: number
          user_id: string
        }[]
      }
      staff_timeline: {
        Args: { p_farm: string; p_from: string; p_to: string; p_user: string }
        Returns: {
          amount_kobo: number
          at: string
          kind: string
          text: string
        }[]
      }
      stock_levels: {
        Args: { p_farm: string }
        Returns: {
          days_left: number
          is_low: boolean
          item_id: string
          last_movement_at: string
          name: string
          on_hand: number
          reorder_level: number
          unit: string
          used_per_day: number
        }[]
      }
      task_summary: {
        Args: { p_farm: string }
        Returns: {
          done_today: number
          due_today: number
          open_count: number
          overdue_count: number
        }[]
      }
      void_dose: { Args: { p_id: string }; Returns: undefined }
      void_labour_payment: { Args: { p_id: string }; Returns: undefined }
      void_lease_payment: { Args: { p_id: string }; Returns: undefined }
      void_livestock_record: { Args: { p_id: string }; Returns: undefined }
      void_salary_payment: { Args: { p_id: string }; Returns: undefined }
    }
    Enums: {
      audit_action: "update" | "delete" | "restore" | "hard_delete"
      farm_request_status: "new" | "approved" | "declined"
      farm_role: "owner" | "manager" | "worker"
      field_stage: "growing" | "ready" | "fallow" | "attention"
      livestock_status: "healthy" | "watch" | "attention"
      movement_kind: "in" | "out" | "adjust"
      sale_status: "pending" | "paid" | "delivered"
      task_priority: "high" | "medium" | "low"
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
      audit_action: ["update", "delete", "restore", "hard_delete"],
      farm_request_status: ["new", "approved", "declined"],
      farm_role: ["owner", "manager", "worker"],
      field_stage: ["growing", "ready", "fallow", "attention"],
      livestock_status: ["healthy", "watch", "attention"],
      movement_kind: ["in", "out", "adjust"],
      sale_status: ["pending", "paid", "delivered"],
      task_priority: ["high", "medium", "low"],
    },
  },
} as const

