import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server';

export type UserContext = {
  userId: string;
  email: string | null;
  fullName: string | null;
  primaryRole: string | null;
  businessMemberships: Array<{
    business_id: string;
    role: string;
  }>;
};

export async function getUserContext(): Promise<UserContext | null> {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  // Use the service-role client for profile/membership reads to avoid any RLS/cookie edge cases.
  const adminClient = createServiceRoleClient();

  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('full_name, primary_role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    throw profileError;
  }

  const { data: memberships, error: membershipsError } = await adminClient
    .from('business_users')
    .select('business_id, role')
    .eq('user_id', user.id);

  if (membershipsError) {
    throw membershipsError;
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    fullName: profile?.full_name ?? null,
    primaryRole: profile?.primary_role ?? null,
    businessMemberships: memberships ?? [],
  };
}

export function nextRouteForContext(ctx: UserContext | null): string {
  if (!ctx) return '/';
  if (ctx.primaryRole === 'SUPERADMIN') return '/admin/businesses';
  if (ctx.businessMemberships.length > 0) return '/management/dashboard';
  return '/profile';
}
