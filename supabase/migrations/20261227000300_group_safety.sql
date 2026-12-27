-- FitPip / gym buddies: safety (App Review guideline 1.2). Safe to re-run. See docs/gym-buddies.md.
-- Adds a word filter, blocking, bans that take effect at once, and an alert when someone is reported.
-- Run after 20261227000100_groups.sql. Re-running that file undoes parts of this one: run this one again after it.

-- ---------------------------------------------------------------------------
-- Word filter: slurs, sexual content, strong swearing and telling people to hurt themselves.
-- shortcut: a short English list, whole words only. Extend it when reports show what gets through.
-- Left out on purpose because they are also names, exercises or everyday words: dick, cock, dyke,
-- coon, kike, spic, niger, suicide(s) (a sprint drill), snatch, jerk, ass.

create or replace function buddy.is_clean(value text)
returns boolean language plpgsql immutable set search_path = '' as $$
begin
  if value is null then return true; end if;
  -- Accents, invisible characters and look-alike digits must not hide a word.
  value := lower(normalize(value, NFKD));
  value := regexp_replace(value, '[\u0300-\u036f\u00ad\u200b-\u200f\u2060\ufeff]', '', 'g');
  value := translate(value, '013457@$_', 'oieastas ');
  -- "f u c k" and "f.u.c.k" read as one word.
  value := regexp_replace(value, '\m(\w)[^[:alnum:]]+(?=\w\M)', '\1', 'g');
  return value !~ ('f+u+c+k+'
    || '|\m(bull|horse|dip)?s+h+i+t+(s|ty|head|face|hole|bag)*\M'
    || '|\m(c+u+n+t+|b+i+t+c+h+|w+h+o+r+e+|s+l+u+t+|t+w+a+t+|assh+o+l+e+)(s|es|y|ty)?\M'
    || '|\mn+i+g+g+(a|ah|er|uh)+[sz]*\M|\mf+a+g+(g+o+t+)?s?\M|\m(chink|gook|paki|raghead|towelhead|wetback|beaner)s?\M'
    || '|\m(kikes|spics|trann(y|ies)|retard(ed|s)?|nazis?|hitler)\M'
    || '|\m(porn\w*|hentai|nudes?|naked|sexting|dildos?|boobs?|tits|penis(es)?|puss(y|ies)|anal|blow ?jobs?|hand ?jobs?|cumshots?)\M'
    || '|\m(dick ?(head|pic)s?|cock ?suck\w*|suck my \w+|masturbat\w*|orgasm\w*|wank(er|ers|ing)?)\M'
    || '|\m(rap(e|ed|es|ist|ists|ing)|molest\w*|p(a)?edo(phile)?s?|incest)\M'
    || '|\m(kys|(kill|hang) (yourself|urself|ur self|your self)|commit suicide)\M');
end;
$$;

-- For names that come from someone's own log, which is synced and must never be refused.
create or replace function buddy.shown(value text)
returns text language sql immutable set search_path = '' as $$
  select case when buddy.is_clean(value) then value else 'Hidden name' end;
$$;

create or replace function buddy.checked_text(value text, field text, max_length integer)
returns text language plpgsql immutable set search_path = '' as $$
begin
  value := btrim(value, E' \t\n\r\f\013');
  if value is null or char_length(value) not between 1 and max_length then
    raise exception '% must be 1 to % characters.', field, max_length;
  end if;
  if not buddy.is_clean(value) then
    raise exception '% has words that aren''t allowed here. Please change it.', field;
  end if;
  return value;
end;
$$;

create or replace function buddy.check_labels()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from jsonb_array_elements(new.schedule) d where not buddy.is_clean(d ->> 'label')) then
    raise exception 'A training day has words that aren''t allowed here. Please change it.';
  end if;
  return new;
end;
$$;

drop trigger if exists check_labels on buddy.commitments;
create trigger check_labels before insert on buddy.commitments
  for each row execute function buddy.check_labels();

-- The name in the synced settings can change at any time: show the one checked on joining instead of a bad one.
create or replace view buddy.roster as
select m.id, m.group_id, m.user_id, coalesce(case when buddy.is_clean(s.display_name) then nullif(btrim(s.display_name), '') end, m.display_name) as name,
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

-- ---------------------------------------------------------------------------
-- Blocking. Two people with a block between them, whoever made it, don't see each other in any group.

create table if not exists buddy.blocks (
  blocker    uuid not null references auth.users on delete cascade,
  blocked    uuid not null references auth.users on delete cascade,
  name       text not null,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);
create index if not exists blocks_blocked_idx on buddy.blocks (blocked);
alter table buddy.blocks enable row level security;

create or replace function buddy.apart(a uuid, b uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from buddy.blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a));
$$;

-- Takes effect at once for someone banned in Supabase (Authentication > Users), not when their sign-in expires.
create or replace function buddy.me()
returns uuid language plpgsql stable set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null or not exists (select 1 from auth.users where id = me
    and (banned_until is null or banned_until <= now())) then
    raise exception 'Sign in to use gym buddies.';
  end if;
  return me;
end;
$$;

create or replace function public.join_group(p_code text, p_display_name text, p_time_zone text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := buddy.me();
  target uuid;
begin
  select id into target from buddy.groups where invite_code = upper(btrim(p_code)) for update;
  if not found or buddy.apart(me, (select user_id from buddy.members where group_id = target order by id limit 1)) then raise exception 'This invite is no longer valid.'; end if;
  perform buddy.add_member(target, me, p_display_name, p_time_zone);
  return target;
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
     and d.status = 'waiting' and r.member_id = d.member_id and r.day = d.day and r.valid is null
     and not buddy.apart(p_user, auth.uid());
  if not found then raise exception 'This reason is no longer awaiting review.'; end if;
end;
$$;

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
) history on true
where not buddy.apart(m.user_id, (select auth.uid()));

create or replace function public.block_member(p_group uuid, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := buddy.me();
  their_name text;
  owned uuid;
begin
  perform buddy.lock_member(p_group);
  if p_user = me then raise exception 'You can only block another member.'; end if;
  select name into their_name from buddy.roster where group_id = p_group and user_id = p_user;
  if not found then raise exception 'Member unavailable.'; end if;
  insert into buddy.blocks (blocker, blocked, name) values (me, p_user, their_name) on conflict do nothing;
  -- In groups I run they are out, and the link they have stops working.
  for owned in
    select g.id from buddy.groups g join buddy.members m on m.group_id = g.id and m.user_id = p_user
     where me = (select user_id from buddy.members where group_id = g.id order by id limit 1)
     order by g.id for update of g
  loop
    delete from buddy.members where group_id = owned and user_id = p_user;
    update buddy.groups set invite_code = default where id = owned;
  end loop;
end;
$$;

create or replace function public.blocked_people()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := buddy.me();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('user_id', blocked, 'name', name) order by created_at), '[]')
            from buddy.blocks where blocker = me);
end;
$$;

create or replace function public.unblock_member(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := buddy.me();
begin
  delete from buddy.blocks where blocker = me and blocked = p_user;
end;
$$;

-- Same as before, with workout and exercise names filtered.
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
      select t.session_id, min(t.set_order) as position, buddy.shown(e.name) as name, e.category, e.tracking,
             jsonb_agg(jsonb_build_object(
               'reps', t.reps, 'weight', t.weight,
               'duration_seconds', t.duration_seconds, 'distance_m', t.distance_m
             ) order by t.set_order, t.id) as sets
      from recent s join public.sets t on t.session_id = s.id and t.user_id = p_user
      join public.exercises e on e.id = t.exercise_id and e.user_id = p_user
      group by t.session_id, e.id
    ), bests as (
      select distinct on (e.id) buddy.shown(e.name) as exercise, t.weight, t.reps,
             (s.started_at at time zone profile.time_zone)::date as date
      from finished s join public.sets t on t.session_id = s.id and t.user_id = p_user
      join public.exercises e on e.id = t.exercise_id and e.user_id = p_user
      where e.tracking = 'reps' and t.weight > 0
      order by e.id, t.weight desc, t.reps desc, s.started_at desc
    )
    select jsonb_build_object(
      'member', profile.member, 'weight_unit', profile.weight_unit, 'distance_unit', profile.distance_unit,
      'workouts', coalesce((select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', case when buddy.is_clean(s.name) then s.name end, 'started_at', s.started_at, 'ended_at', s.ended_at,
        'exercises', coalesce((select jsonb_agg(jsonb_build_object(
          'name', e.name, 'category', e.category, 'tracking', e.tracking, 'sets', e.sets
        ) order by e.position, e.name) from exercises e where e.session_id = s.id), '[]')
      ) order by s.started_at desc, s.id) from recent s), '[]'),
      'bests', coalesce((select jsonb_agg(b order by b.weight desc, b.exercise) from bests b), '[]')
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Reports. The words are never filtered: people must be able to quote what was said.

create or replace function public.report_member(p_group uuid, p_user uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform buddy.lock_member(p_group);
  if p_user = auth.uid() then raise exception 'You can only report another member.'; end if;
  p_reason := btrim(p_reason, E' \t\n\r\f\013');
  if p_reason is null or char_length(p_reason) not between 1 and 300 then
    raise exception 'Reason must be 1 to 300 characters.';
  end if;
  insert into public.buddy_reports (reporter_id, reported_id, group_id, reason, reported_name, punishment)
  select auth.uid(), p_user, p_group, p_reason, name, punishment
    from buddy.roster where group_id = p_group and user_id = p_user;
  if not found then raise exception 'Member unavailable.'; end if;
end;
$$;

-- Tells the owner a report is waiting, through a Discord webhook kept in Vault as 'report_alert_url'
-- (docs/gym-buddies.md). Sends no names and no report text. Does nothing until that secret exists.
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net;
  end if;
end $$;

create or replace function buddy.alert_report()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  webhook text;
begin
  begin
    select decrypted_secret into webhook from vault.decrypted_secrets where name = 'report_alert_url';
    if webhook is not null then
      perform net.http_post(url := webhook, body := jsonb_build_object(
        'content', 'Someone in FitPip was reported. Open the buddy_reports table in Supabase and act on it within 24 hours.'));
    end if;
  exception when others then
    -- A report must be saved even when the alert can't be sent.
    raise warning 'Report alert not sent: %', sqlerrm;
  end;
  return null;
end;
$$;

drop trigger if exists alert_report on public.buddy_reports;
create trigger alert_report after insert on public.buddy_reports
  for each row execute function buddy.alert_report();

-- ---------------------------------------------------------------------------
-- Supabase can grant new objects to the API roles by default.
revoke all on all tables in schema buddy from public, anon, authenticated;
revoke all on all functions in schema buddy from public, anon, authenticated;

revoke all on function
  public.block_member(uuid, uuid), public.unblock_member(uuid), public.blocked_people()
from public, anon;

grant execute on function
  public.block_member(uuid, uuid), public.unblock_member(uuid), public.blocked_people()
to authenticated;
