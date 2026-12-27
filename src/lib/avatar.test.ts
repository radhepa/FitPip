import { describe, expect, it } from 'vitest'
import { AVATAR_PARTS, defaultAvatar, optionIds, parseAvatar, randomAvatar } from './avatar'

const saved = { shape: 'orb', color: 'dusk', eyes: 'ring', design: 'grain', extra: 'visor' }

describe('defaultAvatar', () => {
  it('is the same for a user id on every device and in every release', () => {
    expect(defaultAvatar('3f0e6c1a-0000-4000-8000-000000000001')).toEqual({ shape: 'base', color: 'glacier', eyes: 'square', design: 'dip', extra: 'none' })
  })

  it('spreads people over the options and leaves extras to them', () => {
    const all = Array.from({ length: 400 }, (_, i) => defaultAvatar(`user-${i}`))
    for (const part of AVATAR_PARTS.filter((p) => p !== 'extra')) expect(new Set(all.map((a) => a[part])).size).toBe(optionIds(part).length)
    expect(all.every((a) => a.extra === 'none')).toBe(true)
  })
})

describe('parseAvatar', () => {
  it('keeps what it knows and drops anything else', () => {
    expect(parseAvatar(saved)).toEqual(saved)
    expect(parseAvatar({ ...saved, svg: '<script>' })).toEqual(saved)
  })

  it('falls back one part at a time', () => {
    expect(parseAvatar({ ...saved, shape: 'from-2030', extra: 7 })).toEqual({ ...saved, shape: 'block', extra: 'none' })
    expect(parseAvatar({ ...saved, color: 'constructor' })).toEqual({ ...saved, color: 'graphite' })
    expect(parseAvatar({})).toEqual({ shape: 'block', color: 'graphite', eyes: 'tall', design: 'plain', extra: 'none' })
  })

  it('is null for anything that is not an avatar', () => {
    for (const value of [null, undefined, 'orb', 3, [saved]]) expect(parseAvatar(value)).toBeNull()
  })
})

it('shuffles to a valid avatar that fits the database limit', () => {
  for (let i = 0; i < 50; i++) {
    const avatar = randomAvatar()
    expect(parseAvatar(avatar)).toEqual(avatar)
    expect(JSON.stringify(avatar).length).toBeLessThan(500)
  }
})
