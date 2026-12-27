import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, it, vi } from 'vitest'

const stored = new Map<string, string>()
// Object.keys(localStorage) lists the saved keys in a browser, so the stand-in must too.
vi.stubGlobal('localStorage', new Proxy({}, {
  get: (_, key) => ({
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => void stored.set(k, v),
    removeItem: (k: string) => void stored.delete(k),
  })[key as 'getItem'],
  ownKeys: () => [...stored.keys()],
  getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
}))
vi.stubGlobal('window', new EventTarget())
vi.mock('../lib/supabase', () => ({ supabase: {}, isConfigured: true }))
const { eraseGuestData } = await import('./account')
const { GUEST_USER_ID, dbNameFor, openUserDb } = await import('./local/context')

it('erases a guest’s database and notes, and nothing that belongs to an account', async () => {
  const db = await openUserDb(GUEST_USER_ID)
  await db.sessions.add({ id: 'guest-workout', user_id: GUEST_USER_ID } as never)
  const account = new Dexie(dbNameFor('someone'))
  account.version(1).stores({ sessions: 'id' })
  await account.open()
  account.close()
  for (const key of ['fitpip.guest', 'fitpip.running.rest:guest-workout', 'gym.pending.guest-workout', 'fitpip.running.rest:mine', 'fitpip.appearance']) stored.set(key, 'true')

  await eraseGuestData()
  expect(await Dexie.exists(dbNameFor(GUEST_USER_ID))).toBe(false)
  expect(await Dexie.exists(dbNameFor('someone'))).toBe(true)
  expect([...stored.keys()]).toEqual(['fitpip.running.rest:mine', 'fitpip.appearance'])
})
