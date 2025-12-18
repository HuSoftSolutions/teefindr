'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getUserContext } from '@/lib/auth/get-user-context';

export type BayFormState = { error?: string; success?: string };

function canManageBusiness(ctx: Awaited<ReturnType<typeof getUserContext>>, businessId: string) {
  if (!ctx) return false;
  if (ctx.primaryRole === 'SUPERADMIN') return true;
  const membership = ctx.businessMemberships.find((m) => m.business_id === businessId);
  return membership?.role === 'OWNER' || membership?.role === 'MANAGER';
}

function parseFeatures(input: string) {
  return input
    .split(/[,\n]+/)
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
}

export async function createBayAction(_prevState: BayFormState, formData: FormData): Promise<BayFormState> {
  const ctx = await getUserContext();
  const businessId = formData.get('businessId')?.toString() ?? '';
  const locationId = formData.get('locationId')?.toString() ?? '';
  const name = formData.get('name')?.toString().trim() ?? '';
  const playerLimit = Number(formData.get('playerLimit')?.toString() ?? '');
  const slotIntervalMinutes = Number(formData.get('slotIntervalMinutes')?.toString() ?? '');
  const featuresInput = formData.get('features')?.toString() ?? '';

  if (!businessId || !locationId) return { error: 'Missing location.' };
  if (!canManageBusiness(ctx, businessId)) return { error: 'Unauthorized.' };
  if (!name) return { error: 'Bay name is required.' };
  if (!Number.isFinite(playerLimit) || playerLimit <= 0 || playerLimit > 24) {
    return { error: 'Player limit must be between 1 and 24.' };
  }
  if (!Number.isFinite(slotIntervalMinutes) || slotIntervalMinutes < 5 || slotIntervalMinutes > 120) {
    return { error: 'Slot interval must be between 5 and 120 minutes.' };
  }

  const supabase = await createServerSupabaseClient();

  const { data: existing } = await supabase
    .from('bays')
    .select('display_order')
    .eq('location_id', locationId)
    .order('display_order', { ascending: false })
    .limit(1);

  const nextOrder = (existing?.[0]?.display_order ?? 0) + 1;

  const { error } = await supabase.from('bays').insert({
    location_id: locationId,
    name,
    display_order: nextOrder,
    is_active: true,
    player_limit: playerLimit,
    slot_interval_minutes: slotIntervalMinutes,
    features: parseFeatures(featuresInput),
  });

  if (error) return { error: error.message };
  revalidatePath(`/management/locations/${locationId}/bays`);
  revalidatePath('/management/dashboard');
  return { success: 'Bay created.' };
}

export async function toggleBayActiveAction(formData: FormData): Promise<void> {
  const ctx = await getUserContext();
  const businessId = formData.get('businessId')?.toString() ?? '';
  const locationId = formData.get('locationId')?.toString() ?? '';
  const bayId = formData.get('bayId')?.toString() ?? '';
  const next = formData.get('next')?.toString() === 'true';
  if (!businessId || !locationId || !bayId) return;
  if (!canManageBusiness(ctx, businessId)) return;

  const supabase = await createServerSupabaseClient();
  await supabase.from('bays').update({ is_active: next }).eq('id', bayId).eq('location_id', locationId);

  revalidatePath(`/management/locations/${locationId}/bays`);
}

export async function renameBayAction(_prevState: BayFormState, formData: FormData): Promise<BayFormState> {
  const ctx = await getUserContext();
  const businessId = formData.get('businessId')?.toString() ?? '';
  const locationId = formData.get('locationId')?.toString() ?? '';
  const bayId = formData.get('bayId')?.toString() ?? '';
  const name = formData.get('name')?.toString().trim() ?? '';
  const playerLimit = Number(formData.get('playerLimit')?.toString() ?? '');
  const slotIntervalMinutes = Number(formData.get('slotIntervalMinutes')?.toString() ?? '');
  const featuresInput = formData.get('features')?.toString() ?? '';
  if (!businessId || !locationId || !bayId) return { error: 'Missing bay.' };
  if (!canManageBusiness(ctx, businessId)) return { error: 'Unauthorized.' };
  if (!name) return { error: 'Bay name is required.' };
  if (!Number.isFinite(playerLimit) || playerLimit <= 0 || playerLimit > 24) {
    return { error: 'Player limit must be between 1 and 24.' };
  }
  if (!Number.isFinite(slotIntervalMinutes) || slotIntervalMinutes < 5 || slotIntervalMinutes > 120) {
    return { error: 'Slot interval must be between 5 and 120 minutes.' };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('bays')
    .update({
      name,
      player_limit: playerLimit,
      slot_interval_minutes: slotIntervalMinutes,
      features: parseFeatures(featuresInput),
    })
    .eq('id', bayId)
    .eq('location_id', locationId);
  if (error) return { error: error.message };
  revalidatePath(`/management/locations/${locationId}/bays`);
  return { success: 'Bay updated.' };
}

export async function moveBayAction(formData: FormData): Promise<void> {
  const ctx = await getUserContext();
  const businessId = formData.get('businessId')?.toString() ?? '';
  const locationId = formData.get('locationId')?.toString() ?? '';
  const bayId = formData.get('bayId')?.toString() ?? '';
  const direction = formData.get('direction')?.toString(); // "up" | "down"
  if (!businessId || !locationId || !bayId || (direction !== 'up' && direction !== 'down')) return;
  if (!canManageBusiness(ctx, businessId)) return;

  const supabase = await createServerSupabaseClient();
  const { data: bays } = await supabase
    .from('bays')
    .select('id, display_order')
    .eq('location_id', locationId)
    .order('display_order', { ascending: true });

  const list = bays ?? [];
  const idx = list.findIndex((b) => b.id === bayId);
  if (idx === -1) return;
  const swapWith = direction === 'up' ? idx - 1 : idx + 1;
  if (swapWith < 0 || swapWith >= list.length) return;

  const a = list[idx];
  const b = list[swapWith];

  await supabase.from('bays').update({ display_order: b.display_order }).eq('id', a.id);
  await supabase.from('bays').update({ display_order: a.display_order }).eq('id', b.id);

  revalidatePath(`/management/locations/${locationId}/bays`);
}

export async function deleteBayAction(formData: FormData): Promise<void> {
  const ctx = await getUserContext();
  const businessId = formData.get('businessId')?.toString() ?? '';
  const locationId = formData.get('locationId')?.toString() ?? '';
  const bayId = formData.get('bayId')?.toString() ?? '';
  if (!businessId || !locationId || !bayId) return;
  if (!canManageBusiness(ctx, businessId)) return;

  const supabase = await createServerSupabaseClient();
  await supabase.from('bays').delete().eq('id', bayId).eq('location_id', locationId);

  revalidatePath(`/management/locations/${locationId}/bays`);
}
