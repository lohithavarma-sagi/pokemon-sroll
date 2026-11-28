import type { DataMode } from "./types";

function readEnv(value: string | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

const supabaseUrl = readEnv(import.meta.env.VITE_SUPABASE_URL);
// Accept either naming convention for the browser-safe key.
const supabaseKey =
  readEnv(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) ||
  readEnv(import.meta.env.VITE_SUPABASE_ANON_KEY);
const forceDemo = readEnv(import.meta.env.VITE_DEMO_MODE).toLowerCase() === "true";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const config = {
  supabaseUrl,
  supabaseKey,
  googleMapsApiKey: readEnv(import.meta.env.VITE_GOOGLE_MAPS_API_KEY),
  dataMode: (isSupabaseConfigured && !forceDemo ? "supabase" : "demo") as DataMode,

  /** Versioned so a future shape change can't load stale demo data. */
  demoStorageKey: "pokemon-scroll:demo:v2",

  /** Refresh shared state when the tab regains focus (e.g. after the extension spends a pass). */
  focusRefreshMinIntervalMs: 5_000,

  goalLimits: {
    minKm: 0.1,
    maxDailyKm: 100,
    maxWeeklyKm: 700,
  },

  /** Upper bound for a single recorded walking session. */
  maxSessionKm: 100,

  instagramReelsUrl: "https://www.instagram.com/reels/",
} as const;
