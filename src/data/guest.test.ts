import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CATEGORIES, type Exercise } from '../types/db'
import { loadStarterExercises } from './exercises'
import { closeUserDb, setActiveDbForTests } from './local/context'
import { GUEST_USER_ID, seedGuestIfNew } from './guest'
import { FitPipDB, setMeta } from './local/db'

const db = new FitPipDB('test-guest-starters')
beforeEach(async () => { await db.open() })
afterEach(async () => {
  closeUserDb()
  await db.delete()
})

describe('guest starter library', () => {
  it('supports every workout category offline without inventing history or queuing sync', async () => {
    await Promise.all([seedGuestIfNew(db), seedGuestIfNew(db)])
    const exercises = await db.exercises.toArray()
    expect(new Set(exercises.map((e) => e.category))).toEqual(new Set(CATEGORIES))
    expect(new Set(exercises.map((e) => e.name)).size).toBe(exercises.length)
    expect(exercises.every((e) => e.user_id === GUEST_USER_ID)).toBe(true)
    expect(exercises.find((e) => e.name === 'Outdoor Run')?.tracking).toBe('distance')
    expect(exercises.find((e) => e.name === 'Yoga Flow')?.tracking).toBe('time')
    for (const table of [db.pending, db.sessions, db.sets, db.body_weights, db.week_plan_items]) {
      expect(await table.count()).toBe(0)
    }
  })

  it('restores a deleted starter only on request, without overwriting edits', async () => {
    await seedGuestIfNew(db)
    setActiveDbForTests(db, GUEST_USER_ID)
    await db.exercises.delete('guest-run')
    await db.exercises.update('guest-bench', { name: 'My press' })
    await seedGuestIfNew(db)
    expect(await db.exercises.get('guest-run')).toBeUndefined()
    expect(await loadStarterExercises()).toBe(1)
    expect((await db.exercises.get('guest-run'))?.name).toBe('Outdoor Run')
    expect((await db.exercises.get('guest-bench'))?.name).toBe('My press')
    expect(await loadStarterExercises()).toBe(0)
    expect(await db.pending.count()).toBe(0)
  })

  it('upgrades existing guests once, preserving custom exercises, deletions and logs', async () => {
    await setMeta(db, 'guestSeeded', true)
    await setMeta(db, 'guestDemoCleared', true)
    const custom: Exercise = {
      id: 'custom', name: 'OUTDOOR RUN', user_id: GUEST_USER_ID, category: 'cardio', tracking: 'time',
      equipment: 'other', primary_muscles: [], secondary_muscles: [], external_id: null, image_url: null,
      instructions: [], created_at: '', updated_at: '',
    }
    await db.exercises.add(custom)
    await db.body_weights.add({ id: 'w', user_id: GUEST_USER_ID, measured_on: '2026-01-01', weight: 75, unit: 'kg', note: null, created_at: '', updated_at: '' })
    await seedGuestIfNew(db)
    expect(await db.exercises.get('custom')).toEqual(custom)
    expect(await db.exercises.get('guest-run')).toBeUndefined()
    expect(await db.exercises.get('guest-bench')).toBeUndefined()
    expect(await db.exercises.get('guest-flow')).toBeDefined()
    await db.exercises.delete('guest-flow')
    await seedGuestIfNew(db)
    expect(await db.exercises.get('guest-flow')).toBeUndefined()
    expect((await db.body_weights.get('w'))?.weight).toBe(75)
  })
})
