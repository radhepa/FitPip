-- FitPip / optional private food diary. Run after offline_sync. Safe to re-run.
alter table public.user_settings
  add column if not exists calorie_tracking text check (calorie_tracking in ('on', 'off')),
  add column if not exists calorie_goal integer check (calorie_goal between 1 and 99999);

create table if not exists public.food_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  eaten_on    date not null,
  meal        text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snack')),
  name        text not null check (char_length(trim(name)) between 1 and 150),
  brand       text check (char_length(brand) <= 100),
  serving     text not null check (char_length(trim(serving)) between 1 and 100),
  servings    numeric not null check (servings > 0 and servings <= 1000),
  -- Per serving. An unknown nutrient is different from zero.
  kcal        numeric not null check (kcal between 0 and 99999),
  protein     numeric check (protein between 0 and 9999),
  carbs       numeric check (carbs between 0 and 9999),
  fat         numeric check (fat between 0 and 9999),
  source      text not null check (source in ('quick', 'custom', 'usda', 'off')),
  external_id text check (char_length(external_id) <= 32),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  modified_at timestamptz not null default clock_timestamp()
);

create index if not exists food_entries_user_modified_idx on public.food_entries (user_id, modified_at);

drop trigger if exists food_entries_set_updated_at on public.food_entries;
create trigger food_entries_set_updated_at before update on public.food_entries
  for each row execute function public.set_updated_at();

drop trigger if exists food_entries_touch_modified_at on public.food_entries;
create trigger food_entries_touch_modified_at before insert or update on public.food_entries
  for each row execute function public.touch_modified_at();

drop trigger if exists food_entries_record_deletion on public.food_entries;
create trigger food_entries_record_deletion after delete on public.food_entries
  for each row execute function public.record_deletion();

alter table public.food_entries enable row level security;
revoke all on public.food_entries from anon;
grant select, insert, update, delete on public.food_entries to authenticated;

drop policy if exists "food_entries_owner_all" on public.food_entries;
create policy "food_entries_owner_all" on public.food_entries
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
