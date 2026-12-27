import { useMemo, useState } from 'react'
import { EXTRA_CATALOG, STARTER_LIFTS, type CatalogEntry } from '../config/catalog'
import { createExercise } from '../data/exercises'
import { errorMessage } from '../data/unwrap'
import { exerciseSubtitle, matchesQuery } from '../lib/exerciseSearch'
import type { Exercise } from '../types/db'

interface Props {
  /** The user's current bank, so an exercise that is already there is reused instead of duplicated. */
  existing: Exercise[]
  onAdded: (exercise: Exercise) => void
}

const CATALOG: CatalogEntry[] = [...STARTER_LIFTS, ...EXTRA_CATALOG]
const MAX_HITS = 30

/** Search FitPip's own exercise list; tapping a result saves it to the user's bank. Works offline. */
export function CatalogSearch({ existing, onAdded }: Props) {
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const inBank = useMemo(() => new Map(existing.map((e) => [e.name.toLowerCase(), e])), [existing])
  const hits = query.trim() ? CATALOG.filter((e) => matchesQuery(e, query)) : []

  async function add(entry: CatalogEntry) {
    const already = inBank.get(entry.name.toLowerCase())
    if (already) return onAdded(already)
    setAdding(true)
    setError(null)
    try {
      onAdded(await createExercise(entry))
    } catch (err) {
      setError(errorMessage(err))
      setAdding(false)
    }
  }

  return (
    <div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Name, muscle or equipment"
        aria-label="Search FitPip's exercises"
        className="mb-3 min-h-12 w-full rounded-xl border border-line bg-bg px-3 outline-none focus:border-accent"
      />

      {error && <p className="mb-3 text-sm text-danger">{error}</p>}
      <p role="status" className="mb-1 text-sm text-muted">
        {!query.trim() ? `${CATALOG.length} exercises to choose from.`
          : hits.length === 0 ? 'No matches. Try fewer words, or make your own.'
          : hits.length > MAX_HITS ? `Showing ${MAX_HITS} of ${hits.length}. Add a word to narrow it down.`
          : null}
      </p>

      <ul className="divide-y divide-line">
        {hits.slice(0, MAX_HITS).map((entry) => (
          <li key={entry.name}>
            <button
              type="button"
              onClick={() => add(entry)}
              disabled={adding}
              className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left disabled:opacity-50"
            >
              <span className="min-w-0">
                <span className="block font-medium">{entry.name}</span>
                <span className="block text-sm text-muted">{exerciseSubtitle(entry)}</span>
              </span>
              <span className="shrink-0 text-sm text-muted">{inBank.has(entry.name.toLowerCase()) ? 'In your bank' : 'Add'}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
