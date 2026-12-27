import { notifyRestEnd } from './restAlert'

export const TIMER_PREFIX = 'fitpip.running.'

/** Forget only this workout's timers, or just one activity when removed from the plan. */
export function clearWorkoutTimers(sessionId: string, exerciseId?: string): void {
  try {
    if (exerciseId !== undefined) {
      localStorage.removeItem(`${TIMER_PREFIX}countdown:${sessionId}:${exerciseId}`)
      localStorage.removeItem(`${TIMER_PREFIX}stopwatch:${sessionId}:${exerciseId}`)
      return
    }
    const rest = `${TIMER_PREFIX}rest:${sessionId}`
    const countdown = `${TIMER_PREFIX}countdown:${sessionId}:`
    const stopwatch = `${TIMER_PREFIX}stopwatch:${sessionId}:`
    for (const key of Object.keys(localStorage)) {
      if (key === rest) void notifyRestEnd(null)
      if (key === rest || key.startsWith(countdown) || key.startsWith(stopwatch)) localStorage.removeItem(key)
    }
  } catch {
    // Storage may be unavailable. A successful workout save must still succeed.
  }
}
