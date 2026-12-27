import type { DayStatus, Group, GroupDay, GroupMember, ScheduleDay } from '../types/groups'
import type { WeekPlanItem } from '../types/db'
import { countOf } from './format'
import { combinedName, entriesForDay, WEEK_ORDER, type Lookup } from './weekPlan'

/** The server's limits (supabase/migrations/20261227000100_groups.sql). */
export const LIMITS = { groupName: 40, label: 40, punishment: 200, reason: 300 } as const

const CODE = /^[A-Za-z0-9_-]{4,64}$/

export const isInviteCode = (text: string): boolean => CODE.test(text)

/** The invite code in whatever was pasted: the code itself, the link, or a whole message with the link in it. */
export function inviteCodeFrom(text: string): string | null {
  const code = /\/join\/([A-Za-z0-9_-]+)/.exec(text)?.[1] ?? text.trim()
  return isInviteCode(code) ? code : null
}

/** What a person's circle can say: a day's status, or why there is no day to show yet. */
export type CircleStatus = DayStatus | 'joined' | 'setup' | 'tomorrow'

export const STATUS_LABEL: Record<CircleStatus, string> = {
  joined: 'Joined',
  setup: 'Setting up',
  tomorrow: 'Starts tomorrow',
  rest: 'Rest day',
  planned: 'To do',
  done: 'Done',
  missed: 'Missed',
  waiting: 'Reason given',
  excused: 'Excused',
  owed: 'Owes one',
  settled: 'Settled up',
}

/** Someone's status right now. Their last day is their own today, whatever the date is on this phone. */
export function memberStatus(group: Pick<Group, 'status'>, member: Pick<GroupMember, 'ready' | 'schedule' | 'days'>): CircleStatus {
  if (group.status === 'forming') return 'joined'
  if (!member.ready) return 'setup'
  return member.days.at(-1)?.status ?? (member.schedule.length ? 'tomorrow' : 'joined')
}

/** One line about the group today: "2 of 4 done today". */
export function groupSummary(group: Group): string {
  if (group.status === 'forming') return `${countOf(group.members.length, 'person', 'people')} in, not started yet`
  if (group.members.some((m) => m.is_me && !m.ready)) return 'Getting set up'
  const statuses = group.members.map((m) => memberStatus(group, m))
  const due = statuses.filter((s) => !['setup', 'tomorrow', 'rest', 'excused'].includes(s)).length
  const done = statuses.filter((s) => s === 'done').length
  if (due === 0) return statuses.some((s) => s === 'setup' || s === 'tomorrow') ? 'Getting set up' : 'Rest day for everyone'
  return done === due ? 'Everyone is done today' : `${done} of ${due} done today`
}

/** Days that cost this person their punishment and aren't settled yet. */
export const owedDays = (member: Pick<GroupMember, 'days'>): GroupDay[] => member.days.filter((d) => d.status === 'missed' || d.status === 'owed')

/** Other people's reasons that nobody has decided on. */
export const reasonsToReview = (group: Group): { member: GroupMember; day: GroupDay }[] =>
  group.members.filter((m) => !m.is_me).flatMap((member) => member.days.filter((d) => d.status === 'waiting').map((day) => ({ member, day })))

/** What this group needs from me, most important first. Empty when there is nothing to do. */
export function myTodos(group: Group): string[] {
  const me = group.members.find((m) => m.is_me)
  if (group.status !== 'active' || !me) return []
  if (!me.ready) return ['Post your schedule and choose your punishment']
  const owed = owedDays(me)
  const reviews = reasonsToReview(group)
  const todos: string[] = []
  if (owed.length) {
    const punishment = owed[0].punishment
    todos.push(punishment && owed.every((d) => d.punishment === punishment)
      ? `You owe ${owed.length === 1 ? 'one' : `this ${owed.length} times`}: ${punishment}`
      : `You owe ${countOf(owed.length, 'punishment')}`)
  }
  if (reviews.length === 1) todos.push(`${reviews[0].member.name} gave a reason. Is it fair?`)
  if (reviews.length > 1) todos.push(`${reviews.length} reasons are waiting for a decision`)
  return todos
}

/** The week plan as a schedule to post: each planned day, named after what is on it. */
export function scheduleFromPlan(items: WeekPlanItem[], lookup: Lookup): ScheduleDay[] {
  return WEEK_ORDER.flatMap((weekday) => {
    const entries = entriesForDay(items, weekday, lookup)
    return entries.length > 0 ? [{ weekday, label: combinedName(entries).slice(0, LIMITS.label).trim() || null }] : []
  })
}
