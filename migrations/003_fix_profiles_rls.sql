-- Fix profiles RLS to avoid self-referential superadmin checks causing recursion.

-- Drop old policies
drop policy if exists "profiles_select_self_or_superadmin" on public.profiles;
drop policy if exists "profiles_insert_self" on public.profiles;
drop policy if exists "profiles_update_self_or_superadmin" on public.profiles;

-- New policies:
-- Allow users to read/update their own profile; allow service role to bypass for admin flows.
create policy "profiles_select_self_or_service_role" on public.profiles
  for select using (
    id = auth.uid()
    or auth.role() = 'service_role'
  );

create policy "profiles_insert_self_or_service_role" on public.profiles
  for insert with check (
    id = auth.uid()
    or auth.role() = 'service_role'
  );

create policy "profiles_update_self_or_service_role" on public.profiles
  for update using (
    id = auth.uid()
    or auth.role() = 'service_role'
  ) with check (
    id = auth.uid()
    or auth.role() = 'service_role'
  );
