'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server';
import { getUserContext } from '@/lib/auth/get-user-context';
import { slugify } from '@/lib/utils/slugify';

export type CreateBusinessState = { error?: string; success?: string };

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
  const ownerEmail = formData.get('ownerEmail')?.toString().trim().toLowerCase() ?? '';

  if (!name || !ownerEmail) {
    return { error: 'Name and owner email are required.' };
  }

  const slug = slugify(slugInput || name);
  if (!slug) {
    return { error: 'Slug could not be generated from name.' };
  }

  const adminClient = createServiceRoleClient();

  // Cast to access the auth schema for lookup; Supabase types only expose public schema by default.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: ownerUser, error: ownerErr } = await (adminClient as any)
    .schema('auth')
    .from('users')
    .select('id, email')
    .eq('email', ownerEmail)
    .maybeSingle();

  if (ownerErr) {
    return { error: ownerErr.message };
  }
  if (!ownerUser) {
    return { error: 'Owner email not found in Auth.' };
  }

  const { error: profileUpsertError } = await adminClient
    .from('profiles')
    .upsert({
      id: ownerUser.id,
      full_name: null,
      primary_role: 'BUSINESS_OWNER',
    })
    .single();

  if (profileUpsertError) {
    return { error: profileUpsertError.message };
  }

  const supabase = await createServerSupabaseClient();

  const { data: business, error: bizError } = await supabase
    .from('businesses')
    .insert({ name, slug, is_active: true })
    .select('id')
    .single();

  if (bizError) {
    return { error: bizError.message };
  }

  const { error: buError } = await supabase
    .from('business_users')
    .upsert({
      business_id: business.id,
      user_id: ownerUser.id,
      role: 'OWNER',
    })
    .single();

  if (buError) {
    return { error: buError.message };
  }

  const { error: roleUpdateError } = await adminClient
    .from('profiles')
    .update({ primary_role: 'BUSINESS_OWNER' })
    .eq('id', ownerUser.id);

  if (roleUpdateError) {
    return { error: roleUpdateError.message };
  }

  revalidatePath('/admin/businesses');
  return { success: 'Business created and owner assigned.' };
}
