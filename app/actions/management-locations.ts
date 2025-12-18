'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getUserContext } from '@/lib/auth/get-user-context';

export type LocationFormState = { error?: string; success?: string };

function canManageBusiness(ctx: Awaited<ReturnType<typeof getUserContext>>, businessId: string) {
  if (!ctx) return false;
  if (ctx.primaryRole === 'SUPERADMIN') return true;
  const membership = ctx.businessMemberships.find((m) => m.business_id === businessId);
  return membership?.role === 'OWNER' || membership?.role === 'MANAGER';
}

type DayHours = { day: number; closed: boolean; open: string; close: string };
type HoursOfOperation = { weekly: DayHours[] };

function defaultHours(): HoursOfOperation {
  return {
    weekly: [
      { day: 0, closed: true, open: '09:00', close: '17:00' }, // Sun
      { day: 1, closed: false, open: '09:00', close: '17:00' }, // Mon
      { day: 2, closed: false, open: '09:00', close: '17:00' }, // Tue
      { day: 3, closed: false, open: '09:00', close: '17:00' }, // Wed
      { day: 4, closed: false, open: '09:00', close: '17:00' }, // Thu
      { day: 5, closed: false, open: '09:00', close: '17:00' }, // Fri
      { day: 6, closed: true, open: '09:00', close: '17:00' }, // Sat
    ],
  };
}

function parseHours(input: string | null): { value: HoursOfOperation; error?: string } {
  if (!input) return { value: defaultHours() };
  try {
    const parsed = JSON.parse(input) as HoursOfOperation;
    const weekly = Array.isArray(parsed.weekly) ? parsed.weekly : [];
    if (weekly.length !== 7) return { value: defaultHours(), error: 'Hours must include 7 days.' };

    const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;
    for (const row of weekly) {
      if (typeof row.day !== 'number' || row.day < 0 || row.day > 6) return { value: defaultHours(), error: 'Invalid day.' };
      if (typeof row.closed !== 'boolean') return { value: defaultHours(), error: 'Invalid closed flag.' };
      if (!row.closed) {
        if (!timeRe.test(row.open) || !timeRe.test(row.close)) return { value: defaultHours(), error: 'Hours must be HH:MM.' };
        if (row.open >= row.close) return { value: defaultHours(), error: 'Open time must be before close time.' };
      } else {
        // If closed, open/close are ignored but we still accept them if they are valid times.
        if (row.open && !timeRe.test(row.open)) return { value: defaultHours(), error: 'Hours must be HH:MM.' };
        if (row.close && !timeRe.test(row.close)) return { value: defaultHours(), error: 'Hours must be HH:MM.' };
      }
    }

    return { value: { weekly }, error: undefined };
  } catch {
    return { value: defaultHours(), error: 'Hours JSON is invalid.' };
  }
}

export async function createLocationAction(
  _prevState: LocationFormState,
  formData: FormData
): Promise<LocationFormState> {
  const ctx = await getUserContext();
  const businessId = formData.get('businessId')?.toString() ?? '';
  const name = formData.get('name')?.toString().trim() ?? '';
  const timezone = formData.get('timezone')?.toString().trim() ?? '';
  const address = formData.get('address')?.toString().trim() ?? '';
  const hoursInput = formData.get('hoursOfOperation')?.toString() ?? null;

  if (!businessId) return { error: 'Missing business.' };
  if (!canManageBusiness(ctx, businessId)) return { error: 'Unauthorized.' };
  if (!name) return { error: 'Location name is required.' };
  if (!timezone) return { error: 'Timezone is required.' };

  const parsedHours = parseHours(hoursInput);
  if (parsedHours.error) return { error: parsedHours.error };

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.from('locations').insert({
    business_id: businessId,
    name,
    timezone,
    address: address || null,
    hours_of_operation: parsedHours.value,
  });

  if (error) return { error: error.message };

  revalidatePath('/management/locations');
  revalidatePath('/management/dashboard');
  return { success: 'Location created.' };
}

export async function updateLocationAction(
  _prevState: LocationFormState,
  formData: FormData
): Promise<LocationFormState> {
  const ctx = await getUserContext();
  const businessId = formData.get('businessId')?.toString() ?? '';
  const locationId = formData.get('locationId')?.toString() ?? '';
  const name = formData.get('name')?.toString().trim() ?? '';
  const timezone = formData.get('timezone')?.toString().trim() ?? '';
  const address = formData.get('address')?.toString().trim() ?? '';
  const hoursInput = formData.get('hoursOfOperation')?.toString() ?? null;

  if (!businessId || !locationId) return { error: 'Missing location.' };
  if (!canManageBusiness(ctx, businessId)) return { error: 'Unauthorized.' };
  if (!name) return { error: 'Location name is required.' };
  if (!timezone) return { error: 'Timezone is required.' };

  const parsedHours = parseHours(hoursInput);
  if (parsedHours.error) return { error: parsedHours.error };

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('locations')
    .update({ name, timezone, address: address || null, hours_of_operation: parsedHours.value })
    .eq('id', locationId)
    .eq('business_id', businessId);

  if (error) return { error: error.message };

  revalidatePath('/management/locations');
  revalidatePath(`/management/locations/${locationId}`);
  return { success: 'Location updated.' };
}

export async function updateLocationGeneralAction(
  _prevState: LocationFormState,
  formData: FormData
): Promise<LocationFormState> {
  const ctx = await getUserContext();
  const businessId = formData.get('businessId')?.toString() ?? '';
  const locationId = formData.get('locationId')?.toString() ?? '';
  const name = formData.get('name')?.toString().trim() ?? '';
  const timezone = formData.get('timezone')?.toString().trim() ?? '';
  const address = formData.get('address')?.toString().trim() ?? '';

  if (!businessId || !locationId) return { error: 'Missing location.' };
  if (!canManageBusiness(ctx, businessId)) return { error: 'Unauthorized.' };
  if (!name) return { error: 'Location name is required.' };
  if (!timezone) return { error: 'Timezone is required.' };

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('locations')
    .update({ name, timezone, address: address || null })
    .eq('id', locationId)
    .eq('business_id', businessId);

  if (error) return { error: error.message };

  revalidatePath('/management/locations');
  revalidatePath(`/management/locations/${locationId}`);
  return { success: 'Location updated.' };
}

export async function updateLocationHoursAction(
  _prevState: LocationFormState,
  formData: FormData
): Promise<LocationFormState> {
  const ctx = await getUserContext();
  const businessId = formData.get('businessId')?.toString() ?? '';
  const locationId = formData.get('locationId')?.toString() ?? '';
  const hoursInput = formData.get('hoursOfOperation')?.toString() ?? null;

  if (!businessId || !locationId) return { error: 'Missing location.' };
  if (!canManageBusiness(ctx, businessId)) return { error: 'Unauthorized.' };

  const parsedHours = parseHours(hoursInput);
  if (parsedHours.error) return { error: parsedHours.error };

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('locations')
    .update({ hours_of_operation: parsedHours.value })
    .eq('id', locationId)
    .eq('business_id', businessId);

  if (error) return { error: error.message };

  revalidatePath('/management/locations');
  revalidatePath(`/management/locations/${locationId}`);
  revalidatePath('/management/reservations');
  return { success: 'Hours updated.' };
}

export async function deleteLocationAction(formData: FormData): Promise<void> {
  const ctx = await getUserContext();
  const businessId = formData.get('businessId')?.toString() ?? '';
  const locationId = formData.get('locationId')?.toString() ?? '';
  if (!businessId || !locationId) return;
  if (!canManageBusiness(ctx, businessId)) return;

  const supabase = await createServerSupabaseClient();
  await supabase.from('locations').delete().eq('id', locationId).eq('business_id', businessId);

  revalidatePath('/management/locations');
  revalidatePath('/management/dashboard');
}
