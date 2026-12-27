import { useEffect, useRef, useState } from 'react'
import { getUserId, hasDb } from '../data/local/context'
import { forgetServerData, recall, remembering } from '../data/serverCache'
import { DataError, errorMessage } from '../data/unwrap'
import { useAsync } from './useAsync'
import { useAuth } from './useAuth'
import { useSyncStatus } from './useSyncStatus'

// Gym buddies live on the server, not on the device, so unlike everything else they need a connection.

const TIMEOUT_MS = 10_000

/** Runs a server call, failing fast (Supabase retries an expired sign-in for 30 s) and in plain words. */
async function reach<T>(call: () => Promise<T>): Promise<T> {
  if (navigator.onLine === false) throw new Error("You're offline. Gym buddies needs a connection.")
  let timer: ReturnType<typeof setTimeout> | undefined
  const giveUp = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Can't reach the server. Check your connection and try again.")), TIMEOUT_MS)
  })
  try {
    return await Promise.race([call(), giveUp])
  } catch (e) {
    // The group functions raise everything as P0001, so a missing sign-in is told apart by its words.
    if (e instanceof DataError && (e.code === '42501' || e.code?.startsWith('PGRST30') || /^sign in to/i.test(e.message))) throw new Error('Your sign-in expired. Sign in again to see your buddies.')
    if (e instanceof Error && /failed to fetch|networkerror|load failed/i.test(e.message)) throw new Error("Can't reach the server. Check your connection and try again.")
    throw e
  } finally {
    clearTimeout(timer)
  }
}

/** The server understood and said no (invite gone, group gone), so trying again won't help. */
export const isRefusal = (error: unknown): boolean => error instanceof DataError && (error.code === 'P0001' || error.code === '22P02')

/**
 * Loads something from the server. Reads it again when the app comes back to the front or online, when a
 * sync has sent waiting changes (my workout counts then), and every `pollMs` if given.
 */
export function useServerData<T>(key: string, load: () => Promise<T>, pollMs = 0) {
  const { session } = useAuth()
  const id = `${session?.user.id}:${key}`
  const unsent = useSyncStatus().pending > 0
  const running = useRef(0)
  const { data, setData, error, loading, reload } = useAsync(async () => {
    running.current += 1
    const remember = remembering(id)
    try {
      const result = await reach(load)
      remember(result)
      return result
    } catch (e) {
      if (isRefusal(e)) forgetServerData()
      throw e
    } finally {
      running.current -= 1
    }
  }, [id, unsent])

  // No longer allowed to see it, so it must not come back offline either.
  useEffect(() => {
    if (isRefusal(error)) setData(null)
  }, [error, setData])

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible' && navigator.onLine !== false && running.current === 0) reload()
    }
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('online', refresh)
    const timer = pollMs > 0 ? setInterval(refresh, pollMs) : undefined
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('online', refresh)
      clearInterval(timer)
    }
  }, [reload, pollMs])

  const shown = data ?? recall<T>(id) ?? null
  return { data: shown, error, loading: loading && shown === null, reload }
}

/** Runs one change on the server at a time and keeps its error to show next to the button. */
export function useServerAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /**
   * Resolves true when it worked. An action that goes on after its server call must check `live()` first:
   * the answer can arrive after we gave up on it, or when someone else has signed in.
   */
  async function run(action: (live: () => boolean) => Promise<unknown>): Promise<boolean> {
    const account = getUserId()
    let over = false
    setBusy(true)
    setError(null)
    try {
      await reach(() => action(() => !over && hasDb() && getUserId() === account))
      return true
    } catch (e) {
      setError(errorMessage(e))
      return false
    } finally {
      over = true
      setBusy(false)
    }
  }
  return { busy, error, run }
}
