import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { defaultAvatar, hashText, parseAvatar, type AvatarConfig } from '../../lib/avatar'
import { reduceMotion } from '../fx'
import './avatar.css'
import { COLORS, DESIGNS, EXTRAS, EYES, FACE, HAPPY_EYES, RESTING_EYES, SHAPES } from './parts'

export type AvatarMood = 'idle' | 'happy' | 'resting'

interface Props {
  /** The saved avatar; null shows the default for `seed`. */
  config: AvatarConfig | null
  /** The person's user id. */
  seed: string
  /** Width and height in pixels. */
  size: number
  mood?: AvatarMood
  /** Off for a still picture. Below 40px it is always still. */
  animated?: boolean
  /** Read out by screen readers; leave out where the name is already next to it. */
  label?: string
}

/** Below this, movement costs battery without being seen, and fine patterns turn to noise. */
const SMALL = 40

const HOP = [
  { transform: 'none' },
  { transform: 'scale(1.1, .86)', offset: 0.18 },
  { transform: 'translateY(-13%) scale(.95, 1.06)', offset: 0.45 },
  { transform: 'scale(1.06, .93)', offset: 0.72 },
  { transform: 'scale(.985, 1.02)', offset: 0.88 },
  { transform: 'none' },
]

/** A person's avatar: one plain body with eyes that breathes, blinks, glances around and hops when tapped. */
export function Avatar({ config, seed, size, mood = 'idle', animated = true, label }: Props) {
  // useId() has characters that don't belong in url(#...).
  const id = `av${useId().replace(/\W/g, '')}`
  const ref = useRef<HTMLSpanElement>(null)
  /** Taps in the current reaction; 0 when it is over. */
  const [taps, setTaps] = useState(0)
  const small = size < SMALL
  const live = animated && !small

  // Off-screen (or in a hidden tab) nothing moves. Set on the element, so scrolling never re-renders.
  useEffect(() => {
    const element = ref.current
    if (!live || !element) return
    let seen = true
    const update = () => element.toggleAttribute('data-paused', !seen || document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      update()
    })
    observer.observe(element)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [live])

  useEffect(() => {
    if (taps === 0) return
    const timer = setTimeout(() => setTaps(0), 900)
    return () => clearTimeout(timer)
  }, [taps])

  const look = parseAvatar(config) ?? defaultAvatar(seed)
  const shape = SHAPES[look.shape]
  const { d } = shape
  const tone = COLORS[look.color]
  const design = DESIGNS[look.design]
  const extra = EXTRAS[look.extra]
  const shown = taps > 0 ? 'happy' : mood
  const eyes = shown === 'happy' ? HAPPY_EYES() : shown === 'resting' ? RESTING_EYES() : EYES[look.eyes]()
  // Behind the visor the eyes light up; behind glasses they are smaller, to stay inside the frames.
  const ink = look.extra === 'visor' ? '#eaf2ff' : tone.ink
  const eyeScale = look.extra === 'glasses' ? 0.8 : small ? 1.2 : 1

  const hop = () => {
    setTaps((n) => n + 1)
    if (!reduceMotion()) ref.current?.firstElementChild?.animate(HOP, { duration: 620, easing: 'ease-out', composite: 'add' })
  }

  return (
    <span
      ref={ref}
      className={`avatar avatar-${mood} ${live ? 'avatar-live' : ''}`}
      style={{ width: size, height: size, '--phase': `${-(hashText(id + seed) % 20000)}ms`, '--reach': look.extra === 'glasses' ? '3%' : '8%' } as CSSProperties}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      onPointerDown={live ? hop : undefined}
    >
      <span className="avatar-body">
        <svg viewBox="0 0 100 100">
          <defs>
            <linearGradient id={`${id}b`} x1=".2" y1="0" x2=".8" y2="1">
              <stop offset={tone.duo ? 0.34 : 0.1} stopColor={tone.from} />
              <stop offset={tone.duo ? 0.72 : 0.95} stopColor={tone.to} />
            </linearGradient>
            <radialGradient id={`${id}l`} cx=".34" cy=".04" r=".95">
              <stop stopColor="#fff" stopOpacity=".34" />
              <stop offset=".45" stopColor="#fff" stopOpacity="0" />
              <stop offset=".72" stopOpacity="0" />
              <stop offset="1" stopOpacity=".16" />
            </radialGradient>
            <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#fff" stopOpacity=".6" />
              <stop offset=".4" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <clipPath id={`${id}c`}>
              <path d={d} />
            </clipPath>
          </defs>
          <g fill="currentColor" color={tone.trim}>{extra.back?.(shape)}</g>
          <path d={d} fill={`url(#${id}b)`} />
          <g clipPath={`url(#${id}c)`}>
            {!(small && design.fine) && <g fill="currentColor" color={tone.mark}>{design.draw(`${id}p`, d)}</g>}
            <g fill="currentColor" color={tone.trim}>{extra.worn}</g>
            <path d={d} fill={`url(#${id}l)`} />
            <path d={d} fill="none" stroke={`url(#${id}r)`} strokeWidth="2.6" />
          </g>
          <g fill="currentColor" color={tone.trim}>{extra.top?.(shape, id)}</g>
          <g color={tone.ink}>{extra.face}</g>
        </svg>
        {/* The eyes are HTML layers of their own: browsers can move those without redrawing the picture every frame. */}
        <span className="avatar-look">
          <span className="avatar-blink">
            <svg viewBox="0 0 100 100" fill="currentColor" color={ink}>
              <g transform={`translate(${FACE.x} ${FACE.y}) scale(${eyeScale}) translate(${-FACE.x} ${-FACE.y})`}>{eyes}</g>
            </svg>
          </span>
        </span>
      </span>
    </span>
  )
}
