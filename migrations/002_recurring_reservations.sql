-- Add recurring reservations support via reservation_series and link on reservations

-- Table to represent recurrence rules and base occurrence
create table public.reservation_series (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  location_id uuid not null references public.locations (id) on delete cascade,
  bay_id uuid not null references public.bays (id) on delete cascade,
  customer_profile_id uuid not null references public.profiles (id),
  rrule text not null, -- iCal RRULE string
  start_time timestamptz not null,
  end_time timestamptz not null,
  status text not null default 'ACTIVE', -- ACTIVE, CANCELLED
  created_by_user_id uuid references auth.users (id),
  created_by_employee_id uuid references public.employees (id),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Link individual reservations to their series
alter table public.reservations
  add column if not exists series_id uuid references public.reservation_series (id);

-- Helpful index for series lookups
create index if not exists idx_reservation_series_location_bay_time
  on public.reservation_series (location_id, bay_id, start_time);

-- Enable RLS
alter table public.reservation_series enable row level security;

-- RLS: customer sees own; business members see within their business; superadmin sees all
create policy "reservation_series_select_customer_member_superadmin" on public.reservation_series
  for select using (
    customer_profile_id = auth.uid()
    or exists (
      select 1 from public.business_users bu
      where bu.business_id = reservation_series.business_id and bu.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

create policy "reservation_series_insert_customer_or_business" on public.reservation_series
  for insert with check (
    customer_profile_id = auth.uid()
    or exists (
      select 1 from public.business_users bu
      where bu.business_id = reservation_series.business_id and bu.user_id = auth.uid()
    )
  );

create policy "reservation_series_update_customer_or_business_or_superadmin" on public.reservation_series
  for update using (
    customer_profile_id = auth.uid()
    or exists (
      select 1 from public.business_users bu
      where bu.business_id = reservation_series.business_id and bu.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  ) with check (
    customer_profile_id = auth.uid()
    or exists (
      select 1 from public.business_users bu
      where bu.business_id = reservation_series.business_id and bu.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );
