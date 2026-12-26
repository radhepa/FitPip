import { describe, expect, it } from 'vitest'
import { buildPipFacts } from './facts'
import { NOW, bench, input, logged, run, weighIn, workout } from './fixtures.test-utils'
import { growthReward, pipGrowth, PIP_STAGES, weeksToStage } from './growth'
import { habitMoments } from './moments/habit'

function training(count: number, daysOff = 0, perWeek = 3) {
  const sessions = Array.from({ length: count }, (_, i) => workout(Math.floor(i * 7 / perWeek) + daysOff, { hour: 8 }))
  return { sessions, sets: sessions.map(s => logged(s, bench, { reps: 8 })), now: NOW }
}

describe('Pip grows with training history', () => {
  it('paces milestones at 1.25 times a reference year of three days a week', () => {
    expect(PIP_STAGES.map(s => weeksToStage(s.start))).toEqual([0, 4, 12, 24, 42])
    const history = Array.from({ length: 128 }, (_, i) => pipGrowth(training(i)))
    expect(history[0]).toMatchObject({ build: 0, steps: 0, remaining: 12, latest: null, stage: { name: 'Rookie' } })
    expect(history[1].progress).toBeCloseTo(1 / 12)
    expect(history[12]).toMatchObject({ progress: 0, build: 0.25, stage: { name: 'Regular' } })
    expect(history[36]).toMatchObject({ build: 0.5, stage: { name: 'Athlete' } })
    expect(history[72]).toMatchObject({ build: 0.75, stage: { name: 'Powerhouse' } })
    expect(history[125]).toMatchObject({ build: 1, next: null, remaining: 0, progress: 1, stage: { name: 'Peak' } })
    for (let i = 1; i <= 125; i++) {
      const change = history[i].build - history[i - 1].build
      expect(change).toBeGreaterThan(0)
      expect(change).toBeLessThan(0.021)
    }
    expect(history[127]).toMatchObject({ build: 1, steps: 125, trainingDays: 127, latest: { advanced: false } })
  })

  it('makes every training day count without allowing a rush to Peak in 50 days', () => {
    const daily = pipGrowth(training(50, 0, 7))
    expect(daily).toMatchObject({ trainingDays: 50, stage: { name: 'Regular' } })
    expect(daily.steps).toBeCloseTo(3 + 47 * 3 / 7)
    expect(daily.build).toBeGreaterThan(pipGrowth(training(49, 0, 7)).build)
    expect(daily.build).toBeLessThan(0.38)
    expect(pipGrowth(training(50)).stage.name).toBe('Athlete')
    expect(growthReward(daily, daily.latest!.sessionId)).toBe('Pip grew! 46% of the way to Athlete.')
  })

  it('paces daily and regular schedules over months while supporting lighter weeks', () => {
    for (const days of [3, 4, 5, 6, 7]) {
      const before = pipGrowth(training(41 * days, 0, days))
      expect(before.stage.name).toBe('Powerhouse')
      expect(pipGrowth(training(42 * days, 0, days)).stage.name).toBe('Peak')
    }
    expect(pipGrowth(training(84, 0, 2))).toMatchObject({ steps: 84, stage: { name: 'Powerhouse' } })
    expect(pipGrowth(training(125, 0, 2)).stage.name).toBe('Peak')
  })

  it('credits three consecutive training days each week and never banks months of rest', () => {
    const days = [0, 1, 2, 7, 8, 9, 14, 15, 16]
    const sessions = days.map(d => workout(d, { hour: 8 }))
    const sets = sessions.map(s => logged(s, bench, { reps: 8 }))
    expect(pipGrowth({ sessions, sets, now: NOW }).steps).toBe(9)
    const burst = training(10, 0, 7)
    const old = workout(300)
    burst.sessions.push(old)
    burst.sets.push(logged(old, bench, { reps: 8 }))
    expect(pipGrowth(burst).steps).toBe(6)
  })

  it('counts strength and cardio on local dates, ignoring open, empty, invalid and future sessions', () => {
    const late = workout(1, { hour: 23 })
    const early = workout(0, { hour: 0 })
    const open = workout(2, { finished: false })
    const future = workout(-1)
    const invalid = { ...workout(3), started_at: 'oops' }
    const sessions = [late, early, open, future, invalid, workout(6)]
    const sets = [logged(late, run, { duration_seconds: 600 }), logged(early, bench, { reps: 5 }),
      ...[open, future, invalid].map(s => logged(s, bench, { reps: 8 }))]
    expect(pipGrowth({ sessions, sets, now: NOW })).toMatchObject({ steps: 2, trainingDays: 2 })
  })

  it('gives a single reward to the earliest finish, regardless of order or set count', () => {
    const data = training(12)
    const first = data.sessions[0]
    const later = workout(0, { hour: 10 })
    data.sessions.unshift(later)
    data.sets.push(logged(later, run, { duration_seconds: 90 }), logged(first, bench, { reps: 10 }))
    const result = pipGrowth(data)
    expect(result.steps).toBe(12)
    expect(growthReward(result, first.id)).toContain('Regular')
    expect(growthReward(result, later.id)).toBeNull()
    expect(pipGrowth({ ...data, sessions: data.sessions.reverse() })).toEqual(result)
    expect(habitMoments(buildPipFacts(input(data)))).toContainEqual(expect.objectContaining({ id: 'habit:growth:2', mood: 'flex' }))
  })

  it('gives two weeks off and then takes a small step back every three days, preserving the best stage', () => {
    for (const age of [1, 7, 14, 16]) expect(pipGrowth(training(125, age)).build).toBe(1)
    expect(pipGrowth(training(125, 17))).toMatchObject({ steps: 124, remaining: 1, stage: { name: 'Powerhouse' } })
    expect(pipGrowth(training(125, 20)).steps).toBe(123)
    expect(pipGrowth(training(125, 389))).toMatchObject({ steps: 0, build: 0, trainingDays: 125, bestStage: { name: 'Peak' } })
  })

  it('accounts for past breaks and resumes from the current shape with no overnight rebound', () => {
    const data = training(72, 65)
    const rested = pipGrowth(data)
    expect(rested.steps).toBe(55)
    const back = workout(0, { hour: 9 })
    data.sessions.push(back)
    data.sets.push(logged(back, run, { distance_m: 1000 }))
    const result = pipGrowth(data)
    expect(result).toMatchObject({ steps: 56, bestStage: { name: 'Powerhouse' }, latest: { comeback: true } })
    expect(growthReward(result, back.id)).toContain('Back together')
    expect(habitMoments(buildPipFacts(input(data)))).toContainEqual(expect.objectContaining({ id: 'habit:reunion' }))
  })

  it('recomputes after deleting a set or editing a date and ignores weigh-ins', () => {
    const data = training(15)
    const original = pipGrowth(data)
    expect(buildPipFacts(input({ ...data, weights: [weighIn(7, 200), weighIn(1, 190)] })).growth).toEqual(original)
    expect(pipGrowth({ ...data, sets: data.sets.slice(1) }).steps).toBe(14)
    data.sessions[0].started_at = data.sessions[1].started_at
    expect(pipGrowth(data).steps).toBe(14)
  })
})
