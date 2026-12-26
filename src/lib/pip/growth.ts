import type { BegunSession, SetRow } from '../../types/db'
import { daysBetween } from './time'

// A design timeline for Pip. The reference year is a pacing choice, independent of body measurements.
export const TRAINING_DAYS_PER_WEEK = 3
const GROWTH_RATE = 1.25
const milestone = (referenceWeeks: number) => Math.ceil(referenceWeeks * TRAINING_DAYS_PER_WEEK / GROWTH_RATE)

export const PIP_STAGES = [
  { number: 1, name: 'Rookie', start: 0 },
  { number: 2, name: 'Regular', start: milestone(5) },
  { number: 3, name: 'Athlete', start: milestone(15) },
  { number: 4, name: 'Powerhouse', start: milestone(30) },
  { number: 5, name: 'Peak', start: milestone(52) },
] as const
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
  latest: { sessionId: string; age: number; advanced: boolean; comeback: boolean } | null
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
  sets: readonly Pick<SetRow, 'session_id'>[]
  now: Date
}): PipGrowth {
  const logged = new Set(sets.map(set => set.session_id))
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
    best = Math.max(best, units)
    latest = { sessionId: id, age, advanced: stageAt(before / UNITS_PER_STEP) !== stageAt(units / UNITS_PER_STEP), comeback: gap > REST_DAYS }
  }

  const steps = afterBreak(units, latest?.age ?? 0) / UNITS_PER_STEP
  const stage = stageAt(steps)
  const next = PIP_STAGES.find(item => item.start > steps) ?? null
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
  if (latest.advanced) return `Pip reached stage ${stage.number} · ${stage.name}!`
  if (latest.comeback) return 'Back together. Pip’s training again!'
  if (!next) return 'Pip is holding Peak form!'
  return `Pip grew! ${Math.max(1, Math.floor(progress * 100))}% of the way to ${next.name}.`
}
