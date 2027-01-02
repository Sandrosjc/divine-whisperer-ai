import type { Database, Json } from "@/integrations/supabase/types";

// Application schema additions also used by the independently deployed site.
// Keep generated integration files untouched.
type Public = Database["public"];
type Profiles = Public["Tables"]["profiles"];
type AppTable<Row, Insert, Update> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] };

export type AppDatabase = Omit<Database, "public"> & {
  public: Omit<Public, "Tables" | "Functions"> & {
    Tables: Omit<Public["Tables"], "profiles"> & {
      profiles: Omit<Profiles, "Row" | "Insert" | "Update"> & {
        Row: Profiles["Row"] & { age: number | null; asaas_customer_id?: string | null; trial_started_at?: string | null; trial_ends_at?: string | null };
        Insert: Profiles["Insert"] & { age?: number | null; asaas_customer_id?: string | null; trial_started_at?: string | null; trial_ends_at?: string | null };
        Update: Profiles["Update"] & { age?: number | null; asaas_customer_id?: string | null; trial_started_at?: string | null; trial_ends_at?: string | null };
      };
      user_daily_usage: AppTable<
        { user_id: string; day: string; count: number },
        { user_id: string; day: string; count?: number },
        { count?: number }
      >;
      page_visits: AppTable<
        { id: number; visitor_hash: string; path: string; day: string; created_at: string; country_code: string | null; region_code: string | null; city: string | null; device_type: string | null; browser: string | null; operating_system: string | null; referrer_source: string | null },
        { visitor_hash: string; path: string; day?: string; created_at?: string; country_code?: string | null; region_code?: string | null; city?: string | null; device_type?: string | null; browser?: string | null; operating_system?: string | null; referrer_source?: string | null },
        { visitor_hash?: string; path?: string; day?: string; created_at?: string; country_code?: string | null; region_code?: string | null; city?: string | null; device_type?: string | null; browser?: string | null; operating_system?: string | null; referrer_source?: string | null }
      >;
      billing_orders: AppTable<
        {
          id: string; user_id: string; plan: string; amount: number; status: string;
          created_at: string; paid_at: string | null; asaas_subscription_id: string | null;
        },
        {
          user_id: string; plan: string; amount: number; status?: string;
          external_reference: string; billing_period: string; payment_method: string;
        },
        { status?: string; updated_at?: string; asaas_subscription_id?: string | null }
      >;
      billing_subscriptions: AppTable<
        {
          asaas_subscription_id: string; user_id: string; plan: string; status: string;
          created_at: string; updated_at: string;
        },
        { asaas_subscription_id: string; user_id: string; plan: string; status?: string },
        { status?: string; updated_at?: string }
      >;
      referral_events: AppTable<
        {
          id: string; referrer_id: string; referred_id: string | null; status: string;
          created_at: string; updated_at: string;
        },
        { referrer_id: string; referred_id?: string | null; status?: string },
        { status?: string; updated_at?: string }
      >;
      journal_articles: AppTable<
        {
          id: string; slug: string; title: string; subtitle: string; content: string;
          analysis: string; source_name: string; image_url: string | null; edition_date: string;
          views_count: number; published_at: string | null; created_at: string;
        },
        {
          slug: string; title: string; subtitle: string; content: string; analysis: string;
          source_name: string; image_url?: string | null; edition_date: string;
          published_at?: string | null;
        },
        { title?: string; subtitle?: string; content?: string; analysis?: string; views_count?: number }
      >;
    };
    Functions: Public["Functions"] & {
      complete_user_onboarding: {
        Args: { _full_name: string; _age: number; _language: string; _welcome_message: string; _guest_messages: Json };
        Returns: undefined;
      };
      register_referral_pending: { Args: { _referrer: string }; Returns: undefined };
      admin_page_visits_stats: {
        Args: Record<PropertyKey, never>;
        Returns: { total: number; unique_visitors: number; first_time_today: number }[];
      };
      track_journal_article_view: { Args: { article_slug: string }; Returns: undefined };
    };
  };
};
