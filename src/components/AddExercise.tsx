import { lazy, Suspense, useState } from 'react'
import { createExercise } from '../data/exercises'
import type { Category, Exercise } from '../types/db'
import { ExerciseForm } from './ExerciseForm'

// The exercise list is big, so it only loads when someone opens this.
const CatalogSearch = lazy(() => import('./CatalogSearch').then((m) => ({ default: m.CatalogSearch })))

interface Props {
  existing: Exercise[]
  onAdded: (exercise: Exercise) => void
  onCancel: () => void
  /** Start the custom form on this kind of activity. */
  defaultCategory?: Category
}

/** Two ways to add an exercise: find one in FitPip's list, or define your own. */
export function AddExercise({ existing, onAdded, onCancel, defaultCategory }: Props) {
  const [mode, setMode] = useState<'find' | 'custom'>(defaultCategory && defaultCategory !== 'strength' ? 'custom' : 'find')

  return (
    <div>
      <div className="segmented mb-4" role="group" aria-label="How to add">
        <button type="button" aria-pressed={mode === 'find'} onClick={() => setMode('find')}>
          Find one
        </button>
        <button type="button" aria-pressed={mode === 'custom'} onClick={() => setMode('custom')}>
          Make my own
        </button>
      </div>
      {mode === 'find' ? (
        <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
          <CatalogSearch existing={existing} onAdded={onAdded} />
        </Suspense>
      ) : (
        <ExerciseForm
          submitLabel="Create"
          defaultCategory={defaultCategory}
          onCancel={onCancel}
          onSubmit={async (input) => onAdded(await createExercise(input))}
        />
      )}
    </div>
  )
}
