import type { Exercise } from '../types/db'
import { GUEST_USER_ID } from './local/context'
import { getMeta, setMeta, type FitPipDB } from './local/db'

export { GUEST_USER_ID }

// Guest mode is a try-it-out mode: the app runs entirely on the device, with a few starter exercises
// and nothing else, and never syncs. It is the same code path as a signed-in account, just without a server.

const AUTH_KEY = 'fitpip.guest'

export function isGuestMode(): boolean {
  return typeof localStorage !== 'undefined' && localStorage.getItem(AUTH_KEY) === 'true'
}

export function setGuestMode(active: boolean): void {
  if (typeof localStorage === 'undefined') return
  if (active) localStorage.setItem(AUTH_KEY, 'true')
  else localStorage.removeItem(AUTH_KEY)
  window.dispatchEvent(new Event('fitpip-auth-change'))
}

function exercise(
  id: string, name: string, equipment: Exercise['equipment'], primary: Exercise['primary_muscles'],
  category: Exercise['category'] = 'strength', tracking: Exercise['tracking'] = 'reps',
): Exercise {
  const now = new Date().toISOString()
  return {
    id,
    user_id: GUEST_USER_ID,
    name,
    equipment,
    category,
    tracking,
    primary_muscles: primary,
    secondary_muscles: [],
    external_id: null,
    image_url: null,
    instructions: [],
    created_at: now,
    updated_at: now,
  }
}

/** A few exercises so the picker isn't empty. No workouts, weigh-ins or plan: a guest starts blank. */
const starterExercises = () => [
  exercise('guest-bench', 'Bench Press', 'barbell', ['chest', 'triceps']),
  exercise('guest-squat', 'Back Squat', 'barbell', ['quads', 'glutes']),
  exercise('guest-row', 'Seated Cable Row', 'cable', ['upper_back', 'lats']),
  exercise('guest-rdl', 'Romanian Deadlift', 'barbell', ['hamstrings', 'glutes']),
  exercise('guest-raise', 'Lateral Raise', 'dumbbell', ['side_delts']),
]

// A small offline selection from the activity catalogue for every quick start.
const starterActivities = () => [
  exercise('guest-run', 'Outdoor Run', 'bodyweight', ['quads', 'calves'], 'cardio', 'distance'),
  exercise('guest-walk', 'Walk', 'bodyweight', ['calves'], 'cardio', 'distance'),
  exercise('guest-cycle', 'Outdoor Cycling', 'other', ['quads'], 'cardio', 'distance'),
  exercise('guest-treadmill', 'Treadmill Run', 'machine', ['quads', 'calves'], 'cardio', 'distance'),
  exercise('guest-erg', 'Rowing Machine', 'machine', ['upper_back', 'lats'], 'cardio', 'distance'),
  exercise('guest-freestyle', 'Freestyle Swim', 'other', ['lats'], 'swim', 'distance'),
  exercise('guest-breaststroke', 'Breaststroke Swim', 'other', ['chest', 'adductors'], 'swim', 'distance'),
  exercise('guest-flow', 'Yoga Flow', 'bodyweight', ['abs'], 'yoga', 'time'),
  exercise('guest-pigeon', 'Pigeon Pose', 'bodyweight', ['glutes'], 'yoga', 'time'),
  exercise('guest-quads', 'Standing Quad Stretch', 'bodyweight', ['quads'], 'stretch', 'time'),
  exercise('guest-hamstrings', 'Standing Hamstring Stretch', 'bodyweight', ['hamstrings'], 'stretch', 'time'),
  exercise('guest-bag', 'Heavy Bag', 'other', ['front_delts', 'chest'], 'combat', 'time'),
  exercise('guest-shadowboxing', 'Shadowboxing', 'bodyweight', ['front_delts'], 'combat', 'time'),
  exercise('guest-basketball', 'Basketball', 'other', ['quads', 'calves'], 'sport', 'distance'),
  exercise('guest-tennis', 'Tennis', 'other', ['front_delts', 'quads'], 'sport', 'distance'),
]

// Guest databases made before 2026-10-08 were filled with sample workouts, sets, weigh-ins and a
// week plan, which looked like someone else's history. Those rows had fixed ids, so they can be
// removed without touching anything the guest logged themselves.
const OLD_DEMO_IDS = {
  sessions: [1, 2, 3].map((n) => `guest-session-${n}`),
  sets: Array.from({ length: 9 }, (_, i) => `guest-set-${i + 1}`),
  body_weights: ['guest-weight-6', 'guest-weight-1'],
  week_plan_items: [1, 3, 5, 6].map((d) => `guest-plan-${d}`),
}

// Both first launch and an explicit restore must leave custom names and edits intact.
export async function addMissingGuestExercises(
  db: FitPipDB,
  starters: Exercise[] = [...starterExercises(), ...starterActivities()],
): Promise<number> {
  const existing = await db.exercises.toArray()
  const names = new Set(existing.map((e) => e.name.trim().toLowerCase()))
  const ids = new Set(existing.map((e) => e.id))
  const missing = starters.filter((e) => !ids.has(e.id) && !names.has(e.name.toLowerCase()))
  if (missing.length) await db.exercises.bulkAdd(missing)
  return missing.length
}

// Check the flags inside the transaction so simultaneous tabs cannot seed twice.
export async function seedGuestIfNew(db: FitPipDB): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    const seeded = await getMeta<boolean>(db, 'guestSeeded')
    const activities = await getMeta<boolean>(db, 'guestActivitiesSeeded')
    if (!seeded || !activities) {
      // Only new categories are added on upgrade. Deleted starters stay deleted.
      await addMissingGuestExercises(db, [...(seeded ? [] : starterExercises()), ...(activities ? [] : starterActivities())])
      await setMeta(db, 'guestSeeded', true)
      await setMeta(db, 'guestActivitiesSeeded', true)
    }
    if (await getMeta<boolean>(db, 'guestDemoCleared')) return
    await db.sets.bulkDelete(OLD_DEMO_IDS.sets)
    await db.sets.where('session_id').anyOf(OLD_DEMO_IDS.sessions).delete()
    await db.sessions.bulkDelete(OLD_DEMO_IDS.sessions)
    await db.body_weights.bulkDelete(OLD_DEMO_IDS.body_weights)
    await db.week_plan_items.bulkDelete(OLD_DEMO_IDS.week_plan_items)
    await setMeta(db, 'guestDemoCleared', true)
  })
}
