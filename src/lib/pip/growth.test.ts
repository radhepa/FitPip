import { describe, expect, it } from 'vitest'
import { stripeCount } from '../../config/pip/growth'
import { buildPipFacts } from './facts'
import { NOW, bench, input, logged, run, weighIn, workout } from './fixtures.test-utils'
import { growthReward, pipGrowth, PIP_STAGES, weeksToStage } from './growth'
import { habitMoments } from './moments/habit'

function training(count: number, daysOff = 0, perWeek = 3) {
  const sessions = Array.from({ length: count }, (_, i) => workout(Math.floor(i * 7 / perWeek) + daysOff, { hour: 8 }))
  return { sessions, sets: sessions.map(s => logged(s, bench, { reps: 8 })), now: NOW }
}

describe('Pip grows with training history', () => {
  it('moves continuously through 20 distinct milestones in two years at three days a week', () => {
    expect(PIP_STAGES.map(s => weeksToStage(s.start))).toEqual([
      0, 2, 4, 8, 12, 16, 20, 24, 29, 35, 40, 46, 52, 59, 65, 72, 80, 88, 96, 104,
    ])
    expect(new Set(PIP_STAGES.map(s => s.name)).size).toBe(20)
    expect(new Set(PIP_STAGES.map(s => s.line)).size).toBe(20)
    const history = Array.from({ length: 314 }, (_, i) => pipGrowth(training(i)))
    expect(history[0]).toMatchObject({ build: 0, steps: 0, remaining: 5, latest: null, stage: { name: 'Rookie' } })
    expect(history[1].progress).toBeCloseTo(1 / 5)
    for (const [index, stage] of PIP_STAGES.entries()) {
      const reached = history[stage.start]
      expect(reached.stage.number).toBe(index + 1)
      expect(reached.build).toBe(stage.build)
      expect(stripeCount(reached.build)).toBe(Math.floor(stage.number / 5))
      if (index > 0) {
        expect(history[stage.start - 1].next).toEqual(stage)
        expect(reached.latest).toMatchObject({ advanced: true, regained: false })
      }
    }
    expect(history[156].stage.name).toBe('All-Star')
    expect(history[312]).toMatchObject({ build: 1, next: null, remaining: 0, progress: 1, stage: { name: 'Peak' } })
    for (let i = 1; i <= 312; i++) {
      const change = history[i].build - history[i - 1].build
      expect(change).toBeGreaterThan(0)
      expect(change).toBeLessThan(0.011)
    }
    expect(history[313]).toMatchObject({ build: 1, steps: 312, trainingDays: 313, latest: { advanced: false } })
    expect(growthReward(history[313], history[313].latest!.sessionId)).toBe('Pip is holding Peak form!')
  })

  it('makes every training day count without allowing a rush to Peak in 50 days', () => {
    const daily = pipGrowth(training(50, 0, 7))
    expect(daily).toMatchObject({ trainingDays: 50, stage: { name: 'Strider' } })
    expect(daily.steps).toBeCloseTo(3 + 47 * 3 / 7)
    expect(daily.build).toBeGreaterThan(pipGrowth(training(49, 0, 7)).build)
    expect(daily.build).toBeLessThan(0.17)
    expect(pipGrowth(training(50)).stage.name).toBe('Contender')
    expect(growthReward(daily, daily.latest!.sessionId)).toBe('Pip grew! 9% of the way to Pacesetter.')
  })

  it('paces daily and regular schedules over months while supporting lighter weeks', () => {
    for (const days of [3, 4, 5, 6, 7]) {
      const before = pipGrowth(training(103 * days, 0, days))
      expect(before.stage.name).toBe('Legend')
      expect(pipGrowth(training(104 * days, 0, days)).stage.name).toBe('Peak')
    }
    expect(pipGrowth(training(208, 0, 2))).toMatchObject({ steps: 208, stage: { name: 'Ace' } })
    expect(pipGrowth(training(312, 0, 2)).stage.name).toBe('Peak')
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

  it('ignores zero-output sets for both progress and rest, then credits a corrected row', () => {
    const data = training(12, 20)
    const empty = workout(0, { hour: 7 })
    data.sessions.push(empty)
    data.sets.push(logged(empty, bench, { weight: 100, reps: 0, duration_seconds: 0, distance_m: 0 }))
    const result = pipGrowth(data)
    expect(result).toMatchObject({ steps: 10, trainingDays: 12, latest: { age: 20 } })
    expect(growthReward(result, empty.id)).toBeNull()
    data.sets.push(logged(empty, run, { distance_m: 250 }))
    expect(pipGrowth(data)).toMatchObject({ steps: 11, trainingDays: 13, latest: { age: 0 } })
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
    expect(habitMoments(buildPipFacts(input(data)))).toContainEqual(expect.objectContaining({ id: 'habit:growth:3', mood: 'flex' }))
  })

  it('resolves matching finish times consistently across offline syncs', () => {
    const data = training(5)
    const first = { ...data.sessions[0], id: 'a' }
    data.sessions.push(first)
    data.sets.push(logged(first, bench, { reps: 6 }))
    const growth = pipGrowth(data)
    expect(growthReward(growth, first.id)).toBe('Pip reached stage 2 · Starter!')
    expect(growthReward(growth, data.sessions[0].id)).toBeNull()
    expect(pipGrowth({ ...data, sessions: data.sessions.reverse() })).toEqual(growth)
  })

  it('gives two weeks off and then takes a small step back every three days, preserving the best stage', () => {
    for (const age of [1, 7, 14, 16]) expect(pipGrowth(training(312, age)).build).toBe(1)
    expect(pipGrowth(training(312, 17))).toMatchObject({ steps: 311, remaining: 1, stage: { name: 'Legend' } })
    expect(pipGrowth(training(312, 20)).steps).toBe(310)
    expect(pipGrowth(training(312, 950))).toMatchObject({ steps: 0, build: 0, trainingDays: 312, bestStage: { name: 'Peak' } })
  })

  it('accounts for past breaks and resumes from the current shape with no overnight rebound', () => {
    const data = training(72, 65)
    const rested = pipGrowth(data)
    expect(rested.steps).toBe(55)
    const back = workout(0, { hour: 9 })
    data.sessions.push(back)
    data.sets.push(logged(back, run, { distance_m: 1000 }))
    const result = pipGrowth(data)
    expect(result).toMatchObject({ steps: 56, bestStage: { name: 'Athlete' }, latest: { comeback: true } })
    expect(growthReward(result, back.id)).toContain('Back together')
    expect(habitMoments(buildPipFacts(input(data)))).toContainEqual(expect.objectContaining({ id: 'habit:reunion' }))
  })

  it('recognizes a return to a previous milestone separately from a new one', () => {
    const data = training(34, 17)
    expect(pipGrowth(data).stage.name).toBe('Strider')
    const back = workout(0, { hour: 9 })
    data.sessions.push(back)
    data.sets.push(logged(back, run, { duration_seconds: 600 }))
    const result = pipGrowth(data)
    expect(result.latest).toMatchObject({ advanced: true, regained: true, comeback: true })
    expect(growthReward(result, back.id)).toBe('Pip is back at stage 5 · Pacesetter!')
    expect(habitMoments(buildPipFacts(input(data)))).toContainEqual(expect.objectContaining({ id: 'habit:regained:5' }))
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
