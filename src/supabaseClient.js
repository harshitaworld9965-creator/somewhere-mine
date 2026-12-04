import { createClient } from "@supabase/supabase-js";

export const JOURNAL_OWNER_ID = "90a94996-ddc8-41da-b574-92cdd4d841ba";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

let client = null;
let configurationError = "";

if (!url || !key) {
  configurationError = "The journal connection is not configured. Add both Supabase environment variables and rebuild the site.";
} else if (key.startsWith("sb_secret_")) {
  configurationError = "Use the Supabase publishable key in this app, not a secret key.";
} else {
  try {
    client = createClient(url, key, {
      auth: {
        // Keep this app's session separate from other apps using the project.
        storageKey: "little-life-editor-session",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  } catch {
    configurationError = "The journal connection settings are invalid. Check the Supabase project URL and publishable key.";
  }
}

export const supabase = client;
export const supabaseConfigurationError = configurationError;
