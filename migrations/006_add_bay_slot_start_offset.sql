-- Add per-bay slot start offset (minutes from location open).
-- Enables staggered schedules (e.g., Bay A starts on :00, Bay B on :05).

alter table public.bays
  add column if not exists slot_start_offset_minutes int not null default 0;

