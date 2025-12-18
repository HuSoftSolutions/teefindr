'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getUserContext } from '@/lib/auth/get-user-context';

export type ReservationFormState = { error?: string; success?: string };

function canManageBusiness(ctx: Awaited<ReturnType<typeof getUserContext>>, businessId: string) {
  if (!ctx) return false;
  if (ctx.primaryRole === 'SUPERADMIN') return true;
  return ctx.businessMemberships.some((m) => m.business_id === businessId);
}

function addMinutes(iso: string, minutes: number) {
  const date = new Date(iso);
  return new Date(date.getTime() + minutes * 60_000).toISOString();
}

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return aStart < bEnd && bStart < aEnd;
}

function uniqueStrings(values: string[]) {
  return Array.from(new Set(values.map((v) => v.trim()).filter(Boolean)));
}

export async function createReservationAction(
  _prevState: ReservationFormState,
  formData: FormData
): Promise<ReservationFormState> {
  const ctx = await getUserContext();

  const businessId = formData.get('businessId')?.toString() ?? '';
  const locationId = formData.get('locationId')?.toString() ?? '';
  const bayId = formData.get('bayId')?.toString() ?? '';
  const startTime = formData.get('startTime')?.toString() ?? '';
  const slotIntervalMinutes = Number(formData.get('slotIntervalMinutes')?.toString() ?? '');
  const durationMinutes = Number(formData.get('durationMinutes')?.toString() ?? '');
  const players = Number(formData.get('players')?.toString() ?? '');

  if (!ctx) return { error: 'Unauthorized.' };
  if (!businessId || !locationId || !bayId) return { error: 'Missing reservation context.' };
  if (!canManageBusiness(ctx, businessId)) return { error: 'Unauthorized.' };

  if (!startTime || Number.isNaN(Date.parse(startTime))) return { error: 'Invalid start time.' };
  if (!Number.isFinite(slotIntervalMinutes) || slotIntervalMinutes < 5 || slotIntervalMinutes > 120) {
    return { error: 'Invalid slot interval.' };
  }
  if (!Number.isFinite(durationMinutes) || durationMinutes < slotIntervalMinutes || durationMinutes > slotIntervalMinutes * 16) {
    return { error: 'Invalid duration.' };
  }
  if (durationMinutes % slotIntervalMinutes !== 0) {
    return { error: 'Duration must align with the bay slot interval.' };
  }
  if (!Number.isFinite(players) || players < 1 || players > 24) {
    return { error: 'Invalid player count.' };
  }

  const supabase = await createServerSupabaseClient();

  const { data: bay, error: bayError } = await supabase
    .from('bays')
    .select('id, player_limit, slot_interval_minutes, location_id')
    .eq('id', bayId)
    .maybeSingle();

  if (bayError) return { error: bayError.message };
  if (!bay) return { error: 'Bay not found.' };
  if (bay.location_id !== locationId) return { error: 'Bay does not belong to location.' };
  if (players > (bay.player_limit ?? 1)) return { error: `Player count exceeds limit (${bay.player_limit}).` };

  if (bay.slot_interval_minutes !== slotIntervalMinutes) {
    return { error: 'Slot interval mismatch. Please refresh and try again.' };
  }
  if (durationMinutes % bay.slot_interval_minutes !== 0) {
    return { error: 'Duration must align with the bay slot interval.' };
  }
  if (durationMinutes > bay.slot_interval_minutes * 16) {
    return { error: 'Duration is too long.' };
  }

  const endTime = addMinutes(startTime, durationMinutes);

  // Overlap guard (server-side) for non-cancelled reservations on same bay.
  const { data: existing, error: existingError } = await supabase
    .from('reservations')
    .select('id, start_time, end_time, status')
    .eq('bay_id', bayId)
    .in('status', ['PENDING', 'CONFIRMED', 'IN_PROGRESS'])
    .gte('start_time', addMinutes(startTime, -24 * 60))
    .lte('start_time', addMinutes(startTime, 24 * 60));

  if (existingError) return { error: existingError.message };
  if ((existing ?? []).some((r) => overlaps(startTime, endTime, r.start_time, r.end_time))) {
    return { error: 'That time overlaps an existing reservation.' };
  }

  const { data: profile } = await supabase.from('profiles').select('id').eq('id', ctx.userId).maybeSingle();
  if (!profile) {
    return { error: 'Profile missing for this user.' };
  }

  const { error: insertError } = await supabase.from('reservations').insert({
    business_id: businessId,
    location_id: locationId,
    bay_id: bayId,
    customer_profile_id: ctx.userId,
    start_time: startTime,
    end_time: endTime,
    status: 'PENDING',
    created_by_user_id: ctx.userId,
  });

  if (insertError) return { error: insertError.message };

  revalidatePath('/management/reservations');
  revalidatePath('/management/dashboard');
  return { success: 'Reservation created.' };
}

export async function createMultiBayReservationAction(
  _prevState: ReservationFormState,
  formData: FormData
): Promise<ReservationFormState> {
  const ctx = await getUserContext();

  const businessId = formData.get('businessId')?.toString() ?? '';
  const locationId = formData.get('locationId')?.toString() ?? '';
  const selectionsRaw = formData.get('selections')?.toString() ?? '';
  const durationMinutes = Number(formData.get('durationMinutes')?.toString() ?? '');
  const players = Number(formData.get('players')?.toString() ?? '');

  if (!ctx) return { error: 'Unauthorized.' };
  if (!businessId || !locationId) return { error: 'Missing reservation context.' };
  if (!canManageBusiness(ctx, businessId)) return { error: 'Unauthorized.' };

  let selections: Array<{ bayId: string; startTime: string }> = [];
  try {
    const parsed = JSON.parse(selectionsRaw) as unknown;
    selections = Array.isArray(parsed) ? (parsed as Array<{ bayId: string; startTime: string }>) : [];
  } catch {
    selections = [];
  }

  const normalizedSelections = selections
    .map((s) => ({ bayId: String((s as { bayId?: unknown }).bayId ?? '').trim(), startTime: String((s as { startTime?: unknown }).startTime ?? '').trim() }))
    .filter((s) => s.bayId && s.startTime && !Number.isNaN(Date.parse(s.startTime)));

  const deduped = new Map<string, { bayId: string; startTime: string }>();
  for (const s of normalizedSelections) {
    deduped.set(`${s.bayId}:${s.startTime}`, s);
  }

  const items = Array.from(deduped.values());
  if (items.length === 0) return { error: 'Select at least one starting time.' };
  if (items.length > 50) return { error: 'Too many start times selected.' };

  const bayIds = uniqueStrings(items.map((i) => i.bayId));
  if (bayIds.length === 0) return { error: 'Select at least one bay.' };
  if (bayIds.length > 20) return { error: 'Too many bays selected.' };

  if (!Number.isFinite(durationMinutes) || durationMinutes < 5 || durationMinutes > 8 * 60) return { error: 'Invalid duration.' };
  if (!Number.isFinite(players) || players < 1 || players > 24) return { error: 'Invalid player count.' };

  const supabase = await createServerSupabaseClient();

  const { data: bays, error: bayError } = await supabase
    .from('bays')
    .select('id, name, player_limit, slot_interval_minutes, location_id')
    .in('id', bayIds);

  if (bayError) return { error: bayError.message };
  const bayRows = bays ?? [];
  if (bayRows.length !== bayIds.length) return { error: 'One or more bays were not found.' };
  if (bayRows.some((b) => b.location_id !== locationId)) return { error: 'One or more bays do not belong to that location.' };

  const bayById = new Map(bayRows.map((b) => [b.id, b]));

  for (const bay of bayRows) {
    const interval = bay.slot_interval_minutes ?? 15;
    if (durationMinutes % interval !== 0) return { error: `Duration must align with ${bay.name} (${interval} min).` };
    if (durationMinutes > interval * 16) return { error: `Duration is too long for ${bay.name}.` };
    if (players > (bay.player_limit ?? 1)) return { error: `Player count exceeds ${bay.name} limit (${bay.player_limit}).` };
  }

  const windows = items.map((s) => ({
    bayId: s.bayId,
    startTime: s.startTime,
    endTime: addMinutes(s.startTime, durationMinutes),
  }));

  const minStart = windows.reduce((min, w) => (w.startTime < min ? w.startTime : min), windows[0]?.startTime ?? '');
  const maxEnd = windows.reduce((max, w) => (w.endTime > max ? w.endTime : max), windows[0]?.endTime ?? '');

  const { data: conflicts, error: conflictsError } = await supabase
    .from('reservations')
    .select('id, bay_id, start_time, end_time, status')
    .in('bay_id', bayIds)
    .in('status', ['PENDING', 'CONFIRMED', 'IN_PROGRESS'])
    .lt('start_time', maxEnd)
    .gt('end_time', minStart);

  if (conflictsError) return { error: conflictsError.message };
  const conflictsByBay = new Map<string, Array<{ start_time: string; end_time: string }>>();
  for (const c of conflicts ?? []) {
    const id = c.bay_id as string;
    const list = conflictsByBay.get(id) ?? [];
    list.push({ start_time: c.start_time as string, end_time: c.end_time as string });
    conflictsByBay.set(id, list);
  }

  for (const w of windows) {
    const bay = bayById.get(w.bayId);
    if (!bay) return { error: 'One or more bays were not found.' };
    const existingForBay = conflictsByBay.get(w.bayId) ?? [];
    if (existingForBay.some((r) => overlaps(w.startTime, w.endTime, r.start_time, r.end_time))) {
      return { error: `Overlaps an existing reservation on ${bay.name} at ${new Date(w.startTime).toISOString().slice(11, 16)}.` };
    }
  }

  const { data: profile } = await supabase.from('profiles').select('id').eq('id', ctx.userId).maybeSingle();
  if (!profile) return { error: 'Profile missing for this user.' };

  const rows = windows.map((w) => ({
    business_id: businessId,
    location_id: locationId,
    bay_id: w.bayId,
    customer_profile_id: ctx.userId,
    start_time: w.startTime,
    end_time: w.endTime,
    status: 'PENDING',
    created_by_user_id: ctx.userId,
  }));

  const { error: insertError } = await supabase.from('reservations').insert(rows);
  if (insertError) return { error: insertError.message };

  revalidatePath('/management/reservations');
  revalidatePath('/management/teesheet');
  revalidatePath('/management/dashboard');
  return { success: `Booked ${rows.length} time${rows.length === 1 ? '' : 's'} across ${bayIds.length} bay${bayIds.length === 1 ? '' : 's'}.` };
}
