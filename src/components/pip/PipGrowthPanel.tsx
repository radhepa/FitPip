import { useState } from 'react'
import { usePipGesture } from '../../hooks/usePipGesture'
import { countOf } from '../../lib/format'
import { PIP_STAGES, REST_DAYS, TRAINING_DAYS_PER_WEEK, weeksToStage, type PipGrowth } from '../../lib/pip/growth'
import { ChevronIcon, TrophyIcon } from '../icons'
import { Pip } from '../Pip'
import { Sheet } from '../Sheet'

const LINES = {
  Rookie: 'Headband on. Ready when you are.',
  Regular: 'I’ve got a little more spring in my step.',
  Athlete: 'My stance feels solid. Even on leg day.',
  Powerhouse: 'These sleeves used to be loose.',
  Peak: 'Look how far we’ve come together.',
}

const estimate = (remaining: number) => remaining < TRAINING_DAYS_PER_WEEK
  ? 'Under a week'
  : `About ${countOf(weeksToStage(remaining), 'week')}`

/** Previewing another milestone only changes the portrait inside this sheet. */
function StagePreview({ growth }: { growth: PipGrowth }) {
  const [preview, setPreview] = useState<PipGrowth['stage'] | null>(null)
  const { reaction, nonce, play } = usePipGesture()
  const { stage, bestStage, next, remaining, trainingDays } = growth
  const selected = preview ?? stage
  const current = selected === stage
  const buildAt = (item: PipGrowth['stage']) => item === stage ? growth.build : (item.number - 1) / (PIP_STAGES.length - 1)

  return (
    <div className="grid gap-4">
      <div className="card card-hero flex items-center gap-2 p-3">
        <button type="button" className="pip-button w-[47%] shrink-0 cursor-pointer rounded-full" onClick={() => play('flex')} aria-label="Make Pip flex">
          <Pip build={buildAt(selected)} reaction={reaction} reactionId={nonce} size={208} />
        </button>
        <div aria-live="polite" aria-atomic="true">
          <p className="text-xs font-bold text-muted">{current ? 'Your Pip' : 'Preview'} · Stage {selected.number}</p>
          <h3 className="mt-1 font-display text-[clamp(1.2rem,5vw,1.75rem)] leading-tight font-extrabold">{selected.name}</h3>
          <p className="mt-1 text-sm leading-snug">{LINES[selected.name]}</p>
          {!current && (
            <p className="mt-1.5 text-xs font-bold text-muted">
              {selected.start > growth.steps ? estimate(selected.start - growth.steps) : 'Stage reached'}
            </p>
          )}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-bold">Compare stages</p>
        <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Preview Pip’s stages">
          {PIP_STAGES.map(item => (
            <button
              key={item.name}
              type="button"
              aria-pressed={item === selected}
              aria-current={item === stage ? 'step' : undefined}
              aria-label={`Stage ${item.number}, ${item.name}${item === stage ? ', your Pip' : ''}`}
              className="pip-thumbnail flex cursor-pointer flex-col items-center rounded-xl border border-line bg-surface-2 py-1 text-xs font-bold aria-pressed:border-accent aria-pressed:bg-accent/15 aria-pressed:ring-1 aria-pressed:ring-accent"
              onClick={() => setPreview(item === stage ? null : item)}
            >
              <Pip build={buildAt(item)} size={76} />
              {item === stage ? 'Now' : item.number}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-surface-2 p-3.5">
        <p className="font-extrabold">
          {next ? `${estimate(remaining)} to ${next.name}` : 'You’ve reached Peak together!'}
        </p>
        <div className="my-2.5 h-2 overflow-hidden rounded-full bg-line-strong/35" aria-hidden="true">
          <div className="h-full rounded-full" style={{ background: 'var(--grad-accent)', width: `${growth.progress * 100}%` }} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2 text-sm font-bold text-muted">
          <span>{countOf(trainingDays, 'day')} together</span>
          <span className="inline-flex items-center gap-1"><TrophyIcon size="size-4" />Best · {bestStage.name}</span>
        </div>
      </div>

      <div className="space-y-1.5 text-sm text-muted">
        <p>Estimates assume {TRAINING_DAYS_PER_WEEK} training days a week. Each day you finish a workout counts once. Extra days make smaller changes, so there’s room for rest.</p>
        <p>After {REST_DAYS} days off, Pip gradually softens. Your best stage stays on record. Tap the big Pip to see him flex.</p>
      </div>
    </div>
  )
}

export function PipGrowthPanel({ growth }: { growth: PipGrowth }) {
  const [open, setOpen] = useState(false)
  const { stage } = growth
  return (
    <>
      <button
        type="button"
        className="mt-3 -mb-2 flex min-h-11 w-full cursor-pointer items-center gap-2 border-t border-text/10 text-sm font-bold"
        aria-haspopup="dialog"
        aria-label={`Pip’s growth, stage ${stage.number} of ${PIP_STAGES.length}, ${stage.name}`}
        onClick={() => setOpen(true)}
      >
        Pip’s growth
        <span className="mx-auto flex max-w-40 flex-1 gap-1" aria-hidden="true">
          {PIP_STAGES.map(item => (
            <span key={item.name} className="h-1.5 flex-1 overflow-hidden rounded-full bg-text/15">
              <span className="block h-full rounded-full bg-accent" style={{ width: `${item.number <= stage.number ? 100 : item === growth.next ? growth.progress * 100 : 0}%` }} />
            </span>
          ))}
        </span>
        <span className="inline-flex items-center gap-0.5">{stage.name}<ChevronIcon size="size-4" /></span>
      </button>
      <Sheet open={open} title="Pip’s growth" onClose={() => setOpen(false)}>
        <StagePreview growth={growth} />
      </Sheet>
    </>
  )
}
