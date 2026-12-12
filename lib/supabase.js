import { createClient } from "@supabase/supabase-js";

// Le due chiavi vengono lette dal file .env.local
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);