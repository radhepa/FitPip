import { useState } from 'react'
import { useToday } from '../hooks/useToday'
import { dateMs, MAX_SCALE_WEIGHT, MIN_SCALE_WEIGHT, parseScaleWeight, type WeighIn } from '../lib/bodyWeight'
import { formatDate } from '../lib/format'
import type { WeightUnit } from '../types/db'
import { BathroomScale } from './BathroomScale'
import { Button } from './Button'
import { buzz, selectAll } from './fx'
import { CheckIcon } from './icons'
import { RepeatButton } from './RepeatButton'
import { WeightRuler } from './WeightRuler'

interface Props {
  unit: WeightUnit
  /** Where the dial starts (the last weigh-in, or a typical weight). */
  startWeight: number
  weighIns: WeighIn[]
  onSave: (date: string, weight: number) => Promise<void>
}

const round1 = (n: number) => Math.round(n * 10) / 10

/** The scale: dial or type a weight, pick the day, and step on. */
export function WeighInPanel({ unit, startWeight, weighIns, onSave }: Props) {
  const today = useToday()
  // The day follows the calendar (the app may be left open overnight) unless an earlier day was picked.
  const [picked, setPicked] = useState<string | null>(null)
  const date = picked !== null && picked < today ? picked : today
  const existing = weighIns.find((entry) => entry.date === date)
  const [draft, setDraft] = useState<string | null>(null)
  const text = draft ?? (existing?.weight ?? startWeight).toFixed(1)
  const reading = parseScaleWeight(text)
  // Keep the ruler usable while typing, but never submit a fallback reading.
  const weight = reading ?? Math.min(MAX_SCALE_WEIGHT, Math.max(MIN_SCALE_WEIGHT, existing?.weight ?? startWeight))
  const [savedDate, setSavedDate] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [steps, setSteps] = useState(0)
  const [error, setError] = useState<string | null>(null)

  function edit(next: string) {
    setDraft(next)
    setSavedDate(null)
    setError(null)
  }

  const nudge = (delta: number) => {
    buzz(6)
    edit(Math.min(MAX_SCALE_WEIGHT, Math.max(MIN_SCALE_WEIGHT, round1(weight + delta))).toFixed(1))
  }

  async function save() {
    if (reading === null || busy) return
    setBusy(true)
    setError(null)
    try {
      await onSave(date, reading)
      setDraft(null)
      setSavedDate(date)
      setSteps((s) => s + 1)
      buzz([30, 40, 30])
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card card-hero @container p-4">
      <fieldset disabled={busy} className="min-w-0">
        <BathroomScale weight={weight} unit={unit} stepKey={steps} />

        <div className="mt-3 grid grid-cols-4 place-items-center gap-2 @[19rem]:grid-cols-[auto_auto_1fr_auto_auto]">
          <RepeatButton className="icon-button" onStep={() => nudge(-1)} aria-label={`1 ${unit} less`}>−1</RepeatButton>
          <RepeatButton className="icon-button" onStep={() => nudge(-0.1)} aria-label={`0.1 ${unit} less`}>−.1</RepeatButton>
          <input
            inputMode="decimal"
            value={text}
            onFocus={selectAll}
            onChange={(e) => edit(e.target.value)}
            onBlur={() => { if (reading !== null && draft !== null) setDraft(reading.toFixed(1)) }}
            aria-invalid={reading === null}
            aria-describedby={reading === null ? 'weight-error' : undefined}
            aria-label={`Weight in ${unit}`}
            className="col-span-4 row-start-1 min-w-0 w-full max-w-36 @[19rem]:col-span-1 @[19rem]:col-start-3 rounded-2xl border border-line bg-bg py-1 text-center font-display text-3xl font-extrabold outline-none focus:border-accent"
          />
          <RepeatButton className="icon-button" onStep={() => nudge(0.1)} aria-label={`0.1 ${unit} more`}>+.1</RepeatButton>
          <RepeatButton className="icon-button" onStep={() => nudge(1)} aria-label={`1 ${unit} more`}>+1</RepeatButton>
        </div>

        {reading === null && (
          <p id="weight-error" role="alert" className="mt-2 text-center text-sm text-danger">Enter a weight from 20 to 1,999.9 {unit}.</p>
        )}
        <div className="mt-3">
          <WeightRuler key={date} value={weight} min={MIN_SCALE_WEIGHT} max={MAX_SCALE_WEIGHT} unit={unit} onChange={(v) => edit(v.toFixed(1))} />
          <p className="mt-1 text-center text-xs font-semibold text-muted">Drag or flick the ruler, hold a button, or type</p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => {
              const next = e.target.value
              if (!next || next > today || next === date) return
              setPicked(next === today ? null : next)
              // Preserve a typed reading when backdating a new entry. Load saved days for editing.
              setDraft(weighIns.some((entry) => entry.date === next) ? null : draft)
              setSavedDate(null)
              setError(null)
            }}
            aria-label="Day of the weigh-in"
            className="field !min-h-14 min-w-0 flex-[1_1_10rem]"
          />
          <Button variant="primary" className="!min-h-14 flex-[1_1_8rem] whitespace-nowrap" disabled={busy || reading === null} onClick={save}>
            <CheckIcon /> {busy ? 'Saving…' : existing ? 'Update' : 'Step on'}
          </Button>
        </div>
      </fieldset>
      <p role="status" className="text-center text-sm font-semibold text-accent">
        {savedDate === date && existing && <span className="mt-2 block">Saved {existing.weight.toFixed(1)} {unit} for {formatDate(dateMs(date))}</span>}
      </p>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </section>
  )
}
