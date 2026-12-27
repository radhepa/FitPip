import type { Exercise } from '../types/db'

/** How-to steps, for the exercises that have them. */
export function ExerciseGuide({ exercise }: { exercise: Pick<Exercise, 'instructions'> }) {
  if (exercise.instructions.length === 0) return null

  return (
    <section className="card mb-6 p-4">
      <details>
        <summary className="min-h-11 cursor-pointer py-2 font-extrabold">How to do it</summary>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-muted">
          {exercise.instructions.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </details>
    </section>
  )
}
