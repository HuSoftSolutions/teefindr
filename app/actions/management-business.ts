'use server';

import { revalidatePath } from 'next/cache';
import { getUserContext } from '@/lib/auth/get-user-context';
import { createServiceRoleClient } from '@/lib/supabase/server';

export type BusinessLogoState = { error?: string; success?: string };

function canManageBusiness(ctx: Awaited<ReturnType<typeof getUserContext>>, businessId: string) {
  if (!ctx) return false;
  if (ctx.primaryRole === 'SUPERADMIN') return true;
  const membership = ctx.businessMemberships.find((m) => m.business_id === businessId);
  return membership?.role === 'OWNER' || membership?.role === 'MANAGER';
}

function normalizeLogoBg(value: unknown) {
  return value === 'DARK' ? 'DARK' : 'LIGHT';
}

function extensionForMime(mime: string) {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/webp') return 'webp';
  return null;
}

export async function uploadBusinessLogoAction(
  _prevState: BusinessLogoState,
  formData: FormData
): Promise<BusinessLogoState> {
  const ctx = await getUserContext();
  const businessId = formData.get('businessId')?.toString() ?? '';
  const file = formData.get('logo');
  const logoBg = normalizeLogoBg(formData.get('logoBg'));

  if (!ctx) return { error: 'Unauthorized.' };
  if (!businessId) return { error: 'Missing business.' };
  if (!canManageBusiness(ctx, businessId)) return { error: 'Unauthorized.' };
  if (!(file instanceof File) || file.size <= 0) {
    const admin = createServiceRoleClient();
    const { error } = await admin.from('businesses').update({ logo_bg: logoBg }).eq('id', businessId);
    if (error) return { error: error.message };
    revalidatePath('/management');
    revalidatePath('/admin');
    return { success: 'Branding updated.' };
  }

  if (file.size > 2_000_000) return { error: 'Logo must be under 2MB.' };

  const ext = extensionForMime(file.type);
  if (!ext) return { error: 'Logo must be a PNG, JPG, or WebP.' };

  const admin = createServiceRoleClient();

  const { data: existing } = await admin
    .from('businesses')
    .select('logo_path')
    .eq('id', businessId)
    .maybeSingle();
  const existingPath = existing?.logo_path ?? null;

  const path = `business/${businessId}/logo-${Date.now()}.${ext}`;
  const bucket = 'business-logos';
  const upload = async () =>
    admin.storage.from(bucket).upload(path, file, { contentType: file.type, cacheControl: '3600', upsert: false });

  let { error: uploadError } = await upload();

  // If migrations haven't been applied yet, the storage bucket may not exist.
  // Create it once (service-role) and retry.
  if (uploadError?.message?.toLowerCase().includes('bucket not found')) {
    await admin.storage.createBucket(bucket, { public: true });
    ({ error: uploadError } = await upload());
  }

  if (uploadError) return { error: uploadError.message };

  const { error: updateError } = await admin
    .from('businesses')
    .update({ logo_path: path, logo_bg: logoBg })
    .eq('id', businessId);
  if (updateError) return { error: updateError.message };

  if (existingPath) {
    await admin.storage.from('business-logos').remove([existingPath]);
  }

  revalidatePath('/management');
  revalidatePath('/admin');
  return { success: 'Branding updated.' };
}
