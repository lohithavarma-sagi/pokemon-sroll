import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "../config";

/** Null in demo mode so nothing can accidentally talk to a real backend. */
export const supabase: SupabaseClient | null =
  config.dataMode === "supabase"
    ? createClient(config.supabaseUrl, config.supabaseKey, {
        auth: { persistSession: true, autoRefreshToken: true },
      })
    : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error("Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.");
  }
  return supabase;
}
