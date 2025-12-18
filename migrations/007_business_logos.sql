-- Business logos: store a logo path on the business and assets in a public storage bucket.

alter table public.businesses
  add column if not exists logo_path text;

-- Create a public storage bucket for business logos.
-- Note: storage schema exists in Supabase projects.
insert into storage.buckets (id, name, public)
values ('business-logos', 'business-logos', true)
on conflict (id) do update set public = true;

-- Helper: business admins are OWNER/MANAGER or SUPERADMIN.
create or replace function public.is_business_admin(target_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    exists (
      select 1
      from public.business_users bu
      where bu.business_id = target_business_id
        and bu.user_id = auth.uid()
        and bu.role in ('OWNER','MANAGER')
    )
    or exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.primary_role = 'SUPERADMIN'
    );
$$;

-- Public read access for the logo bucket.
drop policy if exists "business_logos_public_read" on storage.objects;
create policy "business_logos_public_read" on storage.objects
  for select
  using (bucket_id = 'business-logos');

-- Business admins can manage objects scoped to their business folder:
-- object name format: business/<business_id>/...
drop policy if exists "business_logos_admin_insert" on storage.objects;
create policy "business_logos_admin_insert" on storage.objects
  for insert
  with check (
    bucket_id = 'business-logos'
    and split_part(name, '/', 1) = 'business'
    and (
      case
        when split_part(name, '/', 2) ~* '^[0-9a-f-]{36}$'
          then public.is_business_admin(split_part(name, '/', 2)::uuid)
        else false
      end
    )
  );

drop policy if exists "business_logos_admin_update" on storage.objects;
create policy "business_logos_admin_update" on storage.objects
  for update
  using (
    bucket_id = 'business-logos'
    and split_part(name, '/', 1) = 'business'
    and (
      case
        when split_part(name, '/', 2) ~* '^[0-9a-f-]{36}$'
          then public.is_business_admin(split_part(name, '/', 2)::uuid)
        else false
      end
    )
  )
  with check (
    bucket_id = 'business-logos'
    and split_part(name, '/', 1) = 'business'
    and (
      case
        when split_part(name, '/', 2) ~* '^[0-9a-f-]{36}$'
          then public.is_business_admin(split_part(name, '/', 2)::uuid)
        else false
      end
    )
  );

drop policy if exists "business_logos_admin_delete" on storage.objects;
create policy "business_logos_admin_delete" on storage.objects
  for delete
  using (
    bucket_id = 'business-logos'
    and split_part(name, '/', 1) = 'business'
    and (
      case
        when split_part(name, '/', 2) ~* '^[0-9a-f-]{36}$'
          then public.is_business_admin(split_part(name, '/', 2)::uuid)
        else false
      end
    )
  );

