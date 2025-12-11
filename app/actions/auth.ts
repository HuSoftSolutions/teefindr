'use server';

import { redirect } from 'next/navigation';
import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server';
import { getUserContext, nextRouteForContext } from '@/lib/auth/get-user-context';

export type AuthState = { error?: string };

export async function signInAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = formData.get('email')?.toString().trim() ?? '';
  const password = formData.get('password')?.toString() ?? '';

  if (!email || !password) {
    return { error: 'Email and password are required.' };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  const ctx = await getUserContext();
  redirect(nextRouteForContext(ctx));
}

export async function signUpAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = formData.get('email')?.toString().trim() ?? '';
  const password = formData.get('password')?.toString() ?? '';
  const fullName = formData.get('fullName')?.toString().trim() ?? '';

  if (!email || !password) {
    return { error: 'Email and password are required.' };
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    return { error: error.message };
  }

  const userId = data.user?.id;
  if (userId) {
    const adminClient = createServiceRoleClient();
    const { error: profileError } = await adminClient
      .from('profiles')
      .upsert({
        id: userId,
        full_name: fullName || null,
        primary_role: 'PUBLIC',
      })
      .single();

    if (profileError) {
      return { error: profileError.message };
    }
  }

  const ctx = await getUserContext();
  redirect(nextRouteForContext(ctx));
}

export async function signOutAction() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect('/');
}
