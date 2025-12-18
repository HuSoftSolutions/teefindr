-- Add additional bay configuration fields.
-- - player_limit: maximum number of players supported by the bay
-- - slot_interval_minutes: default booking slot interval
-- - features: list of feature labels for display

alter table public.bays
  add column if not exists player_limit int not null default 4,
  add column if not exists slot_interval_minutes int not null default 15,
  add column if not exists features text[] not null default '{}';

