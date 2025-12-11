import { createBrowserClient } from '@supabase/ssr';

// Browser/client-side Supabase instance (uses publishable/anon key).
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase env vars for client');
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
