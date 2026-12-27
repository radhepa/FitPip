// What the group functions in supabase/migrations/20261227000100_groups.sql return.
// The rules behind these shapes are in docs/gym-buddies.md.

export const MAX_GROUP_MEMBERS = 10

/** 'forming': the invite link is out and people are joining. 'active': days are being counted. */
export type GroupStatus = 'forming' | 'active'

export const PUNISHMENT_KINDS = ['dare', 'favor', 'custom'] as const
export type PunishmentKind = (typeof PUNISHMENT_KINDS)[number]

/**
 * One day of one member, in that member's own time zone.
 * - rest: nothing planned; planned: today's workout is still to do; done: a workout was finished
 * - missed: planned, not done, no reason given; waiting: a reason was given, nobody has decided yet
 * - excused: the reason was accepted; owed: the reason was turned down; settled: the punishment is done
 */
export type DayStatus = 'rest' | 'planned' | 'done' | 'missed' | 'waiting' | 'excused' | 'owed' | 'settled'

export interface ScheduleDay {
  /** 0 = Sunday ... 6 = Saturday, same as Date.getDay(). */
  weekday: number
  /** What the day is for ("Push day"); null when left blank. */
  label: string | null
}

export interface GroupDay {
  /** The member's local calendar date, YYYY-MM-DD. */
  date: string
  status: DayStatus
  label: string | null
  /** The punishment in force that day for missed, waiting, owed and settled days. */
  punishment: string | null
  reason: string | null
  /** Who accepted or turned down the reason, unless their account was deleted. */
  reviewed_by: string | null
}

export interface GroupMember {
  user_id: string
  name: string
  /** Their avatar as stored; read it with parseAvatar. */
  avatar: unknown
  is_owner: boolean
  is_me: boolean
  /** False until they have posted a schedule and chosen a punishment. */
  ready: boolean
  /** In an active group, other members' schedules, punishments and days stay empty until I commit. */
  schedule: ScheduleDay[]
  punishment_kind: PunishmentKind | null
  punishment: string | null
  /** The last 14 days up to today, oldest first. Empty while the group is forming or before their first counted day. */
  days: GroupDay[]
}

export interface Group {
  id: string
  name: string
  status: GroupStatus
  invite_code: string
  /** In the order they joined. */
  members: GroupMember[]
}

/** What someone sees before joining. */
export interface InvitePreview {
  group_id: string
  group_name: string
  invited_by: string
  member_count: number
  full: boolean
  already_member: boolean
}

/** Someone I blocked, by the name they had then. */
export interface BlockedPerson {
  user_id: string
  name: string
}

export interface BuddySet {
  reps: number
  weight: number
  duration_seconds: number | null
  distance_m: number | null
}

export interface BuddyWorkout {
  id: string
  name: string | null
  started_at: string
  ended_at: string
  exercises: { name: string; category: string; tracking: string; sets: BuddySet[] }[]
}

export interface BuddyProfile {
  member: GroupMember
  /** Weights in workouts and bests are in this unit. */
  weight_unit: 'kg' | 'lb'
  distance_unit: 'km' | 'mi'
  /** Newest first, at most 20. */
  workouts: BuddyWorkout[]
  /** Their heaviest set of each weighted lift, heaviest first. */
  bests: { exercise: string; weight: number; reps: number; date: string }[]
}
