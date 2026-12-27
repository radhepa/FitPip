import { beforeEach, expect, it, vi } from 'vitest'

const plugin = vi.hoisted(() => ({
  log: [] as string[],
  allowed: 'granted',
  cancel: vi.fn(async () => { plugin.log.push('cancel') }),
  requestPermissions: vi.fn(async () => ({ display: plugin.allowed })),
  schedule: vi.fn(async (o: { notifications: { id: number; schedule: { at: Date } }[] }) => { plugin.log.push(`at ${o.notifications[0].schedule.at.getTime()}`) }),
}))
vi.mock('./native', () => ({ isNativeApp: true }))
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: plugin }))
const { notifyRestEnd } = await import('./restAlert')

beforeEach(() => { plugin.log = []; plugin.allowed = 'granted' })

it('keeps only the newest rest end, even when taps come faster than the phone answers', async () => {
  const end = Date.now() + 60_000
  void notifyRestEnd(end)
  void notifyRestEnd(end + 15_000)
  await notifyRestEnd(end + 30_000)
  expect(plugin.log).toEqual(['cancel', `at ${end}`, 'cancel', `at ${end + 15_000}`, 'cancel', `at ${end + 30_000}`])
  await notifyRestEnd(null)
  expect(plugin.log.at(-1)).toBe('cancel')
})

it('stays quiet without permission, for a rest already over, and after a failure', async () => {
  plugin.allowed = 'denied'
  await notifyRestEnd(Date.now() + 60_000)
  plugin.allowed = 'granted'
  await notifyRestEnd(Date.now() - 1)
  expect(plugin.log).toEqual(['cancel', 'cancel'])
  plugin.cancel.mockRejectedValueOnce(new Error('no plugin'))
  await expect(notifyRestEnd(Date.now() + 60_000)).resolves.toBeUndefined()
  await notifyRestEnd(Date.now() + 60_000)
  expect(plugin.log).toHaveLength(4)
})
