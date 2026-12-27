import { expect, it } from 'vitest'
import { forgetServerData, recall, remembering } from './serverCache'

it('keeps answers until told to forget, and ignores one that was still on its way', () => {
  remembering('ann:groups')(['crew'])
  expect(recall('ann:groups')).toEqual(['crew'])
  const late = remembering('ann:buddy')
  forgetServerData()
  late({ name: 'Bob' })
  expect(recall('ann:groups')).toBeUndefined()
  expect(recall('ann:buddy')).toBeUndefined()
})
