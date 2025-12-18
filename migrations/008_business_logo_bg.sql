-- Business logo background preference (for contrast behind transparent logos).

alter table public.businesses
  add column if not exists logo_bg text;

update public.businesses
set logo_bg = 'LIGHT'
where logo_bg is null;

alter table public.businesses
  alter column logo_bg set default 'LIGHT',
  alter column logo_bg set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'businesses_logo_bg_check'
  ) then
    alter table public.businesses
      add constraint businesses_logo_bg_check check (logo_bg in ('LIGHT', 'DARK'));
  end if;
end $$;

