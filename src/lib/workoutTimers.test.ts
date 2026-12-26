import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearWorkoutTimers } from './workoutTimers'

afterEach(() => vi.unstubAllGlobals())

function storage() {
  const saved: Record<string, string> = {
    'fitpip.running.rest:a': 'rest',
    'fitpip.running.countdown:a:flow': 'timer',
    'fitpip.running.stopwatch:a:run': 'watch',
    'fitpip.running.countdown:ab:flow': 'other workout',
    'fitpip.guest': 'true',
  }
  Object.defineProperty(saved, 'removeItem', { value: (key: string) => delete saved[key] })
  vi.stubGlobal('localStorage', saved)
  return saved
}

describe('workout timer cleanup', () => {
  it('clears all timers for one workout without touching other workouts or app settings', () => {
    const saved = storage()
    clearWorkoutTimers('a')
    expect(Object.keys(saved)).toEqual(['fitpip.running.countdown:ab:flow', 'fitpip.guest'])
  })

  it('clears only the removed activity while a workout is open', () => {
    const saved = storage()
    clearWorkoutTimers('a', 'flow')
    expect(saved['fitpip.running.countdown:a:flow']).toBeUndefined()
    expect(saved['fitpip.running.stopwatch:a:run']).toBe('watch')
    expect(saved['fitpip.running.rest:a']).toBe('rest')
  })
})
