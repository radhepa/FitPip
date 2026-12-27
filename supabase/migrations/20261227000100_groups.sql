-- FitPip / gym buddies. Safe to re-run. See docs/gym-buddies.md.
-- Sync relies on the existing owner-only policies. Keep all group data off that path.
create schema if not exists buddy;
revoke all on schema buddy from public, anon, authenticated;

create table if not exists buddy.groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  -- A one-to-one spelling of a random UUID with no 0/O or 1/I/L ambiguity.
  invite_code text not null unique default translate(replace(gen_random_uuid()::text, '-', ''),
                                                     '0123456789abcdef', 'ABCDEFGHJKMNPQRT'),
  started_at  timestamptz
);

-- The lowest surviving membership id owns the group, even after an auth.users cascade.
-- A fresh id on rejoining also means a fresh commitment and day history.
create table if not exists buddy.members (
  id           bigint generated always as identity primary key,
  group_id     uuid not null references buddy.groups on delete cascade,
  user_id      uuid not null references auth.users on delete cascade,
  display_name text not null,
  time_zone    text not null,
  unique (user_id, group_id)
);
create index if not exists members_group_order_idx on buddy.members (group_id, id);

create table if not exists buddy.commitments (
  member_id       bigint not null references buddy.members on delete cascade,
  starts_on       date not null,
  time_zone       text not null,
  schedule        jsonb not null,
  punishment_kind text not null,
  punishment      text not null,
  primary key (member_id, starts_on)
);

create table if not exists buddy.responses (
  member_id   bigint not null references buddy.members on delete cascade,
  day         date not null,
  reason      text,
  reviewed_by uuid references auth.users on delete set null,
  valid       boolean,
  settled     boolean not null default false,
  primary key (member_id, day)
);

-- No foreign keys. Moderators need the original evidence even after a group is gone.
create table if not exists public.buddy_reports (
  id            uuid primary key default gen_random_uuid(),
  reporter_id   uuid not null,
  reported_id   uuid not null,
  group_id      uuid not null,
  reason        text not null,
  reported_name text not null,
  punishment    text,
  created_at    timestamptz not null default now()
);

alter table buddy.groups enable row level security;
alter table buddy.members enable row level security;
alter table buddy.commitments enable row level security;
alter table buddy.responses enable row level security;
alter table public.buddy_reports enable row level security;

revoke all on public.buddy_reports from public, anon, authenticated;
grant select on public.buddy_reports to service_role;

create or replace function buddy.delete_empty_group()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- Serialize the last departure with joins and other account deletions.
  perform 1 from buddy.groups where id = old.group_id for update;
  delete from buddy.groups where id = old.group_id
    and not exists (select 1 from buddy.members where group_id = old.group_id);
  return old;
end;
$$;

drop trigger if exists delete_empty_group on buddy.members;
create trigger delete_empty_group after delete on buddy.members
  for each row execute function buddy.delete_empty_group();

-- ---------------------------------------------------------------------------
-- Private checks, also used by the invite and read paths.

create or replace function buddy.me()
returns uuid language plpgsql stable set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null or not exists (select 1 from auth.users where id = me) then
    raise exception 'Sign in to use gym buddies.';
  end if;
  return me;
end;
$$;

-- All group writes take the same lock. Check membership again after waiting for it.
create or replace function buddy.lock_member(p_group uuid, owner_only boolean default false)
returns bigint language plpgsql set search_path = '' as $$
declare
  me uuid := buddy.me();
  member_id bigint;
begin
  perform 1 from buddy.groups g join buddy.members m on m.group_id = g.id
    where g.id = p_group and m.user_id = me for update of g;
  if not found then raise exception 'Group unavailable.'; end if;
  select id into member_id from buddy.members where group_id = p_group and user_id = me;
  if not found then raise exception 'Group unavailable.'; end if;
  if owner_only and exists (select 1 from buddy.members where group_id = p_group and id < member_id) then
    raise exception 'Only the owner can do that.';
  end if;
  return member_id;
end;
$$;

create or replace function buddy.checked_text(value text, field text, max_length integer)
returns text language plpgsql immutable set search_path = '' as $$
begin
  value := btrim(value, E' \t\n\r\f\013');
  if value is null or char_length(value) not between 1 and max_length then
    raise exception '% must be 1 to % characters.', field, max_length;
  end if;
  return value;
end;
$$;

create or replace function buddy.check_zone(zone_name text)
returns void language plpgsql stable set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = zone_name) then
    raise exception 'Choose a valid time zone.';
  end if;
end;
$$;

-- Enforce sync's last-write-wins rule if an older settings upload races a join after its pull.
create or replace function buddy.skip_stale_settings()
returns trigger language plpgsql set search_path = '' as $$
begin
  return null;
end;
$$;

drop trigger if exists buddy_skip_stale_settings on public.user_settings;
create trigger buddy_skip_stale_settings before update on public.user_settings
  for each row when (new.updated_at < old.updated_at) execute function buddy.skip_stale_settings();

create or replace function buddy.add_member(p_group uuid, p_user uuid, p_display_name text, p_time_zone text)
returns void language plpgsql set search_path = '' as $$
begin
  perform buddy.check_zone(p_time_zone);
  p_display_name := buddy.checked_text(p_display_name, 'Display name', 40);
  if exists (select 1 from buddy.members where group_id = p_group and user_id = p_user) then
    return;
  end if;
  if (select count(*) from buddy.members where group_id = p_group) >= 10 then
    raise exception 'This group is full.';
  end if;
  insert into buddy.members (group_id, user_id, display_name, time_zone)
  values (p_group, p_user, p_display_name, p_time_zone);
  -- Device sync compares updated_at in milliseconds, even when its clock is ahead.
  insert into public.user_settings (user_id, display_name) values (p_user, p_display_name)
  on conflict (user_id) do update set display_name = excluded.display_name,
    updated_at = greatest(excluded.updated_at, user_settings.updated_at + interval '1 millisecond')
  where user_settings.display_name is distinct from excluded.display_name;
end;
$$;

create or replace function public.create_group(p_name text, p_display_name text, p_time_zone text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := buddy.me();
  new_group uuid;
begin
  insert into buddy.groups (name) values (buddy.checked_text(p_name, 'Group name', 40))
    returning id into new_group;
  perform buddy.add_member(new_group, me, p_display_name, p_time_zone);
  return new_group;
end;
$$;

create or replace function public.join_group(p_code text, p_display_name text, p_time_zone text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := buddy.me();
  target uuid;
begin
  select id into target from buddy.groups where invite_code = upper(btrim(p_code)) for update;
  if not found then raise exception 'This invite is no longer valid.'; end if;
  perform buddy.add_member(target, me, p_display_name, p_time_zone);
  return target;
end;
$$;

create or replace function public.start_group(p_group uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform buddy.lock_member(p_group, true);
  if (select count(*) from buddy.members where group_id = p_group) < 2 then
    raise exception 'At least two people need to join first.';
  end if;
  update buddy.groups set started_at = now() where id = p_group and started_at is null;
  if not found then raise exception 'This group has already started.'; end if;
end;
$$;

create or replace function public.rename_group(p_group uuid, p_name text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform buddy.lock_member(p_group, true);
  update buddy.groups set name = buddy.checked_text(p_name, 'Group name', 40) where id = p_group;
end;
$$;

create or replace function public.reset_invite(p_group uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  code text;
begin
  perform buddy.lock_member(p_group, true);
  update buddy.groups set invite_code = default where id = p_group returning invite_code into code;
  return code;
end;
$$;

create or replace function public.remove_member(p_group uuid, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform buddy.lock_member(p_group, true);
  if p_user = auth.uid() then raise exception 'Use Leave group to leave.'; end if;
  delete from buddy.members where group_id = p_group and user_id = p_user;
  if not found then raise exception 'Member unavailable.'; end if;
  update buddy.groups set invite_code = default where id = p_group;
end;
$$;

create or replace function public.leave_group(p_group uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  mine bigint := buddy.lock_member(p_group);
begin
  delete from buddy.members where id = mine;
end;
$$;

-- ---------------------------------------------------------------------------
-- A pending version is editable until it takes effect. Keep the zone on EACH version
-- so a subsequent edit cannot move last week's workout into a different day.

create or replace function public.save_commitment(
  p_group uuid, p_schedule jsonb, p_punishment_kind text, p_punishment text, p_time_zone text
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  mine bigint := buddy.lock_member(p_group);
  item jsonb;
  weekday integer;
  label text;
  schedule jsonb := '[]';
  today date;
begin
  perform buddy.check_zone(p_time_zone);
  if p_punishment_kind is null or p_punishment_kind not in ('dare', 'favor', 'custom') then
    raise exception 'Choose a dare, a favor or a custom punishment.';
  end if;
  if jsonb_typeof(p_schedule) is distinct from 'array' then
    raise exception 'Choose your training days.';
  end if;
  if jsonb_array_length(p_schedule) not between 1 and 7 then
    raise exception 'Choose one to seven training days.';
  end if;
  for item in select value from jsonb_array_elements(p_schedule) loop
    if item -> 'weekday' is null or not ('[0,1,2,3,4,5,6]'::jsonb @> (item -> 'weekday'))
       or jsonb_typeof(item -> 'weekday') <> 'number' then
      raise exception 'Choose a weekday from 0 to 6.';
    end if;
    weekday := (item -> 'weekday')::integer;
    if schedule @> jsonb_build_array(jsonb_build_object('weekday', weekday)) then
      raise exception 'Choose each weekday only once.';
    end if;
    label := nullif(btrim(item ->> 'label'), '');
    if jsonb_typeof(item -> 'label') not in ('string', 'null') or char_length(label) > 40 then
      raise exception 'Use a label of up to 40 characters.';
    end if;
    schedule := schedule || jsonb_build_object('weekday', weekday, 'label', label);
  end loop;

  delete from buddy.commitments where member_id = mine and starts_on > (now() at time zone time_zone)::date;
  select (now() at time zone time_zone)::date into today from buddy.commitments
    where member_id = mine order by starts_on desc limit 1;
  -- A move west must not overwrite the day already underway in the previous zone.
  today := greatest(today, (now() at time zone p_time_zone)::date);
  insert into buddy.commitments (member_id, starts_on, time_zone, schedule, punishment_kind, punishment)
  values (mine, today + 1, p_time_zone, schedule, p_punishment_kind,
          buddy.checked_text(p_punishment, 'Punishment', 200));
end;
$$;

-- Read the latest plan for editing, even if it first counts tomorrow.
create or replace view buddy.roster as
select m.id, m.group_id, m.user_id, coalesce(nullif(btrim(s.display_name), ''), m.display_name) as name,
       nullif(to_jsonb(s) -> 'avatar', 'null'::jsonb) as avatar,
       coalesce(s.weight_unit, 'lb') as weight_unit, coalesce(s.distance_unit, 'mi') as distance_unit,
       coalesce(c.time_zone, m.time_zone) as time_zone, c.schedule, c.punishment_kind, c.punishment,
       m.id = (select first.id from buddy.members first where first.group_id = m.group_id
               order by first.id limit 1) as is_owner
from buddy.members m
left join public.user_settings s on s.user_id = m.user_id
left join lateral (
  select * from buddy.commitments where member_id = m.id order by starts_on desc limit 1
) c on true;

create or replace function public.preview_invite(p_code text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := buddy.me();
  preview jsonb;
begin
  select jsonb_build_object(
    'group_id', g.id, 'group_name', g.name, 'invited_by', max(m.name) filter (where m.is_owner),
    'member_count', count(*), 'full', count(*) >= 10, 'already_member', bool_or(m.user_id = me)
  ) into preview
  from buddy.groups g join buddy.roster m on m.group_id = g.id
  where g.invite_code = upper(btrim(p_code)) group by g.id;
  if not found then raise exception 'This invite is no longer valid.'; end if;
  return preview;
end;
$$;

create or replace function public.report_member(p_group uuid, p_user uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform buddy.lock_member(p_group);
  if p_user = auth.uid() then raise exception 'You can only report another member.'; end if;
  insert into public.buddy_reports (reporter_id, reported_id, group_id, reason, reported_name, punishment)
  select auth.uid(), p_user, p_group, buddy.checked_text(p_reason, 'Reason', 300), name, punishment
    from buddy.roster where group_id = p_group and user_id = p_user;
  if not found then raise exception 'Member unavailable.'; end if;
end;
$$;

-- One source of truth for the read paths and all three day actions. Only generate
-- 14 local dates. Pad the indexed UTC range by one day either side for all zones.
-- Pick the version in force at each start once: testing each day's zone separately
-- would overlap or skip hours when the member moves.
create or replace view buddy.days as
select m.id as member_id, d.day, planned.item ->> 'label' as label,
       case when workout.day is not null then 'done'
            when planned.item is null then 'rest'
            when r.settled then 'settled'
            when r.valid then 'excused'
            when not r.valid then 'owed'
            when r.reason is not null then 'waiting'
            when d.day = live.today then 'planned'
            else 'missed' end as status,
       r.reason, r.reviewed_by, c.punishment
from buddy.members m
join buddy.groups g on g.id = m.group_id and g.started_at is not null
cross join lateral (
  select starts_on, (now() at time zone time_zone)::date as today
    from buddy.commitments
   where member_id = m.id and starts_on <= (now() at time zone time_zone)::date
   order by starts_on desc limit 1
) live
cross join lateral (
  select array_agg(distinct w.day) as days from public.sessions s
  cross join lateral (
    select (s.started_at at time zone time_zone)::date as day from buddy.commitments
     where member_id = m.id and starts_on <= (s.started_at at time zone time_zone)::date
     order by starts_on desc limit 1
  ) w
   where s.user_id = m.user_id and s.ended_at is not null
     and s.started_at >= (live.today - 14)::timestamp at time zone 'UTC'
     and s.started_at < (live.today + 2)::timestamp at time zone 'UTC'
     and exists (select 1 from public.sets t where t.session_id = s.id and t.user_id = m.user_id)
) recent
cross join generate_series(0, 13) as n(ago)
cross join lateral (select live.today - n.ago as day) d
cross join lateral (
  select schedule, time_zone, punishment from buddy.commitments
   where member_id = m.id and starts_on <= d.day and starts_on <= live.starts_on
   order by starts_on desc limit 1
) c
left join lateral jsonb_array_elements(c.schedule) as planned(item)
  on (planned.item -> 'weekday')::integer = extract(dow from d.day)
left join unnest(recent.days) as workout(day) on workout.day = d.day
left join buddy.responses r on r.member_id = m.id and r.day = d.day and workout.day is null
where d.day >= (g.started_at at time zone c.time_zone)::date;

create or replace function public.give_reason(p_group uuid, p_date text, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  mine bigint := buddy.lock_member(p_group);
begin
  insert into buddy.responses (member_id, day, reason)
  select mine, day, buddy.checked_text(p_reason, 'Reason', 300)
    from buddy.days where member_id = mine and day::text = p_date and status in ('planned', 'missed');
  if not found then raise exception 'Choose today or a recent missed day.'; end if;
end;
$$;

create or replace function public.review_reason(p_group uuid, p_user uuid, p_date text, p_valid boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  mine bigint := buddy.lock_member(p_group);
begin
  if p_user = auth.uid() then raise exception 'Someone else must review your reason.'; end if;
  if p_valid is null then raise exception 'Accept or turn down the reason.'; end if;
  if not exists (select 1 from buddy.commitments where member_id = mine) then
    raise exception 'Post your schedule and punishment first.';
  end if;
  update buddy.responses r set reviewed_by = auth.uid(), valid = p_valid
    from buddy.days d join buddy.members m on m.id = d.member_id
   where m.group_id = p_group and m.user_id = p_user and d.day::text = p_date
     and d.status = 'waiting' and r.member_id = d.member_id and r.day = d.day and r.valid is null;
  if not found then raise exception 'This reason is no longer awaiting review.'; end if;
end;
$$;

create or replace function public.settle_punishment(p_group uuid, p_date text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  mine bigint := buddy.lock_member(p_group);
begin
  insert into buddy.responses (member_id, day, settled)
  select mine, day, true from buddy.days
   where member_id = mine and day::text = p_date and status in ('missed', 'owed')
  on conflict (member_id, day) do update set settled = true;
  if not found then raise exception 'There is no punishment due for that day.'; end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Build only the fields in src/types/groups.ts. Never serialize a workout, set
-- or settings row wholesale. An offline workout supersedes even a reviewed reason.

create or replace view buddy.profiles as
select m.id, m.group_id, m.user_id, m.weight_unit, m.distance_unit, m.time_zone,
       jsonb_build_object(
         'user_id', m.user_id, 'name', m.name, 'avatar', m.avatar, 'is_owner', m.is_owner,
         'is_me', m.user_id = (select auth.uid()), 'ready', m.schedule is not null
       ) || case when g.started_at is null or m.user_id = (select auth.uid()) or exists (
         select 1 from buddy.members mine join buddy.commitments c on c.member_id = mine.id
          where mine.group_id = m.group_id and mine.user_id = (select auth.uid())
       ) then jsonb_build_object(
         'schedule', coalesce(m.schedule, '[]'), 'punishment_kind', m.punishment_kind,
         'punishment', m.punishment, 'days', coalesce(history.days, '[]')
       ) else '{"schedule":[],"punishment_kind":null,"punishment":null,"days":[]}'::jsonb end as member
from buddy.roster m
join buddy.groups g on g.id = m.group_id
left join lateral (
  select jsonb_agg(jsonb_build_object(
    'date', d.day, 'status', d.status, 'label', d.label,
    'punishment', case when d.status in ('missed', 'waiting', 'owed', 'settled') then d.punishment end,
    'reason', d.reason, 'reviewed_by', d.reviewed_by
  ) order by d.day) as days
  from buddy.days d where d.member_id = m.id
) history on true;

create or replace view buddy.group_data as
select g.id, jsonb_build_object(
  'id', g.id, 'name', g.name, 'invite_code', g.invite_code,
  'status', case when g.started_at is null then 'forming' else 'active' end,
  'members', (select jsonb_agg(p.member order by p.id) from buddy.profiles p where p.group_id = g.id)
) as data from buddy.groups g;

create or replace function public.my_groups()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := buddy.me();
begin
  return (select coalesce(jsonb_agg(g.data order by m.id), '[]')
            from buddy.members m join buddy.group_data g on g.id = m.group_id
           where m.user_id = me);
end;
$$;

create or replace function public.get_group(p_group uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := buddy.me();
  result jsonb;
begin
  select g.data into result from buddy.members m join buddy.group_data g on g.id = m.group_id
    where m.user_id = me and m.group_id = p_group;
  if not found then raise exception 'Group unavailable.'; end if;
  return result;
end;
$$;

create or replace function public.get_buddy(p_group uuid, p_user uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := buddy.me();
  mine buddy.members;
  profile buddy.profiles;
begin
  select * into mine from buddy.members where user_id = me and group_id = p_group;
  if not found then raise exception 'Group unavailable.'; end if;
  if exists (select 1 from buddy.groups where id = p_group and started_at is not null)
     and not exists (select 1 from buddy.commitments where member_id = mine.id) then
    raise exception 'Post your schedule and punishment first.';
  end if;
  select * into profile from buddy.profiles where group_id = p_group and user_id = p_user;
  if not found then raise exception 'Member unavailable.'; end if;

  return (
    with finished as not materialized (
      select id, name, started_at, ended_at from public.sessions
       where user_id = p_user and started_at is not null and ended_at is not null
    ), recent as (
      select * from finished order by started_at desc, id limit 20
    ), exercises as (
      select t.session_id, min(t.set_order) as position, e.name, e.category, e.tracking,
             jsonb_agg(jsonb_build_object(
               'reps', t.reps, 'weight', t.weight,
               'duration_seconds', t.duration_seconds, 'distance_m', t.distance_m
             ) order by t.set_order, t.id) as sets
      from recent s join public.sets t on t.session_id = s.id and t.user_id = p_user
      join public.exercises e on e.id = t.exercise_id and e.user_id = p_user
      group by t.session_id, e.id
    ), bests as (
      select distinct on (e.id) e.name as exercise, t.weight, t.reps,
             (s.started_at at time zone profile.time_zone)::date as date
      from finished s join public.sets t on t.session_id = s.id and t.user_id = p_user
      join public.exercises e on e.id = t.exercise_id and e.user_id = p_user
      where e.tracking = 'reps' and t.weight > 0
      order by e.id, t.weight desc, t.reps desc, s.started_at desc
    )
    select jsonb_build_object(
      'member', profile.member, 'weight_unit', profile.weight_unit, 'distance_unit', profile.distance_unit,
      'workouts', coalesce((select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'started_at', s.started_at, 'ended_at', s.ended_at,
        'exercises', coalesce((select jsonb_agg(jsonb_build_object(
          'name', e.name, 'category', e.category, 'tracking', e.tracking, 'sets', e.sets
        ) order by e.position, e.name) from exercises e where e.session_id = s.id), '[]')
      ) order by s.started_at desc, s.id) from recent s), '[]'),
      'bests', coalesce((select jsonb_agg(b order by b.weight desc, b.exercise) from bests b), '[]')
    )
  );
end;
$$;

-- Supabase can grant new objects to the API roles by default.
revoke all on all tables in schema buddy from public, anon, authenticated;
revoke all on all sequences in schema buddy from public, anon, authenticated;
revoke all on all functions in schema buddy from public, anon, authenticated;

revoke all on function
  public.my_groups(), public.get_group(uuid), public.get_buddy(uuid, uuid),
  public.create_group(text, text, text), public.preview_invite(text), public.join_group(text, text, text),
  public.start_group(uuid), public.rename_group(uuid, text), public.reset_invite(uuid),
  public.remove_member(uuid, uuid), public.leave_group(uuid),
  public.save_commitment(uuid, jsonb, text, text, text), public.give_reason(uuid, text, text),
  public.review_reason(uuid, uuid, text, boolean), public.settle_punishment(uuid, text),
  public.report_member(uuid, uuid, text)
from public, anon;

grant execute on function
  public.my_groups(), public.get_group(uuid), public.get_buddy(uuid, uuid),
  public.create_group(text, text, text), public.preview_invite(text), public.join_group(text, text, text),
  public.start_group(uuid), public.rename_group(uuid, text), public.reset_invite(uuid),
  public.remove_member(uuid, uuid), public.leave_group(uuid),
  public.save_commitment(uuid, jsonb, text, text, text), public.give_reason(uuid, text, text),
  public.review_reason(uuid, uuid, text, boolean), public.settle_punishment(uuid, text),
  public.report_member(uuid, uuid, text)
to authenticated;
