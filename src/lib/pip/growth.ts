import type { BegunSession, SetRow } from '../../types/db'
import { daysBetween } from './time'

export const PIP_STAGES = [
  { number: 1, name: 'Rookie', start: 0 },
  { number: 2, name: 'Regular', start: 5 },
  { number: 3, name: 'Athlete', start: 15 },
  { number: 4, name: 'Powerhouse', start: 30 },
  { number: 5, name: 'Peak', start: 50 },
] as const
export const REST_DAYS = 14
export const DAYS_PER_STEP_BACK = 3
const MAX = PIP_STAGES[PIP_STAGES.length - 1].start

type Stage = typeof PIP_STAGES[number]
export interface PipGrowth {
  stage: Stage
  bestStage: Stage
  next: Stage | null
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

function afterBreak(steps: number, days: number) {
  const lost = Math.floor(Math.max(0, days - REST_DAYS) / DAYS_PER_STEP_BACK)
  return Math.max(0, steps - lost)
}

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

  let steps = 0
  let best = 0
  let latest: PipGrowth['latest'] = null
  for (const [age, { id }] of [...days].sort(([a], [b]) => b - a)) {
    const gap: number = latest ? latest.age - age : 0
    const before = afterBreak(steps, gap)
    steps = Math.min(before + 1, MAX)
    best = Math.max(best, steps)
    latest = { sessionId: id, age, advanced: stageAt(before) !== stageAt(steps), comeback: gap > REST_DAYS }
  }

  steps = afterBreak(steps, latest?.age ?? 0)
  const stage = stageAt(steps)
  const next = PIP_STAGES.find(item => item.start > steps) ?? null
  const progress = next ? (steps - stage.start) / (next.start - stage.start) : 1
  return {
    stage,
    bestStage: stageAt(best),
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
  const { latest, remaining, stage, next } = growth
  if (!latest || latest.sessionId !== sessionId || latest.age > 1) return null
  if (latest.advanced) return `Pip reached stage ${stage.number} · ${stage.name}!`
  if (latest.comeback) return 'Back together. Pip’s training again!'
  if (!next) return 'Pip is holding Peak form!'
  return `Pip grew! ${remaining} more training ${remaining === 1 ? 'day' : 'days'} to ${next.name}.`
}
