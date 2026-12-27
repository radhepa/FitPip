import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { WeekPlanItem } from '../types/db'
import type { DayStatus, Group, GroupMember } from '../types/groups'
import { groupSummary, initials, inviteCodeFrom, memberStatus, myTodos, personColor, scheduleFromPlan } from './groups'
import { clearPendingInvite, markInviteShown, pendingInvite, savePendingInvite } from './pendingInvite'

const member = (name: string, status: DayStatus | null, more: Partial<GroupMember> = {}): GroupMember =>
  ({
    user_id: name, name, avatar: null, is_owner: false, is_me: false, ready: true, schedule: [], punishment_kind: 'dare', punishment: 'Buy the coffees',
    days: status ? [{ date: '2026-12-26', status: 'done', label: null, reason: null, reviewed_by: null }, { date: '2026-12-27', status, label: null, reason: null, reviewed_by: null }] : [],
    ...more,
  }) as GroupMember
const group = (members: GroupMember[], status: Group['status'] = 'active'): Group => ({ id: 'g', name: 'Crew', status, invite_code: 'ABCD', members })

describe('inviteCodeFrom', () => {
  it('reads a code, a link, or a message with the link in it', () => {
    expect(inviteCodeFrom('  ABCDEFGH ')).toBe('ABCDEFGH')
    expect(inviteCodeFrom('https://fit-pip.vercel.app/join/ABCDEFGH')).toBe('ABCDEFGH')
    expect(inviteCodeFrom('Join my group “Crew”\nhttps://fit-pip.vercel.app/join/ABCDEFGH?x=1 see you')).toBe('ABCDEFGH')
  })
  it('refuses anything else', () => {
    for (const text of ['', 'abc', 'hello there', 'https://fit-pip.vercel.app/', '../settings', '/join/a']) expect(inviteCodeFrom(text)).toBeNull()
  })
})

describe('pending invite', () => {
  const HOUR = 60 * 60 * 1000
  beforeEach(() => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) })
  })
  it('is kept for a day', () => {
    savePendingInvite('ABCDEFGH', 0)
    expect(pendingInvite(23 * HOUR)).toBe('ABCDEFGH')
    expect(pendingInvite(24 * HOUR)).toBeNull()
  })
  it('is offered once per visit and gone when cleared', () => {
    savePendingInvite('ABCDEFGH', 0)
    markInviteShown()
    expect(pendingInvite(1)).toBeNull()
    savePendingInvite('ABCDEFGH', 0)
    expect(pendingInvite(1)).toBe('ABCDEFGH')
    clearPendingInvite()
    expect(pendingInvite(1)).toBeNull()
  })
  it('ignores anything that is not a code', () => {
    for (const saved of ['nope', '{}', '{"code":"../evil","at":0}', '{"code":"ABCDEFGH"}', '{"code":"ABCDEFGH","at":99}']) {
      savePendingInvite('ABCDEFGH', 0)
      localStorage.setItem('fitpip.pending-invite', saved)
      expect(pendingInvite(1)).toBeNull()
    }
  })
})

describe('scheduleFromPlan', () => {
  const item = (weekday: number, position: number, target: Partial<WeekPlanItem>) =>
    ({ id: `${weekday}-${position}`, user_id: 'u', weekday, position, template_id: null, exercise_id: null, category: null, created_at: '', updated_at: '', ...target }) as WeekPlanItem
  it('names each planned day, Monday first, and leaves out days whose routine is gone', () => {
    const items = [item(0, 0, { category: 'yoga' }), item(1, 1, { category: 'cardio' }), item(1, 0, { category: 'strength' }), item(3, 0, { template_id: 'deleted' })]
    expect(scheduleFromPlan(items, { routines: [], exercises: [] })).toEqual([{ weekday: 1, label: 'Weightlifting + Cardio' }, { weekday: 0, label: 'Yoga' }])
  })
  it('keeps labels to what the server takes', () => {
    const routine = { template: { id: 't', user_id: 'u', name: 'x'.repeat(80), created_at: '', updated_at: '' }, items: [] }
    expect(scheduleFromPlan([item(1, 0, { template_id: 't' })], { routines: [routine], exercises: [] })[0].label).toHaveLength(40)
  })
})

describe('status', () => {
  it('uses a member’s own last day, and says why there is none', () => {
    expect(memberStatus(group([]), member('A', 'planned'))).toBe('planned')
    expect(memberStatus(group([]), member('A', null))).toBe('tomorrow')
    expect(memberStatus(group([]), member('A', null, { ready: false }))).toBe('setup')
    expect(memberStatus(group([], 'forming'), member('A', null, { ready: false }))).toBe('joined')
  })
  it('sums up the group', () => {
    expect(groupSummary(group([member('A', null)], 'forming'))).toBe('1 person in, not started yet')
    expect(groupSummary(group([member('A', 'done'), member('B', 'planned'), member('C', 'rest')]))).toBe('1 of 2 done today')
    expect(groupSummary(group([member('A', 'done'), member('B', 'rest')]))).toBe('Everyone is done today')
    expect(groupSummary(group([member('A', 'rest'), member('B', 'excused')]))).toBe('Rest day for everyone')
    expect(groupSummary(group([member('A', null), member('B', null, { ready: false })]))).toBe('Getting set up')
  })
  it('lists what I have to do', () => {
    const me = (status: DayStatus | null, more = {}) => member('Me', status, { is_me: true, ...more })
    expect(myTodos(group([me(null, { ready: false })], 'forming'))).toEqual([])
    expect(myTodos(group([me(null, { ready: false }), member('B', 'waiting')]))).toEqual(['Post your schedule and choose your punishment'])
    expect(myTodos(group([me('owed'), member('B', 'waiting')]))).toEqual(['You owe one: Buy the coffees', 'B gave a reason. Is it fair?'])
    expect(myTodos(group([me('waiting'), member('B', 'done')]))).toEqual([])
  })
})

it('makes initials and a steady colour', () => {
  expect(initials(' sam  de okafor ')).toBe('SO')
  expect(initials('Élodie')).toBe('É')
  expect(initials('  ')).toBe('?')
  expect(personColor('user-1')).toBe(personColor('user-1'))
})
