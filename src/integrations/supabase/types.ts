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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value: Json
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      assignment_submissions: {
        Row: {
          ai_percent: number | null
          assignment_id: string
          attempt: number
          check_id: string | null
          created_at: string
          decided_at: string | null
          file_name: string | null
          id: string
          originality_percent: number | null
          status: string
          student_name: string
          student_user_id: string | null
          teacher_comment: string | null
        }
        Insert: {
          ai_percent?: number | null
          assignment_id: string
          attempt?: number
          check_id?: string | null
          created_at?: string
          decided_at?: string | null
          file_name?: string | null
          id?: string
          originality_percent?: number | null
          status?: string
          student_name: string
          student_user_id?: string | null
          teacher_comment?: string | null
        }
        Update: {
          ai_percent?: number | null
          assignment_id?: string
          attempt?: number
          check_id?: string | null
          created_at?: string
          decided_at?: string | null
          file_name?: string | null
          id?: string
          originality_percent?: number | null
          status?: string
          student_name?: string
          student_user_id?: string | null
          teacher_comment?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assignment_submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          code: string
          created_at: string
          deadline: string | null
          doc_type: string
          group_name: string | null
          id: string
          max_attempts: number
          org_id: string | null
          show_result_to_student: boolean
          status: string
          teacher_id: string
          title: string
        }
        Insert: {
          code: string
          created_at?: string
          deadline?: string | null
          doc_type?: string
          group_name?: string | null
          id?: string
          max_attempts?: number
          org_id?: string | null
          show_result_to_student?: boolean
          status?: string
          teacher_id: string
          title: string
        }
        Update: {
          code?: string
          created_at?: string
          deadline?: string | null
          doc_type?: string
          group_name?: string | null
          id?: string
          max_attempts?: number
          org_id?: string | null
          show_result_to_student?: boolean
          status?: string
          teacher_id?: string
          title?: string
        }
        Relationships: []
      }
      banned_users: {
        Row: {
          banned_at: string
          banned_by: string | null
          id: string
          reason: string | null
          user_id: string
        }
        Insert: {
          banned_at?: string
          banned_by?: string | null
          id?: string
          reason?: string | null
          user_id: string
        }
        Update: {
          banned_at?: string
          banned_by?: string | null
          id?: string
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      bonus_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          kind: string
          ref_user_id: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          kind: string
          ref_user_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          ref_user_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      check_history: {
        Row: {
          ai_percent: number | null
          author_name: string | null
          certificate_url: string | null
          created_at: string
          doc_type: string
          file_name: string
          hidden_at: string | null
          id: string
          org_id: string | null
          originality_percent: number | null
          price: number
          report_url: string | null
          user_id: string
        }
        Insert: {
          ai_percent?: number | null
          author_name?: string | null
          certificate_url?: string | null
          created_at?: string
          doc_type: string
          file_name: string
          hidden_at?: string | null
          id?: string
          org_id?: string | null
          originality_percent?: number | null
          price?: number
          report_url?: string | null
          user_id: string
        }
        Update: {
          ai_percent?: number | null
          author_name?: string | null
          certificate_url?: string | null
          created_at?: string
          doc_type?: string
          file_name?: string
          hidden_at?: string | null
          id?: string
          org_id?: string | null
          originality_percent?: number | null
          price?: number
          report_url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      commercial_offers: {
        Row: {
          checks_per_student: number
          contact_email: string | null
          contact_person: string
          contact_phone: string | null
          contact_position: string | null
          created_at: string
          docx_path: string | null
          id: string
          offer_number: string
          pdf_path: string | null
          price_per_check: number
          students_count: number
          total_price: number
          university_name: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          checks_per_student?: number
          contact_email?: string | null
          contact_person: string
          contact_phone?: string | null
          contact_position?: string | null
          created_at?: string
          docx_path?: string | null
          id?: string
          offer_number: string
          pdf_path?: string | null
          price_per_check?: number
          students_count: number
          total_price: number
          university_name: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          checks_per_student?: number
          contact_email?: string | null
          contact_person?: string
          contact_phone?: string | null
          contact_position?: string | null
          created_at?: string
          docx_path?: string | null
          id?: string
          offer_number?: string
          pdf_path?: string | null
          price_per_check?: number
          students_count?: number
          total_price?: number
          university_name?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      document_fingerprints: {
        Row: {
          check_id: string | null
          created_at: string
          doc_type: string | null
          file_name: string
          full_hash: string
          id: string
          shingles: string[]
          text_length: number
          user_id: string
        }
        Insert: {
          check_id?: string | null
          created_at?: string
          doc_type?: string | null
          file_name: string
          full_hash: string
          id?: string
          shingles?: string[]
          text_length?: number
          user_id: string
        }
        Update: {
          check_id?: string | null
          created_at?: string
          doc_type?: string | null
          file_name?: string
          full_hash?: string
          id?: string
          shingles?: string[]
          text_length?: number
          user_id?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      humanize_history: {
        Row: {
          created_at: string
          humanized_text: string
          id: string
          language: string
          original_text: string
          price: number
          style: string
          user_id: string
          word_count: number
        }
        Insert: {
          created_at?: string
          humanized_text: string
          id?: string
          language?: string
          original_text: string
          price?: number
          style?: string
          user_id: string
          word_count?: number
        }
        Update: {
          created_at?: string
          humanized_text?: string
          id?: string
          language?: string
          original_text?: string
          price?: number
          style?: string
          user_id?: string
          word_count?: number
        }
        Relationships: []
      }
      organization_inquiries: {
        Row: {
          contact_name: string | null
          created_at: string
          email: string | null
          id: string
          message: string | null
          organization_name: string
          phone: string
          status: string
        }
        Insert: {
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          message?: string | null
          organization_name: string
          phone: string
          status?: string
        }
        Update: {
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          message?: string | null
          organization_name?: string
          phone?: string
          status?: string
        }
        Relationships: []
      }
      organization_members: {
        Row: {
          added_by: string | null
          created_at: string
          full_name: string | null
          id: string
          org_id: string
          phone: string | null
          role: string
          user_id: string
        }
        Insert: {
          added_by?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          org_id: string
          phone?: string | null
          role?: string
          user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          org_id?: string
          phone?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: string | null
          bank_account: string | null
          check_quota: number
          checks_per_student: number
          checks_used: number
          contact_person: string | null
          contact_phone: string | null
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          inn: string | null
          is_test: boolean
          mfo: string | null
          name: string
          notes: string | null
          price: number
          short_name: string | null
          starts_at: string
          status: string
          student_count: number
          updated_at: string
        }
        Insert: {
          address?: string | null
          bank_account?: string | null
          check_quota?: number
          checks_per_student?: number
          checks_used?: number
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          inn?: string | null
          is_test?: boolean
          mfo?: string | null
          name: string
          notes?: string | null
          price?: number
          short_name?: string | null
          starts_at?: string
          status?: string
          student_count?: number
          updated_at?: string
        }
        Update: {
          address?: string | null
          bank_account?: string | null
          check_quota?: number
          checks_per_student?: number
          checks_used?: number
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          inn?: string | null
          is_test?: boolean
          mfo?: string | null
          name?: string
          notes?: string | null
          price?: number
          short_name?: string | null
          starts_at?: string
          status?: string
          student_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      otp_telegram_tokens: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          phone: string
          token: string
          used: boolean
        }
        Insert: {
          code: string
          created_at?: string
          expires_at: string
          phone: string
          token: string
          used?: boolean
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          phone?: string
          token?: string
          used?: boolean
        }
        Relationships: []
      }
      payme_invoices: {
        Row: {
          amount: number
          created_at: string
          expires_at: string
          id: string
          plan: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          expires_at?: string
          id?: string
          plan?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          expires_at?: string
          id?: string
          plan?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payme_transactions: {
        Row: {
          amount: number
          cancel_time: number
          create_time: number
          created_at: string
          id: string
          paycom_time: number
          paycom_time_datetime: string
          paycom_transaction_id: string
          perform_time: number
          reason: number | null
          receipt_id: string | null
          state: number
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          cancel_time?: number
          create_time?: number
          created_at?: string
          id?: string
          paycom_time: number
          paycom_time_datetime: string
          paycom_transaction_id: string
          perform_time?: number
          reason?: number | null
          receipt_id?: string | null
          state?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          cancel_time?: number
          create_time?: number
          created_at?: string
          id?: string
          paycom_time?: number
          paycom_time_datetime?: string
          paycom_transaction_id?: string
          perform_time?: number
          reason?: number | null
          receipt_id?: string | null
          state?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      phone_otps: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          id: string
          phone: string
          verified: boolean
        }
        Insert: {
          code: string
          created_at?: string
          expires_at: string
          id?: string
          phone: string
          verified?: boolean
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          phone?: string
          verified?: boolean
        }
        Relationships: []
      }
      professional_orders: {
        Row: {
          admin_note: string | null
          completed_at: string | null
          created_at: string
          id: string
          original_file_name: string | null
          original_file_path: string | null
          paid_at: string | null
          price: number
          result_file_name: string | null
          result_file_path: string | null
          source_check_id: string | null
          status: string
          target_originality: number
          updated_at: string
          user_id: string
          user_phone: string | null
          user_telegram: string | null
        }
        Insert: {
          admin_note?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          original_file_name?: string | null
          original_file_path?: string | null
          paid_at?: string | null
          price: number
          result_file_name?: string | null
          result_file_path?: string | null
          source_check_id?: string | null
          status?: string
          target_originality?: number
          updated_at?: string
          user_id: string
          user_phone?: string | null
          user_telegram?: string | null
        }
        Update: {
          admin_note?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          original_file_name?: string | null
          original_file_path?: string | null
          paid_at?: string | null
          price?: number
          result_file_name?: string | null
          result_file_path?: string | null
          source_check_id?: string | null
          status?: string
          target_originality?: number
          updated_at?: string
          user_id?: string
          user_phone?: string | null
          user_telegram?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          bonus_balance: number
          created_at: string
          daily_check_count: number
          daily_check_date: string | null
          daily_humanize_count: number
          daily_humanize_date: string | null
          first_payment_at: string | null
          free_ai_used: boolean
          free_check_used: boolean
          humanize_credits: number
          humanize_subscription_expires_at: string | null
          humanize_subscription_tier: string | null
          humanize_words_balance: number
          id: string
          is_teacher: boolean
          paid_checks: number
          phone: string | null
          referral_code: string | null
          referred_by: string | null
          subscription_expires_at: string | null
          subscription_tier: string | null
          updated_at: string
          user_id: string
          ustoz_checks_per_student: number | null
          ustoz_expires_at: string | null
          ustoz_period: string | null
          ustoz_students: number | null
          ustoz_total_limit: number | null
          ustoz_used: number
        }
        Insert: {
          bonus_balance?: number
          created_at?: string
          daily_check_count?: number
          daily_check_date?: string | null
          daily_humanize_count?: number
          daily_humanize_date?: string | null
          first_payment_at?: string | null
          free_ai_used?: boolean
          free_check_used?: boolean
          humanize_credits?: number
          humanize_subscription_expires_at?: string | null
          humanize_subscription_tier?: string | null
          humanize_words_balance?: number
          id?: string
          is_teacher?: boolean
          paid_checks?: number
          phone?: string | null
          referral_code?: string | null
          referred_by?: string | null
          subscription_expires_at?: string | null
          subscription_tier?: string | null
          updated_at?: string
          user_id: string
          ustoz_checks_per_student?: number | null
          ustoz_expires_at?: string | null
          ustoz_period?: string | null
          ustoz_students?: number | null
          ustoz_total_limit?: number | null
          ustoz_used?: number
        }
        Update: {
          bonus_balance?: number
          created_at?: string
          daily_check_count?: number
          daily_check_date?: string | null
          daily_humanize_count?: number
          daily_humanize_date?: string | null
          first_payment_at?: string | null
          free_ai_used?: boolean
          free_check_used?: boolean
          humanize_credits?: number
          humanize_subscription_expires_at?: string | null
          humanize_subscription_tier?: string | null
          humanize_words_balance?: number
          id?: string
          is_teacher?: boolean
          paid_checks?: number
          phone?: string | null
          referral_code?: string | null
          referred_by?: string | null
          subscription_expires_at?: string | null
          subscription_tier?: string | null
          updated_at?: string
          user_id?: string
          ustoz_checks_per_student?: number | null
          ustoz_expires_at?: string | null
          ustoz_period?: string | null
          ustoz_students?: number | null
          ustoz_total_limit?: number | null
          ustoz_used?: number
        }
        Relationships: []
      }
      receipt_attempts: {
        Row: {
          admin_note: string | null
          ai_amount: number | null
          ai_card_holder: string | null
          ai_card_last4: string | null
          ai_confidence: number | null
          ai_date: string | null
          ai_payment_method: string | null
          ai_transaction_id: string | null
          created_at: string
          expected_amount: number
          fingerprint: string | null
          id: string
          image_path: string | null
          plan: string
          reject_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
          user_phone: string | null
        }
        Insert: {
          admin_note?: string | null
          ai_amount?: number | null
          ai_card_holder?: string | null
          ai_card_last4?: string | null
          ai_confidence?: number | null
          ai_date?: string | null
          ai_payment_method?: string | null
          ai_transaction_id?: string | null
          created_at?: string
          expected_amount: number
          fingerprint?: string | null
          id?: string
          image_path?: string | null
          plan?: string
          reject_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
          user_phone?: string | null
        }
        Update: {
          admin_note?: string | null
          ai_amount?: number | null
          ai_card_holder?: string | null
          ai_card_last4?: string | null
          ai_confidence?: number | null
          ai_date?: string | null
          ai_payment_method?: string | null
          ai_transaction_id?: string | null
          created_at?: string
          expected_amount?: number
          fingerprint?: string | null
          id?: string
          image_path?: string | null
          plan?: string
          reject_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
          user_phone?: string | null
        }
        Relationships: []
      }
      sms_logs: {
        Row: {
          code_last: string | null
          created_at: string
          error: string | null
          eskiz_message_id: string | null
          id: string
          phone: string
          provider: string
          status: string
          updated_at: string
        }
        Insert: {
          code_last?: string | null
          created_at?: string
          error?: string | null
          eskiz_message_id?: string | null
          id?: string
          phone: string
          provider?: string
          status?: string
          updated_at?: string
        }
        Update: {
          code_last?: string | null
          created_at?: string
          error?: string | null
          eskiz_message_id?: string | null
          id?: string
          phone?: string
          provider?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verified_receipts: {
        Row: {
          amount: number | null
          card_last4: string | null
          created_at: string
          fingerprint: string
          id: string
          payment_method: string | null
          receipt_date: string | null
          transaction_id: string | null
          user_id: string
        }
        Insert: {
          amount?: number | null
          card_last4?: string | null
          created_at?: string
          fingerprint: string
          id?: string
          payment_method?: string | null
          receipt_date?: string | null
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number | null
          card_last4?: string | null
          created_at?: string
          fingerprint?: string
          id?: string
          payment_method?: string | null
          receipt_date?: string | null
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_humanize_subscription: {
        Args: { _days?: number; _tier: string; _user_id: string }
        Returns: undefined
      }
      activate_subscription: {
        Args: { _days?: number; _tier: string; _user_id: string }
        Returns: undefined
      }
      activate_ustoz_subscription: {
        Args: {
          _checks: number
          _period: string
          _students: number
          _user_id: string
        }
        Returns: undefined
      }
      add_bonus: {
        Args: {
          _amount: number
          _description?: string
          _kind: string
          _ref_user_id?: string
          _user_id: string
        }
        Returns: number
      }
      add_humanize_words_from_payment: {
        Args: { _amount_tiyin: number; _user_id: string }
        Returns: number
      }
      add_organization_member: {
        Args: {
          _full_name?: string
          _org_id: string
          _phone: string
          _role?: string
        }
        Returns: Json
      }
      admin_complete_pro_order: {
        Args: {
          _admin_note?: string
          _order_id: string
          _result_file_name: string
          _result_file_path: string
        }
        Returns: undefined
      }
      admin_daily_series: { Args: { _days?: number }; Returns: Json }
      admin_day_stats: { Args: { _day: string }; Returns: Json }
      admin_finance_stats: { Args: never; Returns: Json }
      admin_update_pro_order_status: {
        Args: { _admin_note?: string; _order_id: string; _status: string }
        Returns: undefined
      }
      apply_referral_code: { Args: { _referral_code: string }; Returns: Json }
      approve_pending_receipt: {
        Args: { _admin_note?: string; _attempt_id: string }
        Returns: undefined
      }
      approve_pending_receipt_service: {
        Args: { _admin_note?: string; _attempt_id: string }
        Returns: undefined
      }
      consume_any_check: {
        Args: { _daily_limit?: number; _user_id: string }
        Returns: string
      }
      consume_humanize: {
        Args: { _daily_limit: number; _user_id: string }
        Returns: boolean
      }
      consume_humanize_v2: {
        Args: { _daily_limit?: number; _user_id: string; _word_count: number }
        Returns: string
      }
      consume_org_check: { Args: { _user_id: string }; Returns: string }
      consume_subscription_check: {
        Args: { _daily_limit: number; _user_id: string }
        Returns: boolean
      }
      create_assignment: {
        Args: {
          _deadline?: string
          _doc_type?: string
          _group_name?: string
          _max_attempts?: number
          _show_result?: boolean
          _title: string
        }
        Returns: Json
      }
      create_organization: {
        Args: {
          _checks_per_student?: number
          _contact_person?: string
          _contact_phone?: string
          _inn?: string
          _months?: number
          _name: string
          _price?: number
          _short_name?: string
          _student_count: number
        }
        Returns: Json
      }
      create_professional_order: {
        Args: {
          _original_file_name?: string
          _original_file_path?: string
          _price: number
          _source_check_id?: string
          _target_originality: number
          _user_telegram?: string
        }
        Returns: string
      }
      decide_submission: {
        Args: { _comment?: string; _status: string; _submission_id: string }
        Returns: Json
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: { Args: never; Returns: undefined }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      ensure_referral_code: { Args: { _user_id: string }; Returns: string }
      get_assignment_public: { Args: { _code: string }; Returns: Json }
      get_user_id_for_phone_email: {
        Args: { _email: string; _phone: string }
        Returns: string
      }
      grant_humanize_credits: {
        Args: { _credits: number; _user_id: string }
        Returns: number
      }
      grant_humanize_words: {
        Args: { _user_id: string; _words: number }
        Returns: number
      }
      grant_paid_checks: {
        Args: { _checks: number; _user_id: string }
        Returns: number
      }
      handle_first_payment: { Args: { _user_id: string }; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      mark_professional_order_paid: {
        Args: { _order_id: string }
        Returns: Json
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      my_organizations: {
        Args: never
        Returns: {
          check_quota: number
          checks_used: number
          expires_at: string
          name: string
          org_id: string
          role: string
          status: string
        }[]
      }
      my_recent_bonus: {
        Args: { _limit?: number }
        Returns: {
          amount: number
          created_at: string
          description: string
          kind: string
        }[]
      }
      my_referral_stats: { Args: never; Returns: Json }
      next_offer_number: { Args: never; Returns: string }
      org_dashboard: { Args: { _org_id: string }; Returns: Json }
      public_platform_stats: { Args: never; Returns: Json }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      referral_leaderboard: {
        Args: { _limit?: number }
        Returns: {
          bonus_earned: number
          paid_referrals: number
          phone_masked: string
          user_id: string
        }[]
      }
      refund_any_check: {
        Args: { _mode: string; _user_id: string }
        Returns: undefined
      }
      refund_org_check: { Args: { _org_id: string }; Returns: undefined }
      reject_pending_receipt: {
        Args: { _admin_note?: string; _attempt_id: string }
        Returns: undefined
      }
      reject_pending_receipt_service: {
        Args: { _admin_note?: string; _attempt_id: string }
        Returns: undefined
      }
      revoke_humanize_subscription: {
        Args: { _user_id: string }
        Returns: undefined
      }
      revoke_subscription: { Args: { _user_id: string }; Returns: undefined }
      set_assignment_status: {
        Args: { _assignment_id: string; _status: string }
        Returns: Json
      }
      set_org_test_flag: {
        Args: { _is_test: boolean; _org_id: string }
        Returns: Json
      }
      set_teacher_flag: { Args: { _is_teacher: boolean }; Returns: Json }
      spend_bonus_check: { Args: never; Returns: Json }
      spend_bonus_humanize: { Args: never; Returns: Json }
      verify_certificate: {
        Args: { _id: string }
        Returns: {
          ai_percent: number
          author_name: string
          created_at: string
          doc_type: string
          file_name: string
          id: string
          originality_percent: number
          user_id: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
