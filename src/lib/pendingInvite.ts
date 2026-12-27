import { isInviteCode } from './groups'

// Someone new opens an invite signed out. The code waits here while they sign up, confirm their email,
// sync and finish the welcome steps; RequireOnboarding then brings them back to it.

const KEY = 'fitpip.pending-invite'
const KEEP_MS = 24 * 60 * 60 * 1000

/** Only brought up once per visit, so Back and the tabs work for someone who wants to decide later. */
let shown = false

export function savePendingInvite(code: string, now = Date.now()): void {
  shown = false
  try {
    localStorage.setItem(KEY, JSON.stringify({ code, at: now }))
  } catch {
    // Storage blocked: they can open the link again once signed in.
  }
}

/** The invite to go back to, if there is one from the last day that hasn't been shown on this visit. */
export function pendingInvite(now = Date.now()): string | null {
  if (shown) return null
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { code?: unknown; at?: unknown } | null
    if (typeof saved?.code !== 'string' || typeof saved.at !== 'number' || !isInviteCode(saved.code)) return null
    const age = now - saved.at
    return age >= 0 && age < KEEP_MS ? saved.code : null
  } catch {
    return null
  }
}

export const markInviteShown = () => {
  shown = true
}

export function clearPendingInvite(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // nothing was kept either
  }
}
