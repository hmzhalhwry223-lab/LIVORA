import { createClient } from "@supabase/supabase-js";

export const supabaseUrl = "https://kjisrmzulifukhglftnr.supabase.co";
export const supabasePublishableKey = "sb_publishable_73ufmb15Z2whK8tIOiDnnw_wCF7WwK-";

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
