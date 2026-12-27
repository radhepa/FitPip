import { useState } from 'react'
import { usePendingEdit } from '../hooks/usePendingEdit'
import { Button } from './Button'
import { ElapsedClock } from './ElapsedClock'
import { countOf, formatClock, formatTime } from '../lib/format'
import { CheckIcon, PencilIcon } from './icons'
import { ProgressRing } from './ProgressRing'

interface Props {
  name: string
  /** Null while the workout is being set up: no clock runs until it begins. */
  startedAt: string | null
  /** Set when a finished workout is being edited: its recorded time is shown (it only changes through onEditTime). */
  endedAt?: string | null
  /** Sets done out of the sets planned (null when nothing has a target). */
  progress: { done: number; target: number } | null
  onRename: (name: string) => void | Promise<void>
  onFinish: () => void
  finishing: boolean
  /** Editing a finished workout: leaves the edit screen (nothing is "finished" again). */
  onDone?: () => void
  /** Opens the sheet that corrects when it started (and finished). */
  onEditTime?: () => void
}

/** The workout's hero card: its name, the big clock, how far through the plan you are, and Finish. */
export function WorkoutHeader({ name, startedAt, endedAt = null, progress, onRename, onFinish, finishing, onDone, onEditTime }: Props) {
  const editing = endedAt !== null && startedAt !== null
  // Null until something is typed, so the saved name shows (and a rename from elsewhere is never undone).
  const [draft, setDraft] = useState<string | null>(null)
  const rename = () => {
    if (draft === null) return undefined
    const next = draft.trim()
    if (next === name) {
      setDraft(null)
      return undefined
    }
    // Keep showing what was typed until the save lands, then follow the saved name again.
    return Promise.resolve(onRename(next)).then(() => setDraft((current) => (current === draft ? null : current)))
  }
  // Finish can come before the name field loses focus (iPhone): it saves the typed name first.
  usePendingEdit(rename)

  return (
    <header className="card card-hero mb-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 pt-2 pb-3">
      <input
        value={draft ?? name}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => void rename()}
        placeholder="Name this workout"
        maxLength={80}
        aria-label="Workout name"
        className="min-h-11 w-full rounded-lg bg-transparent font-display text-[1.4rem] leading-tight font-extrabold text-ellipsis placeholder:text-muted focus:text-clip"
      />
      <div className="col-start-1 min-w-0 [container-type:inline-size]">
        <p
          className={`font-display text-[min(3.5rem,23cqi)] leading-none font-extrabold ${startedAt && !editing ? 'gradient-text' : 'text-muted'}`}
          aria-label={editing ? 'Recorded time' : undefined}
        >
          {editing ? formatClock(new Date(endedAt).getTime() - new Date(startedAt).getTime())
            : startedAt ? <ElapsedClock startedAt={startedAt} /> : '0:00'}
        </p>
      </div>
      {progress && progress.target > 0 && (
        <div className="col-start-2 row-start-1 row-end-3 grid pt-2">
          <ProgressRing value={progress.done / progress.target} size={72} stroke={7} label={`${progress.done} of ${countOf(progress.target, 'set')}`}>
            <span className="text-sm leading-tight font-extrabold">
              {progress.done}
              <span className="text-muted">/{progress.target}</span>
            </span>
          </ProgressRing>
        </div>
      )}
      {startedAt ? (
        <div className="col-span-full mt-3 flex items-center justify-between gap-2 border-t border-current/10 pt-2">
          <TimeLink
            onClick={onEditTime}
            time={editing ? `${formatTime(startedAt)} to ${formatTime(endedAt)}` : `Started ${formatTime(startedAt)}`}
            label={editing ? 'Change time' : 'Change'}
          />
          <Button variant={editing ? 'primary' : 'secondary'} size="sm" className="shrink-0 px-2.5" onClick={editing ? onDone : onFinish} disabled={finishing}>
            <CheckIcon size="size-4" /> {editing ? 'Done editing' : finishing ? 'Finishing…' : 'Finish workout'}
          </Button>
        </div>
      ) : (
        <p className="col-span-full mt-2 text-sm font-semibold text-muted">The clock starts when you begin.</p>
      )}
    </header>
  )
}

/** The small "change time" line under the clock (just text when there is nothing to open). */
function TimeLink({ onClick, time, label }: { onClick?: () => void; time: string; label: string }) {
  if (!onClick) return <p className="text-sm font-semibold text-muted">{time}</p>
  return (
    <button type="button" onClick={onClick} className="flex min-h-11 flex-col justify-center gap-0.5 text-left text-[.8125rem] leading-tight font-semibold text-muted">
      {time}
      <span className="flex items-center gap-1 font-bold text-accent"><PencilIcon size="size-3.5" /> {label}</span>
    </button>
  )
}
