import type { DayStatus, Group, GroupDay, GroupMember, ScheduleDay } from '../types/groups'
import type { WeekPlanItem } from '../types/db'
import { CATEGORY_INFO, CATEGORY_ORDER } from './activity'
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
export function memberStatus(group: Pick<Group, 'status'>, member: Pick<GroupMember, 'ready' | 'days'>): CircleStatus {
  if (group.status === 'forming') return 'joined'
  if (!member.ready) return 'setup'
  return member.days.at(-1)?.status ?? 'tomorrow'
}

/** One line about the group today: "2 of 4 done today". */
export function groupSummary(group: Group): string {
  if (group.status === 'forming') return `${countOf(group.members.length, 'person', 'people')} in, not started yet`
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
  const owed = owedDays(me).length
  const reviews = reasonsToReview(group)
  return [
    ...(owed > 0 ? [`You owe ${owed === 1 ? 'one' : `this ${owed} times`}: ${me.punishment}`] : []),
    ...(reviews.length === 1 ? [`${reviews[0].member.name} gave a reason. Is it fair?`] : reviews.length > 1 ? [`${reviews.length} reasons are waiting for a decision`] : []),
  ]
}

/** The week plan as a schedule to post: each planned day, named after what is on it. */
export function scheduleFromPlan(items: WeekPlanItem[], lookup: Lookup): ScheduleDay[] {
  return WEEK_ORDER.flatMap((weekday) => {
    const entries = entriesForDay(items, weekday, lookup)
    return entries.length > 0 ? [{ weekday, label: combinedName(entries).slice(0, LIMITS.label).trim() || null }] : []
  })
}

/** "Sam Okafor" -> "SO". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/)
  const first = (word: string | undefined) => [...(word ?? '')][0] ?? ''
  return (first(words[0]) + (words.length > 1 ? first(words.at(-1)) : '')).toUpperCase() || '?'
}

/** A colour that stays the same for a person everywhere. */
export function personColor(userId: string): string {
  let hash = 0
  for (const char of userId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return CATEGORY_INFO[CATEGORY_ORDER[hash % CATEGORY_ORDER.length]].color
}
