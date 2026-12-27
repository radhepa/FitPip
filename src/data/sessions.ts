import { planToRows } from '../lib/sessionPlan'
import { clearWorkoutTimers } from '../lib/workoutTimers'
import type { PlanItem } from '../lib/workoutBlocks'
import type { BegunSession, Session, SetRow } from '../types/db'
import { invalidError, newId, nowIso, ownerId, putRow, removeCascaded, removeRow, rowsOf, writeTx } from './local/store'
import { listSetsForSessions } from './sets'

export interface SessionWithSets {
  session: BegunSession
  sets: SetRow[]
}

export interface NewWorkout {
  /** Shown as the workout's name (a template's name, or a suggestion's). */
  name?: string
  /** The template the plan was copied from, if any. */
  templateId?: string
  /** The exercises to set up the workout with. */
  plan: PlanItem[]
}

/** Longest note on a whole workout. */
export const MAX_WORKOUT_NOTE = 2000

const isBegun = (session: Session): session is BegunSession => !!session.started_at

/**
 * Creates a workout that is set up but not begun: it has no start time, so no clock runs until
 * `beginSession`. The plan is a copy, so editing it never touches the template.
 */
export async function createWorkout(input: NewWorkout): Promise<Session> {
  const now = nowIso()
  const session: Session = {
    id: newId(),
    user_id: ownerId(),
    name: input.name ?? null,
    started_at: null,
    ended_at: null,
    notes: null,
    template_id: input.templateId ?? null,
    plan: planToRows(input.plan),
    created_at: now,
    updated_at: now,
  }
  await writeTx(() => putRow('sessions', session, { isNew: true }))
  return session
}

export async function getSession(id: string): Promise<Session | null> {
  return (await rowsOf('sessions').get(id)) ?? null
}

// Reads avoid Dexie's `.filter()` on a whole table: that walks the rows one cursor step at a time,
// which is far slower in IndexedDB than reading them in one go (or through an index) and filtering here.

/** The newest workout that is set up or under way but not finished. */
export async function getOpenSession(): Promise<Session | null> {
  const open = (await rowsOf('sessions').toArray()).filter((session) => !session.ended_at)
  return open.sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null
}

type SessionPatch = Partial<Pick<Session, 'name' | 'notes' | 'started_at' | 'ended_at' | 'plan' | 'favorite'>>

export async function updateSession(id: string, patch: SessionPatch): Promise<Session> {
  return writeTx(async () => {
    const existing = await rowsOf('sessions').get(id)
    if (!existing) throw new Error('Workout not found.')
    const updated: Session = { ...existing, ...patch, updated_at: nowIso() }
    if (updated.name !== null && updated.name.length > 80) throw invalidError('A workout name can be up to 80 characters.')
    if (updated.notes !== null && updated.notes.length > MAX_WORKOUT_NOTE) throw invalidError(`A note can be up to ${MAX_WORKOUT_NOTE} characters.`)
    if (updated.ended_at && !updated.started_at) throw invalidError('Begin the workout before finishing it.')
    if (updated.ended_at && updated.started_at && updated.ended_at < updated.started_at) throw invalidError('A workout cannot end before it starts.')
    await putRow('sessions', updated, { isNew: false })
    return updated
  })
}

/** Saves the exercises set up for a workout. */
export const setSessionPlan = (id: string, plan: PlanItem[]) => updateSession(id, { plan: planToRows(plan) })

// Both times come from the client clock, so ended_at >= started_at always holds.
export const beginSession = (id: string) => updateSession(id, { started_at: nowIso() })
export const finishSession = (id: string) => finishSessionAt(id, nowIso())
/** Finishes a workout at an earlier moment (one that was left running: its last set). */
export async function finishSessionAt(id: string, endedAt: string): Promise<Session> {
  const finished = await updateSession(id, { ended_at: endedAt })
  clearWorkoutTimers(id)
  return finished
}
/** Corrects when a workout started and, once it is finished (`endedAt` given), when it ended. */
export const setSessionTimes = (id: string, startedAt: string, endedAt?: string) =>
  updateSession(id, endedAt === undefined ? { started_at: startedAt } : { started_at: startedAt, ended_at: endedAt })

/** Stars (or unstars) a workout, so it shows up under Favorites to repeat. */
export const setFavorite = (id: string, favorite: boolean) => updateSession(id, { favorite })

export const isFavorite = (session: Pick<Session, 'favorite'>): boolean => session.favorite === true

export async function deleteSession(id: string): Promise<void> {
  await writeTx(async () => {
    // The server deletes a workout's sets with it, so they need no deletions of their own.
    await removeCascaded('sets', (await rowsOf('sets').where('session_id').equals(id).primaryKeys()) as string[])
    await removeRow('sessions', id)
  })
  clearWorkoutTimers(id)
}

/** Every workout that has begun (finished or not) at or after the given moment. Workouts still being set up are left out. */
export async function listSessionsSince(sinceIso: string): Promise<BegunSession[]> {
  // Workouts still being set up have no start time, so the started_at index leaves them out.
  const sessions = (await rowsOf('sessions').where('started_at').aboveOrEqual(sinceIso).toArray()).filter(isBegun)
  return sessions.sort((a, b) => b.started_at.localeCompare(a.started_at))
}

/** Finished workouts, newest first, each with its sets. Pass `before` (a started_at) to page. */
export async function listSessionSummaries(limit: number, before?: string): Promise<SessionWithSets[]> {
  // Newest first straight from the started_at index, stopping after `limit` finished ones, so a long
  // history is not read in full for one page. (Timestamps are stored as ISO strings in UTC, so index
  // order is time order.)
  const begun = before ? rowsOf('sessions').where('started_at').below(before) : rowsOf('sessions').orderBy('started_at')
  const sessions = (await begun
    .reverse()
    .filter((session) => isBegun(session) && !!session.ended_at)
    .limit(limit)
    .toArray()) as BegunSession[]
  const sets = await listSetsForSessions(sessions.map((session) => session.id))
  return sessions.map((session) => ({ session, sets: sets.filter((set) => set.session_id === session.id) }))
}

/** Starred finished workouts, newest first, each with its sets. */
export async function listFavoriteSessions(): Promise<SessionWithSets[]> {
  // Few workouts are starred, and the table is read in one go (see above), so no index is needed.
  const sessions = (await rowsOf('sessions').toArray())
    .filter((session): session is BegunSession => isFavorite(session) && isBegun(session) && !!session.ended_at)
    .sort((a, b) => b.started_at.localeCompare(a.started_at))
  const sets = await listSetsForSessions(sessions.map((session) => session.id))
  return sessions.map((session) => ({ session, sets: sets.filter((set) => set.session_id === session.id) }))
}
