/**
 * What a person's avatar looks like, as option ids only: the drawing lives in components/avatar.
 * Ids are saved and shared with gym buddies, so never rename or reuse one. Add new ones at the end of a
 * list.
 */
export const AVATAR_OPTIONS = {
  shape: { block: 'Block', orb: 'Orb', tile: 'Tile', pill: 'Pill', hex: 'Hex', ridge: 'Ridge', wedge: 'Wedge', base: 'Base' },
  color: {
    graphite: 'Graphite', bone: 'Bone', cobalt: 'Cobalt', teal: 'Teal', moss: 'Moss', amber: 'Amber', ember: 'Ember', plum: 'Plum',
    dusk: 'Dusk', tide: 'Tide', forge: 'Forge', glacier: 'Glacier',
  },
  eyes: { tall: 'Tall', dot: 'Dot', square: 'Square', wide: 'Wide', lidded: 'Lidded', tilt: 'Tilt', ring: 'Ring' },
  design: { plain: 'Plain', stripe: 'Stripe', split: 'Split', dip: 'Dip', hoops: 'Hoops', grid: 'Grid', grain: 'Grain', contour: 'Contour' },
  extra: { none: 'None', headband: 'Headband', cap: 'Cap', beanie: 'Beanie', headphones: 'Headphones', glasses: 'Glasses', visor: 'Visor' },
} as const

type Options = typeof AVATAR_OPTIONS
export type AvatarPart = keyof Options
export type AvatarConfig = { [P in AvatarPart]: keyof Options[P] }

export const AVATAR_PARTS = Object.keys(AVATAR_OPTIONS) as AvatarPart[]
export const optionIds = <P extends AvatarPart>(part: P) => Object.keys(AVATAR_OPTIONS[part]) as AvatarConfig[P][]

const build = (pick: (part: AvatarPart, ids: string[]) => string) =>
  Object.fromEntries(AVATAR_PARTS.map((part) => [part, pick(part, optionIds(part))])) as AvatarConfig

/** FNV-1a with a final mix: the same number for the same text on every device, forever. */
export function hashText(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
  return (h ^ (h >>> 16)) >>> 0
}

/**
 * How many of each list the defaults are dealt from. Frozen: options added later must not change the avatar of
 * people who never picked one, or draw it differently in two versions of the app. Extras are theirs to add.
 */
const DEALT: Record<AvatarPart, number> = { shape: 8, color: 12, eyes: 7, design: 8, extra: 1 }

/** The avatar someone has before choosing one, worked out from their user id. */
export const defaultAvatar = (seed: string): AvatarConfig =>
  build((part, ids) => ids[hashText(`${part}:${seed}`) % DEALT[part]])

/** Any combination, for Shuffle. */
export const randomAvatar = (): AvatarConfig => build((_, ids) => ids[Math.floor(Math.random() * ids.length)])

/**
 * Reads a saved avatar, which may come from another person or another version of the app. Null when it isn't
 * one at all; otherwise an option this version doesn't know becomes the first in its list.
 */
export function parseAvatar(value: unknown): AvatarConfig | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  return build((part, ids) => ids.find((id) => id === (value as Record<string, unknown>)[part]) ?? ids[0])
}
