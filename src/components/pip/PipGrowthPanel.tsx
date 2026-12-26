import { useState } from 'react'
import { usePipGesture } from '../../hooks/usePipGesture'
import { countOf } from '../../lib/format'
import { PIP_STAGES, REST_DAYS, TRAINING_DAYS_PER_WEEK, weeksToStage, type PipGrowth } from '../../lib/pip/growth'
import { ChevronIcon, TrophyIcon } from '../icons'
import { Pip } from '../Pip'
import { Sheet } from '../Sheet'

const total = PIP_STAGES.length
const milestones = PIP_STAGES.filter(s => s.number === 1 || s.number % 5 === 0)
const estimate = (remaining: number) => remaining < TRAINING_DAYS_PER_WEEK
  ? 'Under a week'
  : `About ${countOf(weeksToStage(remaining), 'week')}`

/** Only the portrait changes during a preview. Keep the user's actual stage and progress in view. */
function StagePreview({ growth }: { growth: PipGrowth }) {
  const [preview, setPreview] = useState<number | null>(null)
  const { reaction, nonce, play } = usePipGesture()
  const { stage, bestStage, next, remaining, trainingDays } = growth
  const selected = preview === null ? stage : PIP_STAGES[preview - 1]
  const current = selected === stage
  const choose = (number: number) => setPreview(number === stage.number ? null : number)
  const buildAt = (item: PipGrowth['stage']) => item === stage ? growth.build : item.build

  return (
    <div className="grid gap-3">
      <div className="card card-hero flex min-h-39 items-center gap-2 p-3">
        <button type="button" className="pip-button w-[46%] shrink-0 cursor-pointer rounded-full" onClick={() => play('flex')} aria-label="Make Pip flex">
          <Pip build={buildAt(selected)} reaction={reaction} reactionId={nonce} size={204} />
        </button>
        <div aria-live="polite" aria-atomic="true">
          <p className="text-xs font-bold text-muted">{current ? 'Your Pip' : 'Preview'} · {selected.number} of {total}</p>
          <h3 className="mt-1 font-display text-[clamp(1.2rem,5vw,1.75rem)] leading-tight font-extrabold">{selected.name}</h3>
          <p className="mt-1 text-sm leading-snug">{selected.line}</p>
          {!current && (
            <p className="mt-1.5 text-xs font-bold text-muted">
              {selected.number <= bestStage.number ? 'Stage reached' : estimate(selected.start - growth.steps)}
            </p>
          )}
        </div>
      </div>

      <div role="group" aria-label="Compare stages">
        <div className="flex min-h-11 items-center justify-between gap-2 text-sm font-bold">
          <span>Compare stages</span>
          <button type="button" className="text-link disabled:text-muted" disabled={current} onClick={() => setPreview(null)}>
            {current ? 'Your Pip' : 'Back to Pip'} · {stage.number}
          </button>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {milestones.map(item => (
            <button
              key={item.number}
              type="button"
              aria-pressed={item === selected}
              aria-current={item === stage ? 'step' : undefined}
              aria-label={`Stage ${item.number}, ${item.name}${item === stage ? ', your Pip' : ''}`}
              className="pip-thumbnail flex cursor-pointer flex-col items-center rounded-xl border border-line bg-surface-2 py-1 text-xs font-bold aria-pressed:border-accent aria-pressed:bg-accent/15 aria-pressed:ring-1 aria-pressed:ring-accent"
              onClick={() => choose(item.number)}
            >
              <Pip build={buildAt(item)} size={62} />
              {item.number}
            </button>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-3">
          <button type="button" className="icon-button disabled:opacity-35" aria-label="Previous stage" disabled={selected.number === 1} onClick={() => choose(selected.number - 1)}>
            <ChevronIcon size="size-5 rotate-180" />
          </button>
          <input
            type="range" min={1} max={total} step={1} value={selected.number}
            className="h-11 min-w-0 flex-1 cursor-pointer accent-accent"
            aria-label="Preview stage"
            aria-valuetext={`Stage ${selected.number} of ${total}, ${selected.name}`}
            onChange={event => choose(event.currentTarget.valueAsNumber)}
          />
          <button type="button" className="icon-button disabled:opacity-35" aria-label="Next stage" disabled={selected.number === total} onClick={() => choose(selected.number + 1)}>
            <ChevronIcon size="size-5" />
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-surface-2 p-3.5">
        <p className="text-sm font-bold text-muted">Your Pip · Stage {stage.number} · {stage.name}</p>
        <p className="mt-0.5 font-extrabold">
          {next ? `${estimate(remaining)} to ${next.name}` : 'You’ve reached Peak together!'}
        </p>
        <div className="my-2.5 h-2 overflow-hidden rounded-full bg-line-strong/35" role="progressbar" aria-label={next ? `Progress to ${next.name}` : 'Peak reached'} aria-valuenow={Math.floor(growth.progress * 100)}>
          <div className="h-full rounded-full" style={{ background: 'var(--grad-accent)', width: `${growth.progress * 100}%` }} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2 text-sm font-bold text-muted">
          <span>{countOf(trainingDays, 'training day')}</span>
          <span className="inline-flex items-center gap-1"><TrophyIcon size="size-4" />Best · {bestStage.name}</span>
        </div>
      </div>

      <div className="space-y-1.5 text-sm text-muted">
        <p>At {TRAINING_DAYS_PER_WEEK} training days a week, Peak takes about two years. Each day counts once. Extra days make smaller changes.</p>
        <p>After {REST_DAYS} days off, Pip gradually softens. Your best stage stays on record. Tap the big Pip to see him flex.</p>
      </div>
    </div>
  )
}

export function PipGrowthPanel({ growth, loading }: { growth?: PipGrowth; loading: boolean }) {
  // Keep an open sheet mounted while a date change or sync briefly clears the deferred facts.
  const [opened, setOpened] = useState<PipGrowth | null>(null)
  const shown = growth ?? opened
  if (!shown) return loading ? <div aria-hidden="true" className="h-12" /> : null
  const { stage } = shown
  return (
    <>
      <button
        type="button"
        className="mt-3 -mb-2 flex min-h-11 w-full cursor-pointer items-center gap-2 border-t border-text/10 text-sm font-bold"
        aria-haspopup="dialog"
        aria-label={`Pip’s growth, stage ${stage.number} of ${total}, ${stage.name}`}
        onClick={() => setOpened(shown)}
      >
        Pip’s growth
        <span className="mx-auto h-1.5 max-w-40 flex-1 overflow-hidden rounded-full bg-text/15" aria-hidden="true">
          <span className="block h-full rounded-full bg-accent" style={{ width: `${shown.build * 100}%` }} />
        </span>
        <span className="inline-flex items-center gap-0.5">Stage {stage.number}/{total}<ChevronIcon size="size-4" /></span>
      </button>
      <Sheet open={opened !== null} title="Pip’s growth" onClose={() => setOpened(null)}>
        <StagePreview growth={shown} />
      </Sheet>
    </>
  )
}
