export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: { Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json }; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      admin_allowlist: {
        Row: {
          added_at: string;
          email: string;
        };
        ComputedFields: never;
        Insert: {
          added_at?: string;
          email: string;
        };
        Update: {
          added_at?: string;
          email?: string;
        };
        Relationships: [];
      };
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          entity: string;
          entity_id: string | null;
          id: number;
          metadata: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          entity: string;
          entity_id?: string | null;
          id?: never;
          metadata?: NonNullable<Json>;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          entity?: string;
          entity_id?: string | null;
          id?: never;
          metadata?: NonNullable<Json>;
        };
        Relationships: [];
      };
      authorized_pickups: {
        Row: {
          created_at: string;
          household_id: string;
          id: string;
          name: string;
          phone: string | null;
          photo_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          household_id: string;
          id?: string;
          name: string;
          phone?: string | null;
          photo_url?: string | null;
        };
        Update: {
          created_at?: string;
          household_id?: string;
          id?: string;
          name?: string;
          phone?: string | null;
          photo_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "authorized_pickups_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      camp_org_private: {
        Row: {
          camp_org_id: string;
          commission_pct: number;
          ein: string | null;
          legal_name: string | null;
          notes: string | null;
          stripe_account_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          camp_org_id: string;
          commission_pct?: number;
          ein?: string | null;
          legal_name?: string | null;
          notes?: string | null;
          stripe_account_id?: string | null;
          updated_at?: string;
        };
        Update: {
          camp_org_id?: string;
          commission_pct?: number;
          ein?: string | null;
          legal_name?: string | null;
          notes?: string | null;
          stripe_account_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "camp_org_private_camp_org_id_fkey";
            columns: ["camp_org_id"];
            isOneToOne: true;
            referencedRelation: "camp_orgs";
            referencedColumns: ["id"];
          },
        ];
      };
      camp_orgs: {
        Row: {
          background_checks: boolean;
          claimed_at: string | null;
          claimed_by_user_id: string | null;
          created_at: string;
          data_confidence: string | null;
          description: string | null;
          email: string | null;
          external_url: string | null;
          financial_aid_note: string | null;
          has_financial_aid: boolean;
          id: string;
          insurance_on_file: boolean;
          is_demo: boolean;
          is_featured: boolean;
          is_nonprofit: boolean;
          last_verified_at: string | null;
          license_number: string | null;
          listing_status: string;
          logo_url: string | null;
          name: string;
          operator_type: string | null;
          phone: string | null;
          photos: string[];
          slug: string;
          source_url: string | null;
          staff_ratio: string | null;
          status: string;
          updated_at: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          background_checks?: boolean;
          claimed_at?: string | null;
          claimed_by_user_id?: string | null;
          created_at?: string;
          data_confidence?: string | null;
          description?: string | null;
          email?: string | null;
          external_url?: string | null;
          financial_aid_note?: string | null;
          has_financial_aid?: boolean;
          id?: string;
          insurance_on_file?: boolean;
          is_demo?: boolean;
          is_featured?: boolean;
          is_nonprofit?: boolean;
          last_verified_at?: string | null;
          license_number?: string | null;
          listing_status?: string;
          logo_url?: string | null;
          name: string;
          operator_type?: string | null;
          phone?: string | null;
          photos?: string[];
          slug: string;
          source_url?: string | null;
          staff_ratio?: string | null;
          status?: string;
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          background_checks?: boolean;
          claimed_at?: string | null;
          claimed_by_user_id?: string | null;
          created_at?: string;
          data_confidence?: string | null;
          description?: string | null;
          email?: string | null;
          external_url?: string | null;
          financial_aid_note?: string | null;
          has_financial_aid?: boolean;
          id?: string;
          insurance_on_file?: boolean;
          is_demo?: boolean;
          is_featured?: boolean;
          is_nonprofit?: boolean;
          last_verified_at?: string | null;
          license_number?: string | null;
          listing_status?: string;
          logo_url?: string | null;
          name?: string;
          operator_type?: string | null;
          phone?: string | null;
          photos?: string[];
          slug?: string;
          source_url?: string | null;
          staff_ratio?: string | null;
          status?: string;
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [];
      };
      camp_staff: {
        Row: {
          camp_org_id: string;
          created_at: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          camp_org_id: string;
          created_at?: string;
          role: string;
          user_id: string;
        };
        Update: {
          camp_org_id?: string;
          created_at?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "camp_staff_camp_org_id_fkey";
            columns: ["camp_org_id"];
            isOneToOne: false;
            referencedRelation: "camp_orgs";
            referencedColumns: ["id"];
          },
        ];
      };
      cart_items: {
        Row: {
          addon_ids: string[];
          cart_id: string;
          child_id: string;
          created_at: string;
          id: string;
          price_cents: number;
          session_id: string;
        };
        ComputedFields: never;
        Insert: {
          addon_ids?: string[];
          cart_id: string;
          child_id: string;
          created_at?: string;
          id?: string;
          price_cents: number;
          session_id: string;
        };
        Update: {
          addon_ids?: string[];
          cart_id?: string;
          child_id?: string;
          created_at?: string;
          id?: string;
          price_cents?: number;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey";
            columns: ["cart_id"];
            isOneToOne: false;
            referencedRelation: "carts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cart_items_child_id_fkey";
            columns: ["child_id"];
            isOneToOne: false;
            referencedRelation: "children";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cart_items_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      carts: {
        Row: {
          created_at: string;
          household_id: string;
          id: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          household_id: string;
          id?: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          household_id?: string;
          id?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "carts_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      child_documents: {
        Row: {
          child_id: string;
          created_at: string;
          expires_on: string | null;
          file_name: string | null;
          file_path: string;
          id: string;
          type: string;
        };
        ComputedFields: never;
        Insert: {
          child_id: string;
          created_at?: string;
          expires_on?: string | null;
          file_name?: string | null;
          file_path: string;
          id?: string;
          type: string;
        };
        Update: {
          child_id?: string;
          created_at?: string;
          expires_on?: string | null;
          file_name?: string | null;
          file_path?: string;
          id?: string;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "child_documents_child_id_fkey";
            columns: ["child_id"];
            isOneToOne: false;
            referencedRelation: "children";
            referencedColumns: ["id"];
          },
        ];
      };
      child_health: {
        Row: {
          child_id: string;
          data_encrypted: string;
          last_reviewed_at: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          child_id: string;
          data_encrypted: string;
          last_reviewed_at?: string | null;
          updated_at?: string;
        };
        Update: {
          child_id?: string;
          data_encrypted?: string;
          last_reviewed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "child_health_child_id_fkey";
            columns: ["child_id"];
            isOneToOne: true;
            referencedRelation: "children";
            referencedColumns: ["id"];
          },
        ];
      };
      children: {
        Row: {
          color: string | null;
          created_at: string;
          dob: string;
          first: string;
          gender: string | null;
          grade: number | null;
          household_id: string;
          id: string;
          last: string;
          photo_url: string | null;
          preferred_name: string | null;
          school: string | null;
          tshirt_size: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string | null;
          created_at?: string;
          dob: string;
          first: string;
          gender?: string | null;
          grade?: number | null;
          household_id: string;
          id?: string;
          last: string;
          photo_url?: string | null;
          preferred_name?: string | null;
          school?: string | null;
          tshirt_size?: string | null;
          updated_at?: string;
        };
        Update: {
          color?: string | null;
          created_at?: string;
          dob?: string;
          first?: string;
          gender?: string | null;
          grade?: number | null;
          household_id?: string;
          id?: string;
          last?: string;
          photo_url?: string | null;
          preferred_name?: string | null;
          school?: string | null;
          tshirt_size?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "children_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      commission_statements: {
        Row: {
          camp_org_id: string;
          created_at: string;
          fee_cents: number;
          gross_cents: number;
          id: string;
          period_end: string;
          period_start: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          camp_org_id: string;
          created_at?: string;
          fee_cents?: number;
          gross_cents?: number;
          id?: string;
          period_end: string;
          period_start: string;
          status?: string;
        };
        Update: {
          camp_org_id?: string;
          created_at?: string;
          fee_cents?: number;
          gross_cents?: number;
          id?: string;
          period_end?: string;
          period_start?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "commission_statements_camp_org_id_fkey";
            columns: ["camp_org_id"];
            isOneToOne: false;
            referencedRelation: "camp_orgs";
            referencedColumns: ["id"];
          },
        ];
      };
      discounts: {
        Row: {
          active: boolean;
          camp_org_id: string;
          code: string | null;
          created_at: string;
          id: string;
          rules: NonNullable<Json>;
          type: string;
          value: number;
          value_type: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          camp_org_id: string;
          code?: string | null;
          created_at?: string;
          id?: string;
          rules?: NonNullable<Json>;
          type: string;
          value: number;
          value_type: string;
        };
        Update: {
          active?: boolean;
          camp_org_id?: string;
          code?: string | null;
          created_at?: string;
          id?: string;
          rules?: NonNullable<Json>;
          type?: string;
          value?: number;
          value_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "discounts_camp_org_id_fkey";
            columns: ["camp_org_id"];
            isOneToOne: false;
            referencedRelation: "camp_orgs";
            referencedColumns: ["id"];
          },
        ];
      };
      emergency_contacts: {
        Row: {
          can_pick_up: boolean;
          created_at: string;
          household_id: string;
          id: string;
          name: string;
          phone: string;
          relationship: string | null;
        };
        ComputedFields: never;
        Insert: {
          can_pick_up?: boolean;
          created_at?: string;
          household_id: string;
          id?: string;
          name: string;
          phone: string;
          relationship?: string | null;
        };
        Update: {
          can_pick_up?: boolean;
          created_at?: string;
          household_id?: string;
          id?: string;
          name?: string;
          phone?: string;
          relationship?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "emergency_contacts_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      guardians: {
        Row: {
          created_at: string;
          email: string | null;
          first: string;
          household_id: string;
          id: string;
          is_primary: boolean;
          last: string;
          phone: string | null;
          relationship: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          first: string;
          household_id: string;
          id?: string;
          is_primary?: boolean;
          last: string;
          phone?: string | null;
          relationship?: string | null;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          first?: string;
          household_id?: string;
          id?: string;
          is_primary?: boolean;
          last?: string;
          phone?: string | null;
          relationship?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "guardians_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      household_members: {
        Row: {
          created_at: string;
          household_id: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          household_id: string;
          role: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          household_id?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "household_members_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      households: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          is_demo: boolean;
          lat: number | null;
          lng: number | null;
          name: string;
          primary_address: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_demo?: boolean;
          lat?: number | null;
          lng?: number | null;
          name: string;
          primary_address?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_demo?: boolean;
          lat?: number | null;
          lng?: number | null;
          name?: string;
          primary_address?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      interest_flags: {
        Row: {
          afterschool_interest: boolean;
          carpool_interest: boolean;
          household_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          afterschool_interest?: boolean;
          carpool_interest?: boolean;
          household_id: string;
          updated_at?: string;
        };
        Update: {
          afterschool_interest?: boolean;
          carpool_interest?: boolean;
          household_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "interest_flags_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: true;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      locations: {
        Row: {
          ada_features: string[];
          address: string | null;
          area: string | null;
          camp_org_id: string;
          city: string | null;
          created_at: string;
          geog: unknown;
          id: string;
          lat: number | null;
          lng: number | null;
          location_precision: string;
          name: string;
          parking_notes: string | null;
          sort: number;
          transit_notes: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ada_features?: string[];
          address?: string | null;
          area?: string | null;
          camp_org_id: string;
          city?: string | null;
          created_at?: string;
          geog?: never;
          id?: string;
          lat?: number | null;
          lng?: number | null;
          location_precision?: string;
          name: string;
          parking_notes?: string | null;
          sort?: number;
          transit_notes?: string | null;
          updated_at?: string;
        };
        Update: {
          ada_features?: string[];
          address?: string | null;
          area?: string | null;
          camp_org_id?: string;
          city?: string | null;
          created_at?: string;
          geog?: never;
          id?: string;
          lat?: number | null;
          lng?: number | null;
          location_precision?: string;
          name?: string;
          parking_notes?: string | null;
          sort?: number;
          transit_notes?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "locations_camp_org_id_fkey";
            columns: ["camp_org_id"];
            isOneToOne: false;
            referencedRelation: "camp_orgs";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          audience: string;
          body: string;
          camp_org_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          program_id: string | null;
          scheduled_for: string | null;
          sent_at: string | null;
          session_id: string | null;
          subject: string;
        };
        ComputedFields: never;
        Insert: {
          audience: string;
          body: string;
          camp_org_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          program_id?: string | null;
          scheduled_for?: string | null;
          sent_at?: string | null;
          session_id?: string | null;
          subject: string;
        };
        Update: {
          audience?: string;
          body?: string;
          camp_org_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          program_id?: string | null;
          scheduled_for?: string | null;
          sent_at?: string | null;
          session_id?: string | null;
          subject?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_camp_org_id_fkey";
            columns: ["camp_org_id"];
            isOneToOne: false;
            referencedRelation: "camp_orgs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          created_at: string;
          household_id: string;
          id: string;
          status: string;
          total_cents: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          household_id: string;
          id?: string;
          status?: string;
          total_cents: number;
        };
        Update: {
          created_at?: string;
          household_id?: string;
          id?: string;
          status?: string;
          total_cents?: number;
        };
        Relationships: [
          {
            foreignKeyName: "orders_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_settings: {
        Row: {
          camp_child_access_months: number;
          default_commission_pct: number;
          id: boolean;
          nonprofit_commission_pct: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          camp_child_access_months?: number;
          default_commission_pct?: number;
          id?: boolean;
          nonprofit_commission_pct?: number;
          updated_at?: string;
        };
        Update: {
          camp_child_access_months?: number;
          default_commission_pct?: number;
          id?: boolean;
          nonprofit_commission_pct?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string;
          full_name: string | null;
          id: string;
          role: Database["public"]["Enums"]["user_role"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          full_name?: string | null;
          id: string;
          role?: Database["public"]["Enums"]["user_role"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          full_name?: string | null;
          id?: string;
          role?: Database["public"]["Enums"]["user_role"];
          updated_at?: string;
        };
        Relationships: [];
      };
      program_questions: {
        Row: {
          program_id: string;
          question_id: string;
          required: boolean | null;
          sort: number;
        };
        ComputedFields: never;
        Insert: {
          program_id: string;
          question_id: string;
          required?: boolean | null;
          sort?: number;
        };
        Update: {
          program_id?: string;
          question_id?: string;
          required?: boolean | null;
          sort?: number;
        };
        Relationships: [
          {
            foreignKeyName: "program_questions_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "program_questions_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
      programs: {
        Row: {
          ada_features: string[];
          ages_display: string | null;
          camp_org_id: string;
          camp_types: string[];
          cancellation_policy: string | null;
          copied_from_program_id: string | null;
          created_at: string;
          day_or_overnight: string | null;
          deposit_cents: number | null;
          description: string | null;
          gender: string;
          id: string;
          inclusion_notes: string | null;
          licensed_childcare: boolean;
          location_id: string | null;
          max_age: number | null;
          max_grade: number | null;
          meals_provided: boolean;
          min_age: number | null;
          min_grade: number | null;
          name: string;
          photos: string[];
          program_kind: string;
          schedule_notes: string | null;
          search_vector: unknown;
          season: string;
          skill_level: string | null;
          slug: string;
          sports: string[];
          status: string;
          transportation: boolean;
          updated_at: string;
          what_to_bring: string | null;
        };
        ComputedFields: never;
        Insert: {
          ada_features?: string[];
          ages_display?: string | null;
          camp_org_id: string;
          camp_types?: string[];
          cancellation_policy?: string | null;
          copied_from_program_id?: string | null;
          created_at?: string;
          day_or_overnight?: string | null;
          deposit_cents?: number | null;
          description?: string | null;
          gender?: string;
          id?: string;
          inclusion_notes?: string | null;
          licensed_childcare?: boolean;
          location_id?: string | null;
          max_age?: number | null;
          max_grade?: number | null;
          meals_provided?: boolean;
          min_age?: number | null;
          min_grade?: number | null;
          name: string;
          photos?: string[];
          program_kind?: string;
          schedule_notes?: string | null;
          search_vector?: unknown;
          season?: string;
          skill_level?: string | null;
          slug: string;
          sports?: string[];
          status?: string;
          transportation?: boolean;
          updated_at?: string;
          what_to_bring?: string | null;
        };
        Update: {
          ada_features?: string[];
          ages_display?: string | null;
          camp_org_id?: string;
          camp_types?: string[];
          cancellation_policy?: string | null;
          copied_from_program_id?: string | null;
          created_at?: string;
          day_or_overnight?: string | null;
          deposit_cents?: number | null;
          description?: string | null;
          gender?: string;
          id?: string;
          inclusion_notes?: string | null;
          licensed_childcare?: boolean;
          location_id?: string | null;
          max_age?: number | null;
          max_grade?: number | null;
          meals_provided?: boolean;
          min_age?: number | null;
          min_grade?: number | null;
          name?: string;
          photos?: string[];
          program_kind?: string;
          schedule_notes?: string | null;
          search_vector?: unknown;
          season?: string;
          skill_level?: string | null;
          slug?: string;
          sports?: string[];
          status?: string;
          transportation?: boolean;
          updated_at?: string;
          what_to_bring?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "programs_camp_org_id_fkey";
            columns: ["camp_org_id"];
            isOneToOne: false;
            referencedRelation: "camp_orgs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "programs_copied_from_program_id_fkey";
            columns: ["copied_from_program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "programs_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      questions: {
        Row: {
          camp_org_id: string | null;
          created_at: string;
          id: string;
          key: string | null;
          label: string;
          options: Json | null;
          required: boolean;
          scope: string;
          type: string;
        };
        ComputedFields: never;
        Insert: {
          camp_org_id?: string | null;
          created_at?: string;
          id?: string;
          key?: string | null;
          label: string;
          options?: Json | null;
          required?: boolean;
          scope: string;
          type: string;
        };
        Update: {
          camp_org_id?: string | null;
          created_at?: string;
          id?: string;
          key?: string | null;
          label?: string;
          options?: Json | null;
          required?: boolean;
          scope?: string;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "questions_camp_org_id_fkey";
            columns: ["camp_org_id"];
            isOneToOne: false;
            referencedRelation: "camp_orgs";
            referencedColumns: ["id"];
          },
        ];
      };
      registrations: {
        Row: {
          addon_ids: string[];
          answers: NonNullable<Json>;
          checked_in_dates: string[];
          checked_out_dates: string[];
          child_id: string;
          commission_cents: number;
          created_at: string;
          discount_cents: number;
          id: string;
          order_id: string | null;
          price_cents: number;
          session_id: string;
          status: string;
          stripe_payment_intent_id: string | null;
          updated_at: string;
          waiver_signatures: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          addon_ids?: string[];
          answers?: NonNullable<Json>;
          checked_in_dates?: string[];
          checked_out_dates?: string[];
          child_id: string;
          commission_cents?: number;
          created_at?: string;
          discount_cents?: number;
          id?: string;
          order_id?: string | null;
          price_cents?: number;
          session_id: string;
          status?: string;
          stripe_payment_intent_id?: string | null;
          updated_at?: string;
          waiver_signatures?: NonNullable<Json>;
        };
        Update: {
          addon_ids?: string[];
          answers?: NonNullable<Json>;
          checked_in_dates?: string[];
          checked_out_dates?: string[];
          child_id?: string;
          commission_cents?: number;
          created_at?: string;
          discount_cents?: number;
          id?: string;
          order_id?: string | null;
          price_cents?: number;
          session_id?: string;
          status?: string;
          stripe_payment_intent_id?: string | null;
          updated_at?: string;
          waiver_signatures?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "registrations_child_id_fkey";
            columns: ["child_id"];
            isOneToOne: false;
            referencedRelation: "children";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "registrations_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "registrations_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          body: string | null;
          created_at: string;
          household_id: string;
          id: string;
          program_id: string;
          rating: number;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          household_id: string;
          id?: string;
          program_id: string;
          rating: number;
          status?: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          household_id?: string;
          id?: string;
          program_id?: string;
          rating?: number;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_camps: {
        Row: {
          created_at: string;
          household_id: string;
          planned_weeks: string[];
          program_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          household_id: string;
          planned_weeks?: string[];
          program_id: string;
        };
        Update: {
          created_at?: string;
          household_id?: string;
          planned_weeks?: string[];
          program_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saved_camps_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "saved_camps_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_searches: {
        Row: {
          created_at: string;
          filters: NonNullable<Json>;
          household_id: string;
          id: string;
          name: string;
          notify: boolean;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          filters?: NonNullable<Json>;
          household_id: string;
          id?: string;
          name: string;
          notify?: boolean;
        };
        Update: {
          created_at?: string;
          filters?: NonNullable<Json>;
          household_id?: string;
          id?: string;
          name?: string;
          notify?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "saved_searches_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      session_addons: {
        Row: {
          capacity: number | null;
          created_at: string;
          end_time: string | null;
          id: string;
          kind: string;
          name: string;
          price_cents: number;
          session_id: string;
          start_time: string | null;
        };
        ComputedFields: never;
        Insert: {
          capacity?: number | null;
          created_at?: string;
          end_time?: string | null;
          id?: string;
          kind: string;
          name: string;
          price_cents: number;
          session_id: string;
          start_time?: string | null;
        };
        Update: {
          capacity?: number | null;
          created_at?: string;
          end_time?: string | null;
          id?: string;
          kind?: string;
          name?: string;
          price_cents?: number;
          session_id?: string;
          start_time?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "session_addons_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      sessions: {
        Row: {
          capacity: number;
          created_at: string;
          days_of_week: number[];
          early_bird_deadline: string | null;
          early_bird_price_cents: number | null;
          end_date: string;
          end_time: string | null;
          held_spots: number;
          id: string;
          name: string;
          price_cents: number;
          program_id: string;
          registration_closes_at: string | null;
          registration_opens_at: string | null;
          schedule_type: string;
          start_date: string;
          start_time: string | null;
          status: string;
          updated_at: string;
          waitlist_capacity: number;
        };
        ComputedFields: never;
        Insert: {
          capacity: number;
          created_at?: string;
          days_of_week?: number[];
          early_bird_deadline?: string | null;
          early_bird_price_cents?: number | null;
          end_date: string;
          end_time?: string | null;
          held_spots?: number;
          id?: string;
          name: string;
          price_cents: number;
          program_id: string;
          registration_closes_at?: string | null;
          registration_opens_at?: string | null;
          schedule_type?: string;
          start_date: string;
          start_time?: string | null;
          status?: string;
          updated_at?: string;
          waitlist_capacity?: number;
        };
        Update: {
          capacity?: number;
          created_at?: string;
          days_of_week?: number[];
          early_bird_deadline?: string | null;
          early_bird_price_cents?: number | null;
          end_date?: string;
          end_time?: string | null;
          held_spots?: number;
          id?: string;
          name?: string;
          price_cents?: number;
          program_id?: string;
          registration_closes_at?: string | null;
          registration_opens_at?: string | null;
          schedule_type?: string;
          start_date?: string;
          start_time?: string | null;
          status?: string;
          updated_at?: string;
          waitlist_capacity?: number;
        };
        Relationships: [
          {
            foreignKeyName: "sessions_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
        ];
      };
      waitlist_entries: {
        Row: {
          child_id: string;
          created_at: string;
          expires_at: string | null;
          id: string;
          offered_at: string | null;
          position: number;
          session_id: string;
        };
        ComputedFields: never;
        Insert: {
          child_id: string;
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          offered_at?: string | null;
          position: number;
          session_id: string;
        };
        Update: {
          child_id?: string;
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          offered_at?: string | null;
          position?: number;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "waitlist_entries_child_id_fkey";
            columns: ["child_id"];
            isOneToOne: false;
            referencedRelation: "children";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "waitlist_entries_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      waivers: {
        Row: {
          active: boolean;
          body_md: string;
          camp_org_id: string;
          created_at: string;
          id: string;
          requires_signature: boolean;
          title: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          body_md: string;
          camp_org_id: string;
          created_at?: string;
          id?: string;
          requires_signature?: boolean;
          title: string;
          version?: number;
        };
        Update: {
          active?: boolean;
          body_md?: string;
          camp_org_id?: string;
          created_at?: string;
          id?: string;
          requires_signature?: boolean;
          title?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "waivers_camp_org_id_fkey";
            columns: ["camp_org_id"];
            isOneToOne: false;
            referencedRelation: "camp_orgs";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      camp_can_view_child: { Args: { p_child: string }; Returns: boolean };
      camp_can_view_household: { Args: { p_household: string }; Returns: boolean };
      camp_is_live: { Args: { p_camp: string }; Returns: boolean };
      camp_of_program: { Args: { p_program: string }; Returns: string };
      camp_of_session: { Args: { p_session: string }; Returns: string };
      can_view_child: { Args: { p_child: string }; Returns: boolean };
      child_health_fields: { Args: Record<PropertyKey, never>; Returns: string[] };
      child_health_key: { Args: Record<PropertyKey, never>; Returns: string };
      current_role_name: { Args: Record<PropertyKey, never>; Returns: Database["public"]["Enums"]["user_role"] };
      get_child_health: { Args: { p_child: string }; Returns: Json };
      has_camp_role: { Args: { p_camp: string; p_roles?: string[] }; Returns: boolean };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_family_user: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_household_member: { Args: { p_household: string }; Returns: boolean };
      is_household_owner: { Args: { p_household: string }; Returns: boolean };
      is_service_role: { Args: Record<PropertyKey, never>; Returns: boolean };
      my_household_ids: { Args: Record<PropertyKey, never>; Returns: string[] };
      program_is_public: { Args: { p_program: string }; Returns: boolean };
      program_search_document: {
        Args: {
          camp_name: string;
          p: Omit<
            Database["public"]["Tables"]["programs"]["Row"],
            Database["public"]["Tables"]["programs"]["ComputedFields"]
          >;
        };
        Returns: unknown;
      };
      slugify: { Args: { value: string }; Returns: string };
      upsert_child_health: { Args: { p_child: string; p_data: Json; p_mark_reviewed?: boolean }; Returns: undefined };
      valid_ada_features: { Args: { features: string[] }; Returns: boolean };
      valid_camp_types: { Args: { types: string[] }; Returns: boolean };
      write_audit: {
        Args: { p_action: string; p_entity: string; p_entity_id: string; p_metadata?: Json };
        Returns: undefined;
      };
    };
    Enums: {
      user_role: "family_owner" | "family_member" | "camp_owner" | "camp_manager" | "camp_staff" | "admin";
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
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      user_role: ["family_owner", "family_member", "camp_owner", "camp_manager", "camp_staff", "admin"],
    },
  },
} as const;
