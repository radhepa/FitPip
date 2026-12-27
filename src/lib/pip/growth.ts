import { PIP_STAGES, TRAINING_DAYS_PER_WEEK } from '../../config/pip/growth'
import type { BegunSession, SetRow } from '../../types/db'
import { daysBetween } from './time'

export { PIP_STAGES, TRAINING_DAYS_PER_WEEK }
export const REST_DAYS = 14
export const DAYS_PER_STEP_BACK = 3
const MAX = PIP_STAGES[PIP_STAGES.length - 1].start

// Count in sevenths of a step to avoid rounding drift. Three units recover per calendar day.
// Hold just enough for three consecutive full sessions, including recovery between them.
const UNITS_PER_STEP = 7
const CAPACITY = UNITS_PER_STEP + (TRAINING_DAYS_PER_WEEK - 1) * (UNITS_PER_STEP - TRAINING_DAYS_PER_WEEK)

type Stage = typeof PIP_STAGES[number]
export interface PipGrowth {
  stage: Stage
  bestStage: Stage
  next: Stage | null
  /** Can be fractional when sessions are close together. */
  steps: number
  remaining: number
  /** Between the current milestone and the next, from 0 to 1. */
  progress: number
  /** One continuous shape across all milestones, from 0 to 1. */
  build: number
  trainingDays: number
  /** Only the first finish on the latest training date can claim that day's credit. */
  latest: { sessionId: string; age: number; advanced: boolean; regained: boolean; comeback: boolean } | null
}

function stageAt(steps: number): Stage {
  return PIP_STAGES.reduce<Stage>((current, stage) => steps >= stage.start ? stage : current, PIP_STAGES[0])
}

function afterBreak(units: number, days: number) {
  const lost = Math.floor(Math.max(0, days - REST_DAYS) / DAYS_PER_STEP_BACK)
  return Math.max(0, units - lost * UNITS_PER_STEP)
}

/** Approximate time from the current build at the reference training frequency. */
export const weeksToStage = (remaining: number) => Math.ceil(remaining / TRAINING_DAYS_PER_WEEK)

/**
 * Replay local training dates so edits, deletions and offline sync all give the same result.
 * A break affects the next starting point. Returning never restores a whole previous stage at once.
 */
export function pipGrowth({ sessions, sets, now }: {
  sessions: readonly Pick<BegunSession, 'id' | 'started_at' | 'ended_at'>[]
  sets: readonly Pick<SetRow, 'session_id' | 'reps' | 'duration_seconds' | 'distance_m'>[]
  now: Date
}): PipGrowth {
  const logged = new Set<string>()
  for (const set of sets) {
    // A saved row can still be empty, for example after a correction or import.
    if (set.reps > 0 || (set.duration_seconds ?? 0) > 0 || (set.distance_m ?? 0) > 0) logged.add(set.session_id)
  }
  const days = new Map<number, { id: string; end: number }>()
  for (const session of sessions) {
    if (!session.ended_at || !logged.has(session.id)) continue
    const start = new Date(session.started_at)
    const end = Date.parse(session.ended_at)
    if (!(start.getTime() <= end && end <= now.getTime())) continue
    const age = daysBetween(start, now)
    const first = days.get(age)
    if (!first || end < first.end || (end === first.end && session.id < first.id)) {
      days.set(age, { id: session.id, end })
    }
  }

  let units = 0
  let available = CAPACITY
  let best = 0
  let latest: PipGrowth['latest'] = null
  for (const [age, { id }] of [...days].sort(([a], [b]) => b - a)) {
    const gap: number = latest ? latest.age - age : 0
    const before = afterBreak(units, gap)
    available = Math.min(CAPACITY, available + gap * TRAINING_DAYS_PER_WEEK)
    const earned = Math.min(UNITS_PER_STEP, available)
    available -= earned
    units = Math.min(before + earned, MAX * UNITS_PER_STEP)
    const reached = stageAt(units / UNITS_PER_STEP)
    const advanced = before < reached.start * UNITS_PER_STEP
    const regained = advanced && best >= reached.start * UNITS_PER_STEP
    latest = { sessionId: id, age, advanced, regained, comeback: gap > REST_DAYS }
    best = Math.max(best, units)
  }

  const steps = afterBreak(units, latest?.age ?? 0) / UNITS_PER_STEP
  const stage = stageAt(steps)
  const next = PIP_STAGES[stage.number] ?? null
  const progress = next ? (steps - stage.start) / (next.start - stage.start) : 1
  return {
    stage,
    bestStage: stageAt(best / UNITS_PER_STEP),
    next,
    steps,
    remaining: next ? next.start - steps : 0,
    progress,
    build: next ? (stage.number - 1 + progress) / (PIP_STAGES.length - 1) : 1,
    trainingDays: days.size,
    latest,
  }
}

/** Copy for the workout that just finished. Replays and second sessions never add another day. */
export function growthReward(growth: PipGrowth, sessionId: string): string | null {
  const { latest, progress, stage, next } = growth
  if (!latest || latest.sessionId !== sessionId || latest.age > 1) return null
  if (latest.regained) return `Pip is back at stage ${stage.number} · ${stage.name}!`
  if (latest.advanced) return `Pip reached stage ${stage.number} · ${stage.name}!`
  if (latest.comeback) return 'Back together. Pip’s training again!'
  if (!next) return 'Pip is holding Peak form!'
  return `Pip grew! ${Math.max(1, Math.floor(progress * 100))}% of the way to ${next.name}.`
}
