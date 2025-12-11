-- TeeFindr initial schema and RLS policies

-- Enable required extension for gen_random_uuid
create extension if not exists "pgcrypto";

-- ---------- Tables ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  primary_role text not null default 'PUBLIC', -- PUBLIC, BUSINESS_OWNER, BUSINESS_MANAGER, EMPLOYEE, SUPERADMIN
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.business_users (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null, -- OWNER, MANAGER, EMPLOYEE
  created_at timestamptz not null default timezone('utc', now()),
  unique (business_id, user_id)
);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null,
  timezone text not null,
  address text,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.bays (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations (id) on delete cascade,
  name text not null,
  display_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  profile_id uuid references public.profiles (id),
  display_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.employee_pins (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees (id) on delete cascade,
  pin_hash text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  location_id uuid not null references public.locations (id) on delete cascade,
  bay_id uuid not null references public.bays (id) on delete cascade,
  customer_profile_id uuid not null references public.profiles (id),
  start_time timestamptz not null,
  end_time timestamptz not null,
  status text not null default 'PENDING', -- PENDING, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED
  created_by_user_id uuid references auth.users (id),
  created_by_employee_id uuid references public.employees (id),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  location_id uuid references public.locations (id),
  actor_user_id uuid references auth.users (id),
  actor_employee_id uuid references public.employees (id),
  action_type text not null,
  metadata jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- Helpful indexes
create index if not exists idx_business_users_business_id on public.business_users (business_id);
create index if not exists idx_locations_business_id on public.locations (business_id);
create index if not exists idx_bays_location_id on public.bays (location_id);
create index if not exists idx_reservations_location_time on public.reservations (location_id, start_time, end_time);
create index if not exists idx_reservations_customer on public.reservations (customer_profile_id);

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_users enable row level security;
alter table public.locations enable row level security;
alter table public.bays enable row level security;
alter table public.employees enable row level security;
alter table public.employee_pins enable row level security;
alter table public.reservations enable row level security;
alter table public.audit_logs enable row level security;

-- profiles: users see/update only themselves; superadmin sees all
create policy "profiles_select_self_or_superadmin" on public.profiles
  for select using (
    id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

create policy "profiles_insert_self" on public.profiles
  for insert with check (
    id = auth.uid()
  );

create policy "profiles_update_self_or_superadmin" on public.profiles
  for update using (
    id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

-- businesses: public can read active businesses; members can read their business; superadmin sees all
create policy "businesses_select_public_active_or_member_or_superadmin" on public.businesses
  for select using (
    is_active
    or exists (
      select 1 from public.business_users bu
      where bu.business_id = businesses.id and bu.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

-- Allow create/update/delete only for superadmin for now
create policy "businesses_write_superadmin" on public.businesses
  for all using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  ) with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

-- business_users: members see their rows; superadmin sees all; owners manage their business
create policy "business_users_select_member_or_superadmin" on public.business_users
  for select using (
    user_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

create policy "business_users_write_owner_or_superadmin" on public.business_users
  for all using (
    exists (
      select 1 from public.business_users bu
      where bu.user_id = auth.uid() and bu.business_id = business_users.business_id and bu.role = 'OWNER'
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  ) with check (
    exists (
      select 1 from public.business_users bu
      where bu.user_id = auth.uid() and bu.business_id = business_users.business_id and bu.role = 'OWNER'
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

-- locations: public can read; owners/managers can write; superadmin all
create policy "locations_select_public_or_member_or_superadmin" on public.locations
  for select using (
    exists (select 1 from public.businesses b where b.id = locations.business_id and b.is_active)
    or exists (
      select 1 from public.business_users bu
      where bu.business_id = locations.business_id and bu.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

create policy "locations_write_owner_manager_or_superadmin" on public.locations
  for all using (
    exists (
      select 1 from public.business_users bu
      where bu.business_id = locations.business_id
        and bu.user_id = auth.uid()
        and bu.role in ('OWNER','MANAGER')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  ) with check (
    exists (
      select 1 from public.business_users bu
      where bu.business_id = locations.business_id
        and bu.user_id = auth.uid()
        and bu.role in ('OWNER','MANAGER')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

-- bays: public reads active bays; owners/managers write; superadmin all
create policy "bays_select_public_or_member_or_superadmin" on public.bays
  for select using (
    (is_active and exists (
      select 1 from public.locations l
      join public.businesses b on b.id = l.business_id
      where l.id = bays.location_id and b.is_active
    ))
    or exists (
      select 1 from public.business_users bu
      join public.locations l on l.id = bays.location_id
      where bu.business_id = l.business_id and bu.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

create policy "bays_write_owner_manager_or_superadmin" on public.bays
  for all using (
    exists (
      select 1 from public.business_users bu
      join public.locations l on l.id = bays.location_id
      where bu.business_id = l.business_id
        and bu.user_id = auth.uid()
        and bu.role in ('OWNER','MANAGER')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  ) with check (
    exists (
      select 1 from public.business_users bu
      join public.locations l on l.id = bays.location_id
      where bu.business_id = l.business_id
        and bu.user_id = auth.uid()
        and bu.role in ('OWNER','MANAGER')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

-- employees: visible to business members; superadmin sees all; write owners/managers/superadmin
create policy "employees_select_member_or_superadmin" on public.employees
  for select using (
    exists (
      select 1 from public.business_users bu
      where bu.business_id = employees.business_id and bu.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

create policy "employees_write_owner_manager_or_superadmin" on public.employees
  for all using (
    exists (
      select 1 from public.business_users bu
      where bu.business_id = employees.business_id
        and bu.user_id = auth.uid()
        and bu.role in ('OWNER','MANAGER')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  ) with check (
    exists (
      select 1 from public.business_users bu
      where bu.business_id = employees.business_id
        and bu.user_id = auth.uid()
        and bu.role in ('OWNER','MANAGER')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

-- employee_pins: restrict to business members; superadmin all; service-role bypasses RLS for PIN verification
create policy "employee_pins_select_member_or_superadmin" on public.employee_pins
  for select using (
    exists (
      select 1 from public.business_users bu
      join public.employees e on e.id = employee_pins.employee_id
      where bu.business_id = e.business_id and bu.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

create policy "employee_pins_write_owner_manager_or_superadmin" on public.employee_pins
  for all using (
    exists (
      select 1 from public.business_users bu
      join public.employees e on e.id = employee_pins.employee_id
      where bu.business_id = e.business_id
        and bu.user_id = auth.uid()
        and bu.role in ('OWNER','MANAGER')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  ) with check (
    exists (
      select 1 from public.business_users bu
      join public.employees e on e.id = employee_pins.employee_id
      where bu.business_id = e.business_id
        and bu.user_id = auth.uid()
        and bu.role in ('OWNER','MANAGER')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

-- reservations: customer sees own; business members see within their business; superadmin sees all
create policy "reservations_select_customer_member_superadmin" on public.reservations
  for select using (
    customer_profile_id = auth.uid()
    or exists (
      select 1 from public.business_users bu
      where bu.business_id = reservations.business_id and bu.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

create policy "reservations_insert_customer_or_business" on public.reservations
  for insert with check (
    customer_profile_id = auth.uid()
    or exists (
      select 1 from public.business_users bu
      where bu.business_id = reservations.business_id and bu.user_id = auth.uid()
    )
  );

create policy "reservations_update_customer_or_business_or_superadmin" on public.reservations
  for update using (
    customer_profile_id = auth.uid()
    or exists (
      select 1 from public.business_users bu
      where bu.business_id = reservations.business_id and bu.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  ) with check (
    customer_profile_id = auth.uid()
    or exists (
      select 1 from public.business_users bu
      where bu.business_id = reservations.business_id and bu.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

-- audit_logs: business members see their business logs; superadmin sees all
create policy "audit_logs_select_member_or_superadmin" on public.audit_logs
  for select using (
    exists (
      select 1 from public.business_users bu
      where bu.business_id = audit_logs.business_id and bu.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );

create policy "audit_logs_insert_member_or_superadmin" on public.audit_logs
  for insert with check (
    exists (
      select 1 from public.business_users bu
      where bu.business_id = audit_logs.business_id and bu.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'SUPERADMIN')
  );
