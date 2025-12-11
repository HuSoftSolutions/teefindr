// lib/supabase/server.ts (or similar)

import type { Database } from '@/lib/supabase/types';
import { createServerClient } from '@supabase/ssr';
import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';
import { cookies, headers } from 'next/headers';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!;
const supabaseServiceRoleKey = process.env.SUPABASE_SECRET_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase env vars for anon/publishable client');
}
if (!supabaseServiceRoleKey) {
  throw new Error('Missing SUPABASE_SECRET_KEY env var');
}

/**
 * Server-side Supabase client bound to Next.js cookies.
 *
 * Use this in:
 * - Server Components
 * - Server Actions
 * - Route Handlers
 *
 * It uses the recommended getAll/setAll cookie pattern from @supabase/ssr.
 */
export async function createServerSupabaseClient(): Promise<SupabaseClient<Database>> {
  const cookieStore = await cookies();
  const headerList = headers();

  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // In some contexts (e.g., certain Server Components) cookies are read-only.
          // Safe to ignore if you also have middleware handling session refresh.
        }
      },
    },
    headers: {
      get(name: string) {
        return headerList.get(name) ?? undefined;
      },
    },
  });
}

/**
 * Service-role client for trusted server-only code.
 *
 * This MUST ONLY be used on the server (API routes, background jobs, etc.).
 * Never expose this client or its key to the browser.
 */
export function createServiceRoleClient(): SupabaseClient<Database> {
  return createSupabaseClient<Database>(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      // Service-role usage should not persist sessions or rely on cookies
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
