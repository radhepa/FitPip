// Run against a single in-memory Postgres, including FitPip's real auth and sync triggers.
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import type { BuddyProfile, Group, GroupMember, InvitePreview } from '../src/types/groups.ts'

let db: PGlite
const users = Array.from({ length: 11 }, () => crypto.randomUUID())
const [alice, bob, cam] = users
const absent = crypto.randomUUID()
const now = (iso: string) => vi.spyOn(Date, 'now').mockReturnValue(Date.parse(iso))

async function sql<T = string>(expr: string, ...args: unknown[]) {
  const result = await db.query<{ value: T }>(`select (select ${expr}) as value`, args)
  return result.rows[0]?.value
}

async function signIn(id: string) {
  await db.exec('reset role')
  await sql("set_config('request.jwt.claim.sub', $1, false)", id)
  await db.exec('set role authenticated')
}

beforeAll(async () => {
  db = await PGlite.create()
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, email text default 'private@example.org', banned_until timestamptz);
    create schema vault;
    create table vault.decrypted_secrets (name text, decrypted_secret text);
    create schema net;
    create table net.sent (url text, body jsonb);
    create function net.http_post(url text, body jsonb) returns bigint language sql as
      'insert into net.sent values (url, body); select 1::bigint';
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
    set time zone 'UTC';
  `)
  const dir = 'supabase/migrations'
  for (const file of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
    const migration = readFileSync(`${dir}/${file}`, 'utf8')
    await db.exec(migration)
    if (/_group/.test(file)) await db.exec(migration)
  }
}, 30_000)

beforeEach(async () => {
  // The WASM clock uses Date.now(). The database, including its zone rules, handles all date math.
  now('2025-03-01T12:00Z')
  await db.exec(`
    reset role;
    truncate buddy.groups, public.buddy_reports, public.sessions, public.templates,
      public.week_plan_items, public.body_weights, public.user_settings, public.deleted_rows cascade;
  `)
  await db.query('insert into auth.users(id) select unnest($1::uuid[]) on conflict do nothing', [users])
  await signIn(alice)
})
afterEach(() => { vi.restoreAllMocks() })
afterAll(async () => { await db.close() })

const group = (id: string) => sql<Group>('get_group(p_group => $1)', id)
const groups = () => sql<Group[]>('my_groups()')
const buddy = (id: string, user = bob) => sql<BuddyProfile>('get_buddy(p_group => $1, p_user => $2)', id, user)
const preview = (code: string) => sql<InvitePreview>('preview_invite(p_code => $1)', code)
const create = (name = 'Crew', display = 'Alice', zone = 'UTC') =>
  sql('create_group(p_name => $1, p_display_name => $2, p_time_zone => $3)', name, display, zone)
const join = (code: string, display = 'Bob', zone = 'UTC') =>
  sql('join_group(p_code => $1, p_display_name => $2, p_time_zone => $3)', code, display, zone)
const start = (id: string) => sql('start_group(p_group => $1)', id)
const rename = (id: string, name = 'Team') => sql('rename_group(p_group => $1, p_name => $2)', id, name)
const reset = (id: string) => sql('reset_invite(p_group => $1)', id)
const remove = (id: string, user = bob) => sql('remove_member(p_group => $1, p_user => $2)', id, user)
const leave = (id: string) => sql('leave_group(p_group => $1)', id)
const daily = Array.from({ length: 7 }, (_, weekday) => ({ weekday, label: 'Train' }))
const save = (id: string, schedule: unknown = daily, zone = 'UTC', kind = 'dare', punishment = 'Sing') =>
  sql(`save_commitment(p_group => $1, p_schedule => $2, p_punishment_kind => $3,
    p_punishment => $4, p_time_zone => $5)`, id, JSON.stringify(schedule), kind, punishment, zone)
const reason = (id: string, date: string, text = 'Sick') =>
  sql('give_reason(p_group => $1, p_date => $2, p_reason => $3)', id, date, text)
const review = (id: string, date: string, valid = true, user = alice) =>
  sql('review_reason(p_group => $1, p_user => $2, p_date => $3, p_valid => $4)', id, user, date, valid)
const settle = (id: string, date: string) => sql('settle_punishment(p_group => $1, p_date => $2)', id, date)
const report = (id: string, user = bob, text = 'Abuse') =>
  sql('report_member(p_group => $1, p_user => $2, p_reason => $3)', id, user, text)
const block = (id: string, user = bob) => sql('block_member(p_group => $1, p_user => $2)', id, user)
const unblock = (user = bob) => sql('unblock_member(p_user => $1)', user)
const blockedPeople = () => sql<{ user_id: string; name: string }[]>('blocked_people()')

async function pair() {
  const id = await create()
  const code = (await group(id)).invite_code
  await signIn(bob)
  await join(code)
  await signIn(alice)
  return { id, code }
}

it('publishes the chosen name immediately, ignores stale uploads and follows later profile edits', async () => {
  for (const user of [alice, bob]) {
    await signIn(user)
    await db.exec("insert into user_settings(display_name, weight_unit) values ('Private', 'kg')")
  }
  await signIn(alice)
  const id = await create('Crew', ' Al ')
  expect(await sql("updated_at >= '2025-03-01T12:00:00.001Z' from user_settings")).toBe(true)
  const code = (await group(id)).invite_code
  now('2025-03-01T12:05Z')
  await signIn(bob)
  expect((await preview(code)).invited_by).toBe('Al')
  await join(code, ' Bobby ')
  expect(await sql(`display_name from user_settings where weight_unit = 'kg'
    and updated_at > '2025-03-01T12:00Z' and modified_at > '2025-03-01T12:00Z'`)).toBe('Bobby')
  await signIn(alice)
  expect((await group(id)).members.map(m => m.name)).toEqual(['Al', 'Bobby'])

  now('2025-03-01T12:10Z')
  await signIn(bob)
  await db.exec(`insert into user_settings(display_name, updated_at) values ('Private', '2025-03-01T12:03Z')
    on conflict (user_id) do update set display_name = excluded.display_name, updated_at = excluded.updated_at`)
  await signIn(alice)
  expect((await buddy(id)).member.name).toBe('Bobby')
  await signIn(bob)
  await db.exec("update user_settings set display_name = 'Rob'")
  await signIn(alice)
  expect((await groups())[0].members[1].name).toBe('Rob')
})

it('creates a synced profile name even without a settings row', async () => {
  const { id } = await pair()
  expect(await sql('display_name from user_settings')).toBe('Alice')
  await signIn(bob)
  expect(await sql('display_name from user_settings')).toBe('Bob')
  expect((await group(id)).members.map(m => m.name)).toEqual(['Alice', 'Bob'])
})

it('returns only the active roster until I post a commitment in that group', async () => {
  const { id } = await pair()
  await save(id)
  await start(id)
  now('2025-03-03T12:00Z')
  await reason(id, '2025-03-02')
  const aliceProfile = (await group(id)).members[0]
  expect(aliceProfile.days[0].reason).toBe('Sick')
  await signIn(bob)
  await save(await create('Another group', 'Bob'))
  const roster = [
    { ...aliceProfile, is_me: false, schedule: [], punishment_kind: null, punishment: null, days: [] },
    { user_id: bob, name: 'Bob', avatar: null, is_me: true, is_owner: false, ready: false,
      schedule: [], punishment_kind: null, punishment: null, days: [] },
  ]
  expect((await group(id)).members).toEqual(roster)
  expect((await groups())[0].members).toEqual(roster)
  await save(id)
  expect((await group(id)).members[0]).toEqual({ ...aliceProfile, is_me: false })
  expect((await groups())[0].members[0]).toEqual({ ...aliceProfile, is_me: false })
})

it('keeps decisions but removes the reviewer id when their account is deleted', async () => {
  const { id } = await pair()
  await start(id)
  await save(id)
  now('2025-03-04T12:00Z')
  await reason(id, '2025-03-02')
  await reason(id, '2025-03-03')
  await signIn(bob)
  await save(id)
  await review(id, '2025-03-02')
  await review(id, '2025-03-03', false)
  await sql('delete_my_account()')
  await signIn(alice)
  expect((await group(id)).members[0].days.slice(0, 2).map(d => [d.status, d.reviewed_by])).toEqual([
    ['excused', null], ['owed', null],
  ])
  await db.exec('reset role')
  expect(await sql('count(reviewed_by) from buddy.responses')).toBe(0)
})

it('keeps the punishment from each missed day through edits, review and settlement', async () => {
  const { id } = await pair()
  await start(id)
  await save(id)
  now('2025-03-03T12:00Z')
  await save(id, daily, 'UTC', 'custom', 'Jump')
  const days = async () => (await group(id)).members[0].days
  expect((await days())[0]).toMatchObject({ status: 'missed', punishment: 'Sing' })
  now('2025-03-05T12:00Z')
  await reason(id, '2025-03-03')
  await signIn(bob)
  await save(id)
  expect((await days()).slice(0, 3).map(d => [d.status, d.punishment])).toEqual([
    ['missed', 'Sing'], ['waiting', 'Sing'], ['missed', 'Jump'],
  ])
  await review(id, '2025-03-03', false)
  expect((await days())[1]).toMatchObject({ status: 'owed', punishment: 'Sing' })
  await signIn(alice)
  await settle(id, '2025-03-03')
  expect((await days())[1]).toMatchObject({ status: 'settled', punishment: 'Sing' })
})

it('returns typed rosters in join order, previews by code only, and closes the door at ten', async () => {
  expect(await groups()).toEqual([])
  const id = await create()
  const code = (await group(id)).invite_code
  expect(code).toMatch(/^[A-HJKMNPQRT]{10,}$/)
  const owner = {
    name: 'Alice', avatar: null, user_id: alice, is_owner: true, is_me: true, ready: false,
    schedule: [], punishment: null, punishment_kind: null, days: [],
  } satisfies GroupMember
  const expected = { id, name: 'Crew', invite_code: code, status: 'forming', members: [owner] } satisfies Group
  expect(await group(id)).toEqual(expected)
  expect(await groups()).toEqual([expected])
  await expect(start(id)).rejects.toThrow(/two people/)
  await db.exec("update user_settings set display_name = 'Al'")
  await signIn(bob)
  const invitation = {
    group_id: id, group_name: 'Crew', invited_by: 'Al', member_count: 1, full: false, already_member: false,
  } satisfies InvitePreview
  expect(await preview(code.toLowerCase())).toEqual(invitation)
  expect(await join(code.toLowerCase())).toBe(id)
  await signIn(alice)
  await start(id)
  await expect(start(id)).rejects.toThrow(/already started/)
  for (const user of users.slice(2, 10)) {
    await signIn(user)
    await join(code, 'Friend')
  }
  await signIn(users[10])
  expect(await preview(code)).toEqual({ ...invitation, full: true, member_count: 10 })
  await expect(join(code)).rejects.toThrow(/full/)
  await signIn(bob)
  expect(await join(code, 'Different')).toBe(id)
  expect((await preview(code)).already_member).toBe(true)
  const active = await group(id)
  expect(active.status).toBe('active')
  expect(active.members.map(m => m.user_id)).toEqual(users.slice(0, 10))
  expect(active.members[1]).toEqual({ ...owner, name: 'Bob', user_id: bob, is_owner: false })
  expect(active.members[0]).toEqual({ ...owner, is_me: false, name: 'Al' })
})

it('requires sign-in for every RPC and denies outsiders the same way for real and unknown groups', async () => {
  const { id, code } = await pair()
  const date = '2025-03-01'
  const scoped = [
    group, (g: string) => buddy(g), start, (g: string) => rename(g), reset, (g: string) => remove(g), leave,
    (g: string) => save(g), (g: string) => reason(g, date), (g: string) => review(g, date),
    (g: string) => settle(g, date), (g: string) => report(g), (g: string) => block(g),
  ]
  await signIn(cam)
  expect(await groups()).toEqual([])
  for (const call of scoped) {
    await expect(call(id)).rejects.toThrow('Group unavailable.')
    await expect(call(absent)).rejects.toThrow('Group unavailable.')
  }
  await expect(preview(id)).rejects.toThrow(/invite/)
  await expect(join(id)).rejects.toThrow(/invite/)
  const all = [...scoped, groups, () => create(), () => preview(code), () => join(code), () => unblock(), blockedPeople]
  await signIn('')
  for (const call of all) await expect(call(id)).rejects.toThrow(/Sign in/)
  await db.exec('set role anon')
  for (const call of all) await expect(call(id)).rejects.toThrow(/permission denied/)
})

it('denies direct reads and writes, including helpers, under both API roles', async () => {
  await pair()
  for (const role of ['authenticated', 'anon']) {
    await db.exec(`set role ${role}`)
    for (const table of ['buddy.groups', 'buddy.members', 'buddy.commitments', 'buddy.responses', 'buddy.blocks', 'public.buddy_reports']) {
      await expect(db.query(`select * from ${table}`)).rejects.toThrow(/permission denied/)
      await expect(db.query(`delete from ${table}`)).rejects.toThrow(/permission denied/)
    }
    await expect(sql('buddy.me()')).rejects.toThrow(/permission denied/)
  }
  await db.exec('reset role')
  expect(await sql(`count(*) from pg_class where relnamespace = 'buddy'::regnamespace
    and relkind = 'r' and relrowsecurity`)).toBe(5)
  expect(await sql("relrowsecurity from pg_class where oid = 'public.buddy_reports'::regclass")).toBe(true)
})

it('reserves owner actions, invalidates old links on reset and removal, and starts over on rejoining', async () => {
  const { id, code } = await pair()
  await signIn(bob)
  await save(id)
  await expect(start(id)).rejects.toThrow(/owner/)
  await expect(rename(id)).rejects.toThrow(/owner/)
  await expect(reset(id)).rejects.toThrow(/owner/)
  await expect(remove(id, alice)).rejects.toThrow(/owner/)
  await signIn(alice)
  await expect(remove(id, alice)).rejects.toThrow(/Leave/)
  await expect(remove(id, cam)).rejects.toThrow(/unavailable/)
  await rename(id)
  const link = await reset(id)
  await expect(preview(code)).rejects.toThrow(/invite/)
  expect((await preview(link)).group_name).toBe('Team')
  await remove(id)
  const fresh = (await group(id)).invite_code
  expect(fresh).not.toBe(link)
  await signIn(bob)
  await expect(group(id)).rejects.toThrow(/unavailable/)
  await expect(join(link)).rejects.toThrow(/invite/)
  await join(fresh)
  expect((await group(id)).members[1].ready).toBe(false)
})

it('keeps commitments and reasons separate across groups and deletes a group on the last leave', async () => {
  const first = await pair()
  const second = await pair()
  for (const { id } of [first, second]) {
    await start(id)
    await save(id)
  }
  now('2025-03-03T10:00Z')
  await reason(first.id, '2025-03-02')
  expect((await groups()).map(g => [g.id, g.members[0].days[0].status])).toEqual([
    [first.id, 'waiting'], [second.id, 'missed'],
  ])
  await leave(first.id)
  await signIn(bob)
  await leave(first.id)
  await expect(preview(first.code)).rejects.toThrow(/invite/)
  expect(await groups()).toEqual([await group(second.id)])
})

async function workout(started: string, ended: string | null, weight = 30) {
  const id = crypto.randomUUID()
  await db.query(`insert into sessions(id, name, started_at, ended_at, notes, plan)
    values ($1, 'Evening', $2, $3, 'Private notes', '[{"note":"Never share"}]')`, [id, started, ended])
  await db.query(`insert into sets(session_id, exercise_id, set_order, reps, weight, rpe)
    select $1, id, 0, 5, $2, 8 from exercises where name = 'Barbell Bench Press'`, [id, weight])
  return id
}

it.each([
  ['Asia/Tokyo', '2025-03-09T14:59Z', '2025-03-09'],
  ['Asia/Tokyo', '2025-03-09T15:00Z', '2025-03-10'],
  ['America/Los_Angeles', '2025-03-10T06:00Z', '2025-03-10'],
  // New York's first midnight after the spring DST change, before the new zone takes effect.
  ['America/Los_Angeles', '2025-03-10T03:59Z', '2025-03-09'],
  ['America/Los_Angeles', '2025-03-10T04:00Z', '2025-03-10'],
])('credits a late workout exactly once when moving from New York to %s (start %s)', async (zone, started, date) => {
  const { id } = await pair()
  await start(id)
  await save(id, daily, 'America/New_York')
  now('2025-03-09T12:00Z')
  await save(id, daily, zone)
  now('2025-03-11T12:00Z')
  await workout(started, new Date(Date.parse(started) + 30 * 60_000).toISOString())
  const days = (await group(id)).members[0].days
  expect(days.filter(d => d.status === 'done').map(d => d.date)).toEqual([date])
})

it('applies the last edit tomorrow, preserves earlier labels and skips days before the start', async () => {
  const { id } = await pair()
  await save(id)
  now('2025-03-05T12:00Z')
  expect((await group(id)).members[0].days).toEqual([])
  await start(id)
  await save(id, [{ weekday: 4, label: 'Wrong' }])
  await save(id, [{ weekday: 4, label: ' Push ', extra: 'discard' }], 'UTC', 'custom', 'Jump')
  const member = (await group(id)).members[0]
  expect(member.schedule).toEqual([{ weekday: 4, label: 'Push' }])
  expect(member.days).toEqual([{ date: '2025-03-05', status: 'planned', label: 'Train', punishment: null, reason: null, reviewed_by: null }])
  await expect(reason(id, '2025-03-04')).rejects.toThrow(/missed day/)
  now('2025-03-07T12:00Z')
  expect((await group(id)).members[0].days.map(d => [d.date, d.status, d.label])).toEqual([
    ['2025-03-05', 'missed', 'Train'], ['2025-03-06', 'missed', 'Push'], ['2025-03-07', 'rest', null],
  ])
  await expect(reason(id, '2025-03-07')).rejects.toThrow(/missed day/)
  await workout('2025-03-07T00:00Z', '2025-03-07T00:30Z')
  expect((await group(id)).members[0].days.at(-1)?.status).toBe('done')
  await signIn(bob)
  await save(id, [{ weekday: 6, label: ' ' }])
  const late = (await group(id)).members[1]
  expect(late.days).toEqual([])
  expect(late.schedule).toEqual([{ weekday: 6, label: null }])
  now('2025-03-08T00:00Z')
  expect((await group(id)).members[1].days[0].status).toBe('planned')
})

it('computes each time zone separately across DST, crediting the local start of a finished workout with a set', async () => {
  const { id } = await pair()
  now('2025-03-08T10:00Z')
  await start(id)
  await save(id, daily, 'America/New_York')
  await signIn(bob)
  await save(id, daily, 'Asia/Tokyo')
  now('2025-03-09T04:59Z')
  const roster = (await group(id)).members
  expect(roster[0].days).toEqual([])
  expect(roster[1].days[0].date).toBe('2025-03-09')
  await signIn(alice)
  now('2025-03-10T04:00Z')
  await workout('2025-03-09T12:00Z', null)
  await db.exec("insert into sessions(started_at, ended_at) values ('2025-03-09 15:00Z', '2025-03-09 16:00Z')")
  const statuses = async () => (await group(id)).members[0].days.map(d => d.status)
  expect(await statuses()).toEqual(['missed', 'planned'])
  now('2025-03-10T05:00Z')
  await workout('2025-03-10T03:59Z', '2025-03-10T04:05Z')
  expect(await statuses()).toEqual(['done', 'planned'])
  await workout('2025-03-10T04:00Z', '2025-03-10T04:45Z')
  expect(await statuses()).toEqual(['done', 'done'])
  await save(id, daily, 'Asia/Tokyo')
  now('2025-03-11T04:00Z')
  expect(await statuses()).toEqual(['done', 'done', 'planned'])
})

it('limits reasons and settlements to eligible dates, keeps the first review, and lets late sync clear a miss', async () => {
  const { id } = await pair()
  await start(id)
  await save(id)
  now('2025-03-20T12:00Z')
  const days = async () => (await group(id)).members[0].days
  expect(await days()).toHaveLength(14)
  expect((await days())[0].date).toBe('2025-03-07')
  for (const date of ['2025-03-06', '2025-03-21', 'invalid']) {
    await expect(reason(id, date)).rejects.toThrow(/missed day/)
    await expect(settle(id, date)).rejects.toThrow(/no punishment/)
  }
  await expect(settle(id, '2025-03-20')).rejects.toThrow(/no punishment/)
  await reason(id, '2025-03-20')
  await reason(id, '2025-03-07')
  await reason(id, '2025-03-08')
  await expect(reason(id, '2025-03-07')).rejects.toThrow(/missed day/)
  await expect(settle(id, '2025-03-07')).rejects.toThrow(/no punishment/)
  await expect(review(id, '2025-03-07')).rejects.toThrow(/Someone else/)
  await signIn(bob)
  await expect(review(id, '2025-03-07')).rejects.toThrow(/Post your schedule/)
  await expect(buddy(id, alice)).rejects.toThrow(/Post your schedule/)
  await save(id)
  await review(id, '2025-03-07')
  await review(id, '2025-03-08', false)
  await expect(review(id, '2025-03-07', false)).rejects.toThrow(/awaiting review/)
  await expect(review(id, '2025-03-09')).rejects.toThrow(/awaiting review/)
  const state = await days()
  expect(state[0]).toEqual({ date: '2025-03-07', status: 'excused', label: 'Train', punishment: null, reason: 'Sick', reviewed_by: bob })
  expect(state[1].status).toBe('owed')
  expect(state.at(-1)?.status).toBe('waiting')
  await signIn(alice)
  await expect(settle(id, '2025-03-07')).rejects.toThrow(/no punishment/)
  await settle(id, '2025-03-08')
  await settle(id, '2025-03-09')
  expect((await days()).slice(1, 3).map(d => d.status)).toEqual(['settled', 'settled'])
  await expect(settle(id, '2025-03-09')).rejects.toThrow(/no punishment/)
  await workout('2025-03-08T10:00Z', '2025-03-08T11:00Z')
  await workout('2025-03-20T10:00Z', '2025-03-20T11:00Z')
  expect((await days())[1]).toEqual({ date: '2025-03-08', status: 'done', label: 'Train', punishment: null, reason: null, reviewed_by: null })
  await signIn(bob)
  await expect(review(id, '2025-03-20')).rejects.toThrow(/awaiting review/)
})

it('rejects bad fields at the RPC boundary', async () => {
  const long = 'x'.repeat(41)
  for (const value of ['', long, '\n\t']) {
    await expect(create(value)).rejects.toThrow(/Group name/)
    await expect(create('Team', value)).rejects.toThrow(/Display name/)
  }
  await expect(create('Crew', 'Al', 'Fake/City')).rejects.toThrow(/time zone/)
  const { id, code } = await pair()
  await expect(rename(id, ' ')).rejects.toThrow(/Group name/)
  await expect(save(id, daily, 'PST+4')).rejects.toThrow(/time zone/)
  await expect(save(id, daily, 'UTC', 'other')).rejects.toThrow(/dare/)
  for (const text of [' ', 'x'.repeat(201)]) {
    await expect(save(id, daily, 'UTC', 'favor', text)).rejects.toThrow(/Punishment/)
  }
  for (const schedule of [null, {}, [], [null], [{}], [daily[0], daily[0]],
    ...[-1, 7, 1.1, null, '1', [1]].map(weekday => [{ weekday }])]) {
    await expect(save(id, schedule)).rejects.toThrow(/day/)
  }
  for (const label of [long, true]) {
    await expect(save(id, [{ weekday: 0, label }])).rejects.toThrow(/label/)
  }
  await start(id)
  await save(id, daily, 'UTC', 'favor', 'a'.repeat(200))
  now('2025-03-02T10:00Z')
  for (const text of [' ', 'x'.repeat(301)]) {
    await expect(reason(id, '2025-03-02', text)).rejects.toThrow(/Reason/)
    await expect(report(id, bob, text)).rejects.toThrow(/Reason/)
  }
  await expect(report(id, alice)).rejects.toThrow(/another member/)
  await expect(report(id, cam)).rejects.toThrow(/unavailable/)
  await expect(buddy(id, cam)).rejects.toThrow(/unavailable/)
  await signIn(cam)
  await expect(join(code, ' ')).rejects.toThrow(/Display name/)
  await expect(join(code, 'Cam', 'Fake/City')).rejects.toThrow(/time zone/)
})

it('hands over on leave or account deletion and keeps only the service role report after the last deletion', async () => {
  const { id, code } = await pair()
  await save(id)
  await start(id)
  now('2025-03-03T10:00Z')
  await reason(id, '2025-03-02')
  await signIn(cam)
  await join(code, 'Cam')
  await signIn(alice)
  await leave(id)
  expect((await preview(code)).invited_by).toBe('Bob')
  await join(code, 'Returned')
  expect((await group(id)).members[2]).toMatchObject({ ready: false, days: [], is_owner: false })
  await signIn(bob)
  await rename(id)
  await save(id)
  await db.exec("update user_settings set display_name = 'Bobby'")
  await workout('2025-03-02T08:00Z', '2025-03-02T09:00Z')
  await signIn(cam)
  await report(id)
  await signIn(bob)
  await sql('delete_my_account()')
  await expect(preview(code)).rejects.toThrow(/Sign in/)
  await signIn(cam)
  expect((await group(id)).members[0]).toMatchObject({ user_id: cam, is_owner: true })
  await rename(id)
  await leave(id)
  await signIn(alice)
  await sql('delete_my_account()')
  await signIn(users[3])
  await expect(preview(code)).rejects.toThrow(/invite/)
  await db.exec('reset role')
  for (const table of ['buddy.groups', 'buddy.members', 'buddy.commitments', 'buddy.responses', 'deleted_rows']) {
    expect(await sql(`count(*) from ${table}`)).toBe(0)
  }
  await db.exec('set role service_role')
  const reports = await db.query('select * from buddy_reports')
  expect(reports.rows).toEqual([{
    id: expect.any(String), group_id: id, reporter_id: cam, reported_id: bob, reported_name: 'Bobby',
    punishment: 'Sing', reason: 'Abuse', created_at: expect.any(Date),
  }])
})

it('shares only the agreed profile fields, with weights as logged and all-time bests outside the last 20', async () => {
  const { id } = await pair()
  await signIn(bob)
  await db.exec(`
    update user_settings set weight_unit = 'kg', distance_unit = 'km', goal_weight = 80, goal_weight_unit = 'kg';
    insert into body_weights(measured_on, weight, unit, note) values ('2025-02-01', 91, 'kg', 'Secret');
    insert into sessions(name) values ('Setup');
    insert into sessions(started_at, ended_at)
      select d, d + interval '30 min' from generate_series('2025-02-01'::date, '2025-02-19', interval '1 day') d;
  `)
  await workout('2025-02-21T08:00Z', null, 300)
  await workout('2025-01-01T10:00Z', '2025-01-01T11:00Z', 100)
  const session = await workout('2025-02-20T00:00Z', '2025-02-20T01:00Z', 75.5)
  await db.query(`insert into sets(session_id, exercise_id, set_order, reps, weight, duration_seconds, distance_m)
    select $1::uuid, id, 2, 0, 0, 90, 250.5 from exercises where name = 'Outdoor Run'
    union all select $1, id, 1, 8, 60, null, null from exercises where name = 'Barbell Bench Press'`, [session])
  await signIn(alice)
  const profile = await buddy(id)
  expect(profile.workouts).toHaveLength(20)
  expect(profile.workouts.at(-1)?.started_at).toMatch(/^2025-02-01/)
  expect(profile.workouts[1].exercises).toEqual([])
  const expected = {
    member: (await group(id)).members[1], weight_unit: 'kg', distance_unit: 'km',
    workouts: [{
      id: session, name: 'Evening', started_at: '2025-02-20T00:00:00+00:00', ended_at: '2025-02-20T01:00:00+00:00',
      exercises: [
        { name: 'Barbell Bench Press', category: 'strength', tracking: 'reps', sets: [
          { reps: 5, weight: 75.5, duration_seconds: null, distance_m: null },
          { reps: 8, weight: 60, duration_seconds: null, distance_m: null },
        ] },
        { name: 'Outdoor Run', category: 'cardio', tracking: 'distance', sets: [
          { reps: 0, weight: 0, duration_seconds: 90, distance_m: 250.5 },
        ] },
      ],
    }],
    bests: [{ exercise: 'Barbell Bench Press', weight: 100, reps: 5, date: '2025-01-01' }],
  } satisfies BuddyProfile
  expect({ ...profile, workouts: profile.workouts.slice(0, 1) }).toEqual(expected)
  expect(await buddy(id, alice)).toEqual({
    member: (await group(id)).members[0], weight_unit: 'lb', distance_unit: 'mi', workouts: [], bests: [],
  })
})

it('keeps select * on every sync table, including tombstones, scoped to the caller', async () => {
  await pair()
  for (const user of [alice, bob]) {
    await signIn(user)
    await workout('2025-02-01T08:00Z', '2025-02-01T09:00Z')
    await db.exec(`
      insert into templates(name) values ('A');
      insert into template_exercises(template_id, exercise_id, position)
        select t.id, e.id, 0 from templates t, exercises e limit 1;
      insert into week_plan_items(weekday, category) values (0, 'yoga');
      insert into body_weights(measured_on, weight, unit) values ('2025-02-01', 65, 'kg');
      insert into sessions(name) values ('Discard');
      delete from sessions where name = 'Discard';
    `)
  }
  for (const table of ['sessions', 'sets', 'exercises', 'user_settings', 'templates',
    'template_exercises', 'week_plan_items', 'body_weights', 'deleted_rows']) {
    const { rows } = await db.query<{ user_id: string }>(`select * from ${table}`)
    expect(new Set(rows.map(r => r.user_id)), table).toEqual(new Set([bob]))
  }
})

it('returns a null avatar without the column and reads only the avatar when available', async () => {
  const { id } = await pair()
  await db.exec('reset role')
  // Also exercise the pre-avatar schema when the separate avatar migration is present.
  const installed = await sql<boolean>(`exists(select from information_schema.columns
    where table_schema = 'public' and table_name = 'user_settings' and column_name = 'avatar')`)
  if (installed) await db.exec('alter table user_settings rename column avatar to saved_avatar')
  await signIn(alice)
  await db.exec("update user_settings set display_name = 'Al'")
  expect((await group(id)).members[0].avatar).toBeNull()
  await db.exec('reset role')
  await db.exec(installed ? 'alter table user_settings rename column saved_avatar to avatar'
    : 'alter table user_settings add column avatar jsonb')
  await signIn(alice)
  const avatar = { hair: 2, shirt: 'blue' }
  await db.query('update user_settings set avatar = $1', [JSON.stringify(avatar)])
  await signIn(bob)
  expect((await groups())[0].members[0].avatar).toEqual(avatar)
  expect((await buddy(id, alice)).member.avatar).toEqual(avatar)
})

it('refuses objectionable words wherever a group can read them, and leaves names and exercises alone', async () => {
  const clean = async (text: string) => {
    await db.exec('reset role')
    return sql<boolean>('buddy.is_clean($1)', text)
  }
  for (const text of ['Clean & Jerk', 'Snatch', 'Dick Van Dyke', 'Scunthorpe', 'Cockburn', 'Niger', 'Suicide sprints', 'Shih Tzu', 'Kik\u00e9 Hern\u00e1ndez',
    'Assisted pull-up', 'Kick your ass', 'HIIT 5 x 5', 'Grape juice', 'Drape', 'Analysis', 'Shiitake', 'Buy everyone\u2019s coffees', 'Push\u00a0A', '\u7530\u4e2d', '\ud83d\udcaa']) {
    expect(await clean(text), text).toBe(true)
  }
  for (const text of ['fuck', 'FUUUCK you!', 'motherfucker', 'f u c k', 'f.u.c.k', 'f_u_c_k', 'fu\u200bck', 'f\u00fcck', 'sh1t', '$hit', 'bullshit', 'You b!tch? bitch!', 'n1gg4s',
    'send nudes', 'run naked', 'kys', 'go kill yourself', 'Nazi', 'rapist', 'blow job']) {
    expect(await clean(text), text).toBe(false)
  }

  await signIn(alice)
  await expect(create('Shit crew')).rejects.toThrow(/Group name has words/)
  await expect(create('Crew', 'Fuckface')).rejects.toThrow(/Display name has words/)
  const { id } = await pair()
  await expect(rename(id, 'Shit crew')).rejects.toThrow(/Group name has words/)
  await expect(save(id, daily, 'UTC', 'dare', 'Run naked')).rejects.toThrow(/Punishment has words/)
  await expect(save(id, [{ weekday: 1, label: 'Fuck legs' }])).rejects.toThrow(/training day has words/)
  await save(id)
  await start(id)
  now('2025-03-02T10:00Z')
  await expect(reason(id, '2025-03-02', 'fuck off')).rejects.toThrow(/Reason has words/)
  // A report must be able to quote what was said.
  await report(id, bob, 'He wrote: fuck off')

  // Synced rows are never refused, only hidden from other people.
  await db.exec("update user_settings set display_name = 'Fuckface'")
  await db.exec("insert into exercises(name, primary_muscles, equipment) values ('Shit press', '{chest}', 'barbell')")
  await db.exec("insert into sessions(name, started_at, ended_at) values ('Fuck Monday', '2025-03-02T08:00Z', '2025-03-02T09:00Z')")
  await db.exec("insert into sets(session_id, exercise_id, set_order, reps, weight) select s.id, e.id, 1, 5, 50 from sessions s, exercises e where e.name = 'Shit press'")
  await signIn(bob)
  await save(id)
  const seen = await buddy(id, alice)
  expect(seen.member.name).toBe('Alice')
  expect(seen.workouts[0].name).toBeNull()
  expect(seen.workouts[0].exercises[0].name).toBe('Hidden name')
  expect(seen.bests[0].exercise).toBe('Hidden name')
})

it('hides two people from each other everywhere once either blocks the other', async () => {
  const { id, code } = await pair()
  await signIn(cam)
  await join(code, 'Cam')
  for (const user of [alice, bob, cam]) {
    await signIn(user)
    await save(id)
  }
  await signIn(alice)
  await start(id)
  now('2025-03-02T10:00Z')
  await signIn(cam)
  await reason(id, '2025-03-02')
  const names = async (g = id) => (await group(g)).members.map(m => m.name)

  await signIn(bob)
  await expect(block(id, bob)).rejects.toThrow(/another member/)
  await expect(block(id, users[4])).rejects.toThrow(/unavailable/)
  await block(id, cam)
  await block(id, cam) // twice is fine
  expect(await names()).toEqual(['Alice', 'Bob'])
  expect((await groups())[0].members).toHaveLength(2)
  await expect(buddy(id, cam)).rejects.toThrow('Member unavailable.')
  await expect(review(id, '2025-03-02', false, cam)).rejects.toThrow(/awaiting review/)
  expect(await blockedPeople()).toEqual([{ user_id: cam, name: 'Cam' }])

  await signIn(cam)
  expect(await names()).toEqual(['Alice', 'Cam'])
  await expect(buddy(id, bob)).rejects.toThrow('Member unavailable.')
  // They can't see who did it, or undo it.
  expect(await blockedPeople()).toEqual([])
  await unblock(bob)
  expect(await names()).toEqual(['Alice', 'Cam'])
  await signIn(alice)
  expect(await names()).toEqual(['Alice', 'Bob', 'Cam'])

  await signIn(bob)
  await unblock(cam)
  expect(await names()).toEqual(['Alice', 'Bob', 'Cam'])
  expect(await blockedPeople()).toEqual([])
})

it('puts a blocked person out of the groups I run and keeps them out', async () => {
  const { id, code } = await pair()
  const other = await create('Second')
  const secondCode = (await group(other)).invite_code
  await signIn(bob)
  await join(secondCode)
  const bobs = await create('Bobs', 'Bob')
  const bobsCode = (await group(bobs)).invite_code
  await signIn(alice)
  await join(bobsCode, 'Alice')
  await block(id)
  const fresh = (await group(id)).invite_code
  expect(fresh).not.toBe(code)
  await signIn(bob)
  // Bob's own group is still his, without Alice in sight.
  expect((await groups()).map(g => [g.name, g.members.length])).toEqual([['Bobs', 1]])
  await expect(join(secondCode)).rejects.toThrow(/no longer valid/)
  await expect(join(fresh)).rejects.toThrow(/no longer valid/)
  await signIn(alice)
  await unblock()
  await signIn(bob)
  expect(await join(fresh)).toBe(id)
  // Blocks go with either account.
  await signIn(alice)
  await block(id)
  await signIn(bob)
  await sql('delete_my_account()')
  await db.exec('reset role')
  expect(await sql('count(*) from buddy.blocks')).toBe(0)
})

it('shuts a banned person out at once', async () => {
  const { id } = await pair()
  await db.exec('reset role')
  await db.query("update auth.users set banned_until = '2030-01-01' where id = $1", [bob])
  await signIn(bob)
  await expect(group(id)).rejects.toThrow(/Sign in/)
  await db.exec('reset role')
  await db.exec('update auth.users set banned_until = null')
  await signIn(bob)
  expect((await group(id)).members).toHaveLength(2)
})

it('alerts the owner about a report without its contents, and saves the report even if that fails', async () => {
  const { id } = await pair()
  const count = async (table: string) => {
    await db.exec('reset role')
    const n = await sql(`count(*) from ${table}`)
    await signIn(alice)
    return n
  }
  await report(id)
  expect(await count('net.sent')).toBe(0)
  await db.exec("reset role; insert into vault.decrypted_secrets values ('report_alert_url', 'https://hook.example')")
  await signIn(alice)
  await report(id)
  await db.exec('reset role')
  const sent = (await db.query<{ url: string; body: { content: string } }>('select * from net.sent')).rows
  expect(sent).toHaveLength(1)
  expect(sent[0].url).toBe('https://hook.example')
  expect(JSON.stringify(sent[0].body)).not.toMatch(/Abuse|Bob|Alice/)
  await db.exec('alter table net.sent rename to gone')
  await signIn(alice)
  await report(id)
  expect(await count('public.buddy_reports')).toBe(3)
  await db.exec('reset role; truncate vault.decrypted_secrets; alter table net.gone rename to sent')
})
