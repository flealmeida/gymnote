import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const hasSupabaseConfig = Boolean(url && key);
export function createSessionClient(slot: string, detectSessionInUrl: boolean) {
  return createClient(url, key, {
    auth: {
      persistSession: true, autoRefreshToken: true, detectSessionInUrl, flowType: 'pkce',
      // The original client used Supabase's default key. Preserve it for an existing login.
      ...(slot === 'primary' ? {} : { storageKey: `gym-note-auth-${slot}` }),
    },
  });
}
