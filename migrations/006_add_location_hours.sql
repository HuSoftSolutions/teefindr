-- Add flexible location configuration fields.
-- hours_of_operation is stored as JSON so we can extend configuration later.

alter table public.locations
  add column if not exists hours_of_operation jsonb not null default '{}'::jsonb;

