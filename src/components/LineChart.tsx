import { useId, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { formatShortDate, formatWeight } from '../lib/format'

export interface ChartPoint {
  /** Timestamp in ms. */
  x: number
  y: number
}

const W = 320
const H = 180
const RIGHT = 12
const TOP = 12
const BOTTOM = 26

/** Small dependency-free line chart. Tap a point to read its value. */
export function LineChart({ points, unit, goal, color = 'var(--color-accent)' }: { points: ChartPoint[]; unit: string; goal?: number | null; color?: string }) {
  const gradientId = useId()
  const [selectedTime, setSelectedTime] = useState<number | null>(null)
  if (points.length === 0) return null

  const xs = points.map((p) => p.x)
  const ys = [...points.map((p) => p.y), ...(goal ? [goal] : [])]
  const xMin = Math.min(...xs)
  const xMax = Math.max(...xs)
  const rawMin = Math.min(...ys)
  const rawMax = Math.max(...ys)
  const pad = rawMax === rawMin ? Math.max(rawMax * 0.1, 1) : (rawMax - rawMin) * 0.15
  const yMin = Math.max(0, rawMin - pad)
  const yMax = rawMax + pad
  // Closely spaced weigh-ins can otherwise give all three ticks the same label.
  const interval = (yMax - yMin) / 2
  const digits = Math.max(0, Math.ceil(-Math.log10(interval)))
  const ticks = [yMin, yMin + interval, yMax].map((value) => ({ value, label: value.toFixed(digits) }))
  const left = Math.max(40, 10 + 7 * Math.max(...ticks.map((tick) => tick.label.length)))

  const sx = (x: number) =>
    xMax === xMin ? (left + W - RIGHT) / 2 : left + ((x - xMin) / (xMax - xMin)) * (W - left - RIGHT)
  const sy = (y: number) => TOP + (1 - (y - yMin) / (yMax - yMin)) * (H - TOP - BOTTOM)

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ')
  const selected = points.findIndex((p) => p.x === selectedTime)
  const index = selected < 0 ? points.length - 1 : selected
  const active = points[index]
  const reading = `${formatShortDate(active.x)} · ${formatWeight(active.y)} ${unit}`

  // On a dense chart, overlapping hit circles would always pick the last point painted.
  function selectNearest(event: MouseEvent<SVGSVGElement>) {
    const transform = event.currentTarget.getScreenCTM()
    if (!transform) return
    const cursor = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse())
    let distance = Infinity
    let nearest = active
    for (const point of points) {
      const d = (sx(point.x) - cursor.x) ** 2 + (sy(point.y) - cursor.y) ** 2
      if (d < distance) {
        nearest = point
        distance = d
      }
    }
    setSelectedTime(nearest.x)
  }

  function step(event: KeyboardEvent<SVGSVGElement>) {
    const last = points.length - 1
    let next = index
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next--
    else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next++
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last
    else return
    event.preventDefault()
    setSelectedTime(points[Math.max(0, Math.min(last, next))].x)
  }

  return (
    <div className="card p-4">
      <p className="mb-1 flex flex-wrap items-center justify-between gap-x-2 text-sm text-muted">
        <span>{formatShortDate(active.x)} · <strong className="font-extrabold text-text">{formatWeight(active.y)} {unit}</strong></span>
        {goal != null && <span className="flex items-center gap-1 text-xs font-bold text-target"><span className="w-4 border-t-2 border-dashed" />Goal {formatWeight(goal)}</span>}
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={points.length > 1 ? 'w-full cursor-pointer select-none' : 'w-full'}
        {...(points.length > 1 ? {
          role: 'slider', tabIndex: 0, 'aria-label': 'Progress chart',
          'aria-valuemin': 1, 'aria-valuemax': points.length, 'aria-valuenow': index + 1, 'aria-valuetext': reading,
          onClick: selectNearest, onKeyDown: step,
        } : { role: 'img', 'aria-label': `Progress chart · ${reading}` })}
      >
        {ticks.map(({ value, label }, i) => (
          <g key={i}>
            <line x1={left} x2={W - RIGHT} y1={sy(value)} y2={sy(value)} stroke="var(--color-line)" strokeWidth="0.5" />
            <text x={left - 6} y={sy(value) + 4} textAnchor="end" fontSize="11" fill="var(--color-muted)">
              {label}
            </text>
          </g>
        ))}
        <text x={xMax === xMin ? sx(xMin) : left} textAnchor={xMax === xMin ? 'middle' : 'start'} y={H - 6} fontSize="11" fill="var(--color-muted)">
          {formatShortDate(xMin)}
        </text>
        {xMax !== xMin && (
          <text x={W - RIGHT} y={H - 6} textAnchor="end" fontSize="11" fill="var(--color-muted)">
            {formatShortDate(xMax)}
          </text>
        )}
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: color, stopOpacity: 0.28 }} />
            <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        {goal != null && <line x1={left} x2={W - RIGHT} y1={sy(goal)} y2={sy(goal)} stroke="var(--color-target)" strokeWidth="1.5" strokeDasharray="5 4" />}
        {points.length > 1 && (
          <path d={`${path} L${sx(points[points.length - 1].x).toFixed(1)},${H - BOTTOM} L${sx(points[0].x).toFixed(1)},${H - BOTTOM} Z`} fill={`url(#${gradientId})`} />
        )}
        <path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) => (
          <circle
            key={i}
            cx={sx(p.x)}
            cy={sy(p.y)}
            r={p === active ? 5 : 3.5}
            fill={p === active ? color : 'var(--color-surface)'}
            stroke={color}
            strokeWidth="2"
          />
        ))}
      </svg>
    </div>
  )
}
