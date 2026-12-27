// Deciding what Pip says. At launch he opens with the most fitting thing he knows about you; a tap
// mixes your own moments with everyday lines from the bank that suits the day. Nothing repeats too
// soon: personal moments have a cooldown, and every bank of lines is dealt like a shuffled deck.
import type { PipMood } from '../../components/pip/types'
import { drawKey, drawLine } from '../pipDeck'
import type { PipFacts } from './facts'
import { isFresh, remember, type PipMemory } from './memory'
import { POOL_BY_KEY, poolKeys, poolWeights } from './pools'
import type { PipMoment } from './types'

/** Something Pip says, with the gesture he makes while saying it. */
export interface Said {
  /** The personal moment's id, or the bank an everyday line came from. */
  id: string
  text: string
  mood: PipMood | null
  personal: boolean
}

export interface VoiceContext {
  facts: PipFacts | null
  moments: readonly PipMoment[]
  /** The page's own pose ('sleep' on a rest day). */
  base: PipMood
  now: Date
}

export interface Draw {
  said: Said
  memory: PipMemory
}

type Random = () => number

/** How often a tap brings up one of your own moments rather than an everyday line. */
export const PERSONAL_SHARE = 0.6

function weightedPick<T>(items: readonly T[], weight: (item: T) => number, random: Random): T {
  const total = items.reduce((sum, item) => sum + weight(item), 0)
  let point = random() * total
  for (const item of items) {
    point -= weight(item)
    if (point <= 0) return item
  }
  return items[items.length - 1]
}

/** Says a personal moment and remembers it. */
function sayMoment(m: PipMoment, memory: PipMemory, now: Date): Draw {
  return { said: { id: m.id, text: m.text, mood: m.mood, personal: true }, memory: remember(memory, m, now) }
}

/** A line from one bank, advancing that bank's deck. */
export function drawFromPool(key: string, memory: PipMemory, random: Random): Draw {
  const pool = POOL_BY_KEY.get(key)
  if (!pool) throw new Error(`No bank of lines called ${key}`)
  const { index, deck } = drawLine(memory.decks[key] ?? null, pool.lines.length, random)
  return {
    said: { id: key, text: pool.lines[index], mood: pool.mood, personal: false },
    memory: { ...memory, decks: { ...memory.decks, [key]: deck } },
  }
}

/** An everyday line from whichever bank is next in today's deck of banks. */
export function drawGeneric(ctx: VoiceContext, memory: PipMemory, random: Random): Draw {
  const { key, deck } = drawKey(memory.pools, poolKeys(poolWeights(ctx.facts, ctx.base)), memory.lastPool, random)
  return drawFromPool(key, { ...memory, pools: deck, lastPool: key }, random)
}

/** The opening line: the most fitting thing Pip knows, else an everyday line. */
export function drawLaunch(ctx: VoiceContext, memory: PipMemory, random: Random = Math.random): Draw {
  const fresh = ctx.moments.filter((m) => isFresh(memory, m, ctx.now)).sort((a, b) => b.priority - a.priority)
  if (fresh.length === 0) return drawGeneric(ctx, memory, random)
  // Anything close to the top can open, so the same fact is not always first.
  const near = fresh.filter((m) => m.priority >= fresh[0].priority - 10)
  return sayMoment(weightedPick(near, (m) => m.priority, random), memory, ctx.now)
}

/** A tap: one of your own moments or an everyday line. */
export function drawTap(ctx: VoiceContext, memory: PipMemory, random: Random = Math.random): Draw {
  const own = ctx.moments.filter((m) => isFresh(memory, m, ctx.now))
  if (own.length > 0 && random() < PERSONAL_SHARE) return sayMoment(weightedPick(own, (m) => m.priority, random), memory, ctx.now)
  return drawGeneric(ctx, memory, random)
}
