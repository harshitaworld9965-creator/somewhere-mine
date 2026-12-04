import { createClient } from "@supabase/supabase-js";

export const JOURNAL_OWNER_ID =
  "90a94996-ddc8-41da-b574-92cdd4d841ba";

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);