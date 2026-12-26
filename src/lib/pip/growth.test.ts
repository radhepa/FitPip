import { describe, expect, it } from 'vitest'
import { buildPipFacts } from './facts'
import { NOW, bench, input, logged, run, weighIn, workout } from './fixtures.test-utils'
import { growthReward, pipGrowth } from './growth'
import { habitMoments } from './moments/habit'

function training(count: number, daysOff = 0) {
  const sessions = Array.from({ length: count }, (_, i) => workout(i * 2 + daysOff, { hour: 8 }))
  return { sessions, sets: sessions.map(s => logged(s, bench, { reps: 8 })), now: NOW }
}

describe('Pip grows with training history', () => {
  it('starts at Rookie and changes a little on every training day until Peak', () => {
    const history = Array.from({ length: 53 }, (_, i) => pipGrowth(training(i)))
    expect(history[0]).toMatchObject({ build: 0, steps: 0, remaining: 5, latest: null, stage: { name: 'Rookie' } })
    expect(history[1]).toMatchObject({ progress: 0.2, remaining: 4, build: 0.05 })
    expect(history[5]).toMatchObject({ progress: 0, build: 0.25, stage: { name: 'Regular' } })
    expect(history[15]).toMatchObject({ build: 0.5, stage: { name: 'Athlete' } })
    expect(history[30]).toMatchObject({ build: 0.75, stage: { name: 'Powerhouse' } })
    expect(history[50]).toMatchObject({ build: 1, next: null, remaining: 0, progress: 1, stage: { name: 'Peak' } })
    for (let i = 1; i <= 50; i++) {
      const change = history[i].build - history[i - 1].build
      expect(change).toBeGreaterThan(0)
      expect(change).toBeLessThanOrEqual(0.051)
    }
    expect(history[52]).toMatchObject({ build: 1, steps: 50, trainingDays: 52, latest: { advanced: false } })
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
    const data = training(5)
    const first = data.sessions[0]
    const later = workout(0, { hour: 10 })
    data.sessions.unshift(later)
    data.sets.push(logged(later, run, { duration_seconds: 90 }), logged(first, bench, { reps: 10 }))
    const result = pipGrowth(data)
    expect(result.steps).toBe(5)
    expect(growthReward(result, first.id)).toContain('Regular')
    expect(growthReward(result, later.id)).toBeNull()
    expect(pipGrowth({ ...data, sessions: data.sessions.reverse() })).toEqual(result)
    expect(habitMoments(buildPipFacts(input(data)))).toContainEqual(expect.objectContaining({ id: 'habit:growth:2', mood: 'flex' }))
  })

  it('gives two weeks off and then takes a small step back every three days, preserving the best stage', () => {
    for (const age of [1, 7, 14, 16]) expect(pipGrowth(training(50, age)).build).toBe(1)
    expect(pipGrowth(training(50, 17))).toMatchObject({ steps: 49, remaining: 1, stage: { name: 'Powerhouse' } })
    expect(pipGrowth(training(50, 20)).steps).toBe(48)
    expect(pipGrowth(training(50, 365))).toMatchObject({ steps: 0, build: 0, trainingDays: 50, bestStage: { name: 'Peak' } })
  })

  it('accounts for past breaks and resumes from the current shape with no overnight rebound', () => {
    const data = training(30, 65)
    const rested = pipGrowth(data)
    expect(rested.steps).toBe(13)
    const back = workout(0, { hour: 9 })
    data.sessions.push(back)
    data.sets.push(logged(back, run, { distance_m: 1000 }))
    const result = pipGrowth(data)
    expect(result).toMatchObject({ steps: 14, bestStage: { name: 'Powerhouse' }, latest: { comeback: true } })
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
