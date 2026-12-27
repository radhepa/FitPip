import { isNativeApp } from './native'

const REST_ID = 1
let queue: Promise<void> = Promise.resolve()

/**
 * iPhone app only: a notification for when the rest ends, so it is noticed with the phone locked (the
 * web view is asleep then). Replaces the one already waiting; null just cancels it. Asks for permission
 * the first time; without it the countdown on screen works as before.
 */
export function notifyRestEnd(endsAt: number | null): Promise<void> {
  if (!isNativeApp) return queue
  // One at a time, in order: +15 tapped twice must not leave two alerts, or an old one, waiting.
  queue = queue.then(() => replace(endsAt)).catch(() => {})
  return queue
}

async function replace(endsAt: number | null): Promise<void> {
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  await LocalNotifications.cancel({ notifications: [{ id: REST_ID }] })
  if (endsAt === null) return
  if ((await LocalNotifications.requestPermissions()).display !== 'granted') return
  // Answering the question can take longer than the rest.
  if (endsAt <= Date.now()) return
  await LocalNotifications.schedule({
    notifications: [{ id: REST_ID, title: 'Rest is over', body: 'Time for your next set.', sound: 'default', schedule: { at: new Date(endsAt) } }],
  })
}
