import type { Database, Json } from "@/integrations/supabase/types";

// Application schema additions also used by the independently deployed site.
// Keep generated integration files untouched.
type Public = Database["public"];
type Profiles = Public["Tables"]["profiles"];
export type AppDatabase = Omit<Database, "public"> & {
  public: Omit<Public, "Tables" | "Functions"> & {
    Tables: Omit<Public["Tables"], "profiles"> & {
      profiles: Omit<Profiles, "Row" | "Insert" | "Update"> & {
        Row: Profiles["Row"] & { age: number | null };
        Insert: Profiles["Insert"] & { age?: number | null };
        Update: Profiles["Update"] & { age?: number | null };
      };
      user_daily_usage: {
        Row: { user_id: string; day: string; count: number };
        Insert: { user_id: string; day: string; count?: number };
        Update: { count?: number };
        Relationships: [];
      };
    };
    Functions: Public["Functions"] & {
      complete_user_onboarding: {
        Args: { _full_name: string; _age: number; _language: string; _welcome_message: string; _guest_messages: Json };
        Returns: undefined;
      };
      register_referral_pending: { Args: { _referrer: string }; Returns: undefined };
    };
  };
};