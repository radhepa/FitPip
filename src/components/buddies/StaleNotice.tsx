import { errorMessage } from '../../data/unwrap'

/** What is on screen is from an earlier load, because the latest one failed. */
export function StaleNotice({ error, onRetry }: { error: Error | null; onRetry: () => void }) {
  if (!error) return null
  return (
    <div role="status" className="card mb-3 flex items-center gap-3 px-4 py-1.5 text-sm text-muted">
      <p className="min-w-0 flex-1">This is what loaded last. {errorMessage(error)}</p>
      <button type="button" className="min-h-11 shrink-0 font-bold text-accent" onClick={onRetry}>Try again</button>
    </div>
  )
}
