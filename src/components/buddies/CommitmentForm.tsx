import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { saveCommitment } from '../../data/groups'
import { useServerAction } from '../../hooks/useServerData'
import { LIMITS } from '../../lib/groups'
import { WEEK_ORDER, WEEKDAY_NAMES, WEEKDAY_SHORT } from '../../lib/weekPlan'
import { PUNISHMENT_KINDS, type PunishmentKind, type ScheduleDay } from '../../types/groups'
import { Button } from '../Button'

/** Ideas stay harmless: nothing physical, risky, embarrassing in public or about food (App Review guideline 1.4.5). */
const KINDS: Record<PunishmentKind, { label: string; ideas: string[] }> = {
  dare: { label: 'Dare', ideas: ['Wear odd socks to the gym', 'Send the group a voice note singing', 'Let the group pick my next playlist'] },
  favor: { label: 'Special favor', ideas: ['Bring everyone a coffee', 'Wipe down everyone’s bench', 'Plan our next workout'] },
  custom: { label: 'Write your own', ideas: [] },
}

interface Props {
  groupId: string
  schedule: ScheduleDay[]
  kind: PunishmentKind | null
  punishment: string
  submitLabel: string
  onSaved: () => void
}

/** My training days and what I owe when I miss one. Both are required. */
export function CommitmentForm({ groupId, schedule, kind: savedKind, punishment, submitLabel, onSaved }: Props) {
  const [days, setDays] = useState(() => new Set(schedule.map((d) => d.weekday)))
  const [labels, setLabels] = useState<Record<number, string>>(() => Object.fromEntries(schedule.map((d) => [d.weekday, d.label ?? ''])))
  const [kind, setKind] = useState(savedKind)
  const [text, setText] = useState(punishment)
  const { busy, error, run } = useServerAction()
  const missing = days.size === 0 ? 'Pick at least one training day.' : !kind ? 'Choose a kind of punishment.' : !text.trim() ? 'Write down what you’ll do if you miss a day.' : null

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (missing || !kind) return
    const posted = WEEK_ORDER.filter((d) => days.has(d)).map((weekday) => ({ weekday, label: labels[weekday]?.trim() || null }))
    if (await run(() => saveCommitment(groupId, posted, kind, text.trim()))) onSaved()
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-6">
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 font-display text-lg font-extrabold">Which days do you train?</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEK_ORDER.map((d) => (
            <button
              key={d}
              type="button"
              className="filter-chip !min-h-11 justify-center !px-0"
              aria-pressed={days.has(d)}
              aria-label={WEEKDAY_NAMES[d]}
              onClick={() => setDays((prev) => { const next = new Set(prev); if (!next.delete(d)) next.add(d); return next })}
            >
              {WEEKDAY_SHORT[d].slice(0, 2)}
            </button>
          ))}
        </div>
        {days.size > 0 && (
          <div className="mt-3 grid grid-cols-1 gap-2">
            {WEEK_ORDER.filter((d) => days.has(d)).map((d) => (
              <label key={d} className="flex items-center gap-3">
                <span className="w-10 shrink-0 text-sm font-bold">{WEEKDAY_SHORT[d]}</span>
                <input
                  className="field !min-h-11"
                  value={labels[d] ?? ''}
                  maxLength={LIMITS.label}
                  placeholder="What for? (optional)"
                  aria-label={`${WEEKDAY_NAMES[d]}: what for? Optional.`}
                  onChange={(e) => setLabels({ ...labels, [d]: e.target.value })}
                />
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 font-display text-lg font-extrabold">If you miss one without a good reason…</legend>
        <div className="flex flex-wrap gap-2">
          {PUNISHMENT_KINDS.map((k) => (
            <button key={k} type="button" className="filter-chip !min-h-11" aria-pressed={kind === k} onClick={() => setKind(k)}>{KINDS[k].label}</button>
          ))}
        </div>
        {kind && KINDS[kind].ideas.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Ideas">
            {KINDS[kind].ideas.map((idea) => (
              <button key={idea} type="button" className="filter-chip !min-h-11 text-left" aria-pressed={text === idea} onClick={() => setText(idea)}>{idea}</button>
            ))}
          </div>
        )}
        <label className="mt-3 block">
          <span className="section-label">What you’ll do</span>
          <textarea className="note-field" rows={2} value={text} maxLength={LIMITS.punishment} placeholder="Something harmless you’ll really do" onChange={(e) => setText(e.target.value)} />
        </label>
        <p className="mt-2 text-sm text-muted">Nothing risky, unkind or against the <Link to="/rules" className="font-semibold text-accent underline">community rules</Link>. Nobody can make you do it.</p>
      </fieldset>

      <div>
        <Button type="submit" variant="primary" block disabled={busy || missing !== null}>{busy ? 'Saving…' : submitLabel}</Button>
        <p className="mt-2 text-center text-sm text-muted" role="status">{missing ?? 'This counts from tomorrow.'}</p>
        {error && <p role="alert" className="mt-1 text-center text-sm text-danger">{error}</p>}
      </div>
    </form>
  )
}
