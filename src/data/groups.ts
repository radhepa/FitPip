import { supabase } from '../lib/supabase'
import type { BlockedPerson, BuddyProfile, Group, InvitePreview, PunishmentKind, ScheduleDay } from '../types/groups'
import { requestSync } from './sync/manager'
import { unwrap } from './unwrap'

// Groups live only on the server and need a connection. Other people's rows must never reach the
// synced tables: sync copies everything it may read into this person's own log (see docs/gym-buddies.md).

async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const res = await supabase.rpc(fn, args)
  if (res.error?.code === 'PGRST202') throw new Error("Gym buddies aren't fully set up on the server yet (migrations 20261227000100_groups.sql and 20261227000300_group_safety.sql).")
  return unwrap<T>(res)
}

export const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

export const listMyGroups = () => call<Group[]>('my_groups')
export const getGroup = (id: string) => call<Group>('get_group', { p_group: id })
export const getBuddy = (id: string, userId: string) => call<BuddyProfile>('get_buddy', { p_group: id, p_user: userId })

/** Entering a group also saves the name to the settings on the server: fetch that before the next edit here. */
async function enter(fn: 'create_group' | 'join_group', args: Record<string, unknown>): Promise<string> {
  const id = await call<string>(fn, { ...args, p_time_zone: deviceTimeZone() })
  void requestSync()
  return id
}

/** Returns the new group's id. */
export const createGroup = (name: string, displayName: string) => enter('create_group', { p_name: name, p_display_name: displayName })
export const previewInvite = (code: string) => call<InvitePreview>('preview_invite', { p_code: code })
/** Returns the group's id. Joining a group you are already in changes nothing. */
export const joinGroup = (code: string, displayName: string) => enter('join_group', { p_code: code, p_display_name: displayName })

/** The owner turns a forming group into an active one (two people or more). */
export const startGroup = (id: string) => call<null>('start_group', { p_group: id })
export const renameGroup = (id: string, name: string) => call<null>('rename_group', { p_group: id, p_name: name })
/** Makes a new invite code; the old link stops working. Returns the new code. */
export const resetInvite = (id: string) => call<string>('reset_invite', { p_group: id })
export const removeMember = (id: string, userId: string) => call<null>('remove_member', { p_group: id, p_user: userId })
export const leaveGroup = (id: string) => call<null>('leave_group', { p_group: id })

/** Posts my schedule and punishment. A change counts from tomorrow, so today can't be dodged. */
export const saveCommitment = (id: string, schedule: ScheduleDay[], kind: PunishmentKind, punishment: string) =>
  call<null>('save_commitment', { p_group: id, p_schedule: schedule, p_punishment_kind: kind, p_punishment: punishment, p_time_zone: deviceTimeZone() })

export const giveReason = (id: string, date: string, reason: string) => call<null>('give_reason', { p_group: id, p_date: date, p_reason: reason })
export const reviewReason = (id: string, userId: string, date: string, valid: boolean) =>
  call<null>('review_reason', { p_group: id, p_user: userId, p_date: date, p_valid: valid })
/** I did my punishment for that day. */
export const settlePunishment = (id: string, date: string) => call<null>('settle_punishment', { p_group: id, p_date: date })

/** Neither of us sees the other in any group from now on, and they are out of the groups I run. */
export const blockMember = (id: string, userId: string) => call<null>('block_member', { p_group: id, p_user: userId })
export const listBlocked = () => call<BlockedPerson[]>('blocked_people')
export const unblockMember = (userId: string) => call<null>('unblock_member', { p_user: userId })

export const reportMember = (id: string, userId: string, reason: string) => call<null>('report_member', { p_group: id, p_user: userId, p_reason: reason })
