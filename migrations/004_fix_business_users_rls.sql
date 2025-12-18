-- Fix infinite recursion in RLS policy for public.business_users.
-- The previous policy referenced public.business_users inside its own USING/WITH CHECK,
-- which can trigger "infinite recursion detected" errors.

create or replace function public.is_business_owner(target_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.business_users bu
    where bu.business_id = target_business_id
      and bu.user_id = auth.uid()
      and bu.role = 'OWNER'
  );
$$;

drop policy if exists "business_users_write_owner_or_superadmin" on public.business_users;

create policy "business_users_write_owner_or_superadmin" on public.business_users
  for all
  using (
    public.is_business_owner(business_id)
    or exists (
      select 1
      from public.profiles p
      where p.id = auth.uid() and p.primary_role = 'SUPERADMIN'
    )
  )
  with check (
    public.is_business_owner(business_id)
    or exists (
      select 1
      from public.profiles p
      where p.id = auth.uid() and p.primary_role = 'SUPERADMIN'
    )
  );

