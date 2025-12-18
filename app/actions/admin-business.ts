'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createServiceRoleClient } from '@/lib/supabase/server';
import { getUserContext } from '@/lib/auth/get-user-context';
import { slugify } from '@/lib/utils/slugify';

export type CreateBusinessState = { error?: string; success?: string };
export type ResendInviteState = { error?: string; success?: string };

async function findAuthUserByEmail(adminClient: ReturnType<typeof createServiceRoleClient>, email: string) {
  const normalized = email.toLowerCase();
  const perPage = 100;
  let page = 1;

  // Paginate through users until we find a matching email or exhaust a few pages.
  while (page <= 10) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage });
    if (error) {
      return { user: null, error };
    }
    const match = data?.users?.find((u) => u.email?.toLowerCase() === normalized);
    if (match) {
      return { user: match, error: null };
    }
    if (!data || data.users.length < perPage) break;
    page += 1;
  }

  return { user: null, error: null };
}

async function ensureUserAndProfile(
  adminClient: ReturnType<typeof createServiceRoleClient>,
  email: string
): Promise<{ userId: string | null; existed: boolean; invited: boolean; error?: string }> {
  const { user, error } = await findAuthUserByEmail(adminClient, email);
  if (error) {
    return { userId: null, existed: false, invited: false, error: error.message };
  }

  if (user?.id) {
    return { userId: user.id, existed: true, invited: false };
  }

  const { data: inviteResult, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email);
  if (inviteError) {
    return { userId: null, existed: false, invited: false, error: inviteError.message };
  }

  return { userId: inviteResult?.user?.id ?? null, existed: false, invited: true };
}

function isUserConfirmed(user: { confirmed_at?: string; email_confirmed_at?: string; last_sign_in_at?: string } | null) {
  return Boolean(user?.confirmed_at || user?.email_confirmed_at || user?.last_sign_in_at);
}

export async function createBusinessAction(
  _prevState: CreateBusinessState,
  formData: FormData
): Promise<CreateBusinessState> {
  const ctx = await getUserContext();
  if (!ctx || ctx.primaryRole !== 'SUPERADMIN') {
    return { error: 'Unauthorized' };
  }

  const name = formData.get('name')?.toString().trim() ?? '';
  const slugInput = formData.get('slug')?.toString().trim() ?? '';
  const ownerEmailsInput = formData.get('ownerEmails')?.toString() ?? '';
  const ownerEmails = ownerEmailsInput
    .split(/[,\n]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.length > 0);
  const isActive = formData.get('isActive') === 'on';

  if (!name) {
    return { error: 'Business name is required.' };
  }

  const invalidEmail = ownerEmails.find((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
  if (invalidEmail) {
    return { error: `Owner email is not a valid email: ${invalidEmail}` };
  }

  const slug = slugify(slugInput || name);
  if (!slug || slug.length < 3) {
    return { error: 'Slug could not be generated from name.' };
  }

  const adminClient = createServiceRoleClient();

  const { data: existingBusiness } = await adminClient
    .from('businesses')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();

  if (existingBusiness) {
    return { error: 'A business with that slug already exists. Please choose another.' };
  }

  const { data: business, error: bizError } = await adminClient
    .from('businesses')
    .insert({ name, slug, is_active: isActive })
    .select('id')
    .single();

  if (bizError) {
    return { error: bizError.message };
  }

  const added: string[] = [];
  const invited: string[] = [];

  for (const email of ownerEmails) {
    const { userId, error: ownerCreateError, invited: wasInvited } = await ensureUserAndProfile(adminClient, email);
    if (ownerCreateError) {
      return { error: ownerCreateError };
    }
    if (!userId) {
      return { error: `Unable to create or find account for ${email}` };
    }

    const { data: profile } = await adminClient.from('profiles').select('primary_role').eq('id', userId).maybeSingle();
    const nextRole = profile?.primary_role === 'SUPERADMIN' ? 'SUPERADMIN' : 'BUSINESS_OWNER';

    const { error: profileUpsertError } = await adminClient
      .from('profiles')
      .upsert({
        id: userId,
        full_name: null,
        primary_role: nextRole,
      })
      .single();

    if (profileUpsertError) {
      return { error: profileUpsertError.message };
    }

    const { error: buError } = await adminClient
      .from('business_users')
      .upsert({
        business_id: business.id,
        user_id: userId,
        role: 'OWNER',
      })
      .single();

    if (buError) {
      return { error: buError.message };
    }

    added.push(email);
    if (wasInvited) {
      invited.push(email);
    }
  }

  revalidatePath('/admin/businesses');
  const invitedText = invited.length > 0 ? ` Invites sent to: ${invited.join(', ')}.` : '';
  const addedText = added.length > 0 ? ` Owners linked: ${added.join(', ')}.` : ' No owners provided.';
  return { success: `Business created.${addedText}${invitedText}` };
}

export async function resendInviteAction(
  _prevState: ResendInviteState,
  formData: FormData
): Promise<ResendInviteState> {
  const ctx = await getUserContext();
  if (!ctx || ctx.primaryRole !== 'SUPERADMIN') return { error: 'Unauthorized' };

  const userId = formData.get('userId')?.toString() ?? '';
  if (!userId) return { error: 'Missing user.' };

  const adminClient = createServiceRoleClient();
  const { data, error: getUserError } = await adminClient.auth.admin.getUserById(userId);
  if (getUserError) return { error: getUserError.message };

  const user = data.user;
  const email = user?.email?.toLowerCase() ?? null;
  if (!email) return { error: 'User has no email.' };
  if (isUserConfirmed(user)) return { error: 'User is already active; invite not needed.' };

  const { error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email);
  if (inviteError) return { error: inviteError.message };

  revalidatePath('/admin/businesses');
  return { success: `Invite resent to ${email}.` };
}

export async function openBusinessInManagementAction(formData: FormData): Promise<void> {
  const ctx = await getUserContext();
  if (!ctx || ctx.primaryRole !== 'SUPERADMIN') return;

  const businessId = formData.get('businessId')?.toString() ?? '';
  if (!businessId) return;

  const cookieStore = await cookies();
  cookieStore.set('tf_active_business_id', businessId, {
    path: '/',
    sameSite: 'lax',
  });
  redirect(`/management/dashboard?businessId=${encodeURIComponent(businessId)}`);
}
