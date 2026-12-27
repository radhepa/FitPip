import type { CSSProperties } from 'react'
import { CATEGORY_INFO } from '../lib/activity'
import { entryCategories, entryMinutes, entryName, WEEKDAY_NAMES, type PlanEntry } from '../lib/weekPlan'
import type { Exercise } from '../types/db'
import { CategoryIcon, CopyIcon, MoonIcon, PlusIcon } from './icons'

interface Props {
  weekday: number
  entries: PlanEntry[]
  exerciseById: Map<string, Exercise>
  isToday: boolean
  index: number
  onAdd: () => void
  onOpenEntry: (entry: PlanEntry) => void
  onCopy: () => void
}

/** One day of the week: everything planned on it as coloured chips, plus add and copy. */
export function DayCard({ weekday, entries, exerciseById, isToday, index, onAdd, onOpenEntry, onCopy }: Props) {
  const minutes = entries.reduce((total, e) => total + entryMinutes(e, exerciseById), 0)
  const accent = entries.length > 0 ? CATEGORY_INFO[entryCategories(entries[0], exerciseById)[0]].color : undefined

  return (
    <li
      className={`card ${isToday ? 'border-accent/70' : ''}`}
      style={{ '--i': index } as CSSProperties}
      aria-label={WEEKDAY_NAMES[weekday]}
    >
      <div className="py-2.5 pr-3 pl-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2">
              <h3 className="font-display text-lg leading-tight font-extrabold">{WEEKDAY_NAMES[weekday]}</h3>
              {isToday && <span className="pill">Today</span>}
            </div>
            <span className="mt-0.5 flex items-center gap-1 text-[.8125rem] font-semibold text-muted">
              {entries.length === 0 ? <><MoonIcon size="size-3.5" /> Rest day</> : (
                <>
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ background: accent }} />
                  {entries.length} {entries.length === 1 ? 'thing' : 'things'}{minutes > 0 ? ` · ~${minutes} min` : ''}
                </>
              )}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {entries.length > 0 && (
              <button type="button" onClick={onCopy} className="icon-button" aria-label={`Copy ${WEEKDAY_NAMES[weekday]} to other days`}>
                <CopyIcon size="size-4" />
              </button>
            )}
            <button type="button" onClick={onAdd} className="app-button button-sm button-secondary text-accent" aria-label={`Add to ${WEEKDAY_NAMES[weekday]}`}>
              <PlusIcon size="size-4" /> Add
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-2 empty:hidden">
          {entries.map((entry) => {
            const category = entryCategories(entry, exerciseById)[0]
            return (
              <button
                key={entry.item.id}
                type="button"
                onClick={() => onOpenEntry(entry)}
                className="pressable inline-flex min-h-11 max-w-full cursor-pointer items-center gap-1.5 rounded-2xl border px-3 py-1 text-left text-sm font-bold"
                style={{
                  borderColor: `color-mix(in srgb, ${CATEGORY_INFO[category].color} 45%, transparent)`,
                  background: `color-mix(in srgb, ${CATEGORY_INFO[category].color} 14%, transparent)`,
                  color: 'var(--color-text)',
                }}
              >
                <span style={{ color: CATEGORY_INFO[category].color }}>
                  <CategoryIcon category={category} size="size-4" />
                </span>
                <span className="min-w-0 wrap-anywhere">{entryName(entry)}</span>
              </button>
            )
          })}
        </div>
      </div>
    </li>
  )
}
