import { brand } from '../config/brand'
import { isNativeApp, shareLinkNatively } from './native'

/** The iPhone app's own address means nothing to anyone else, so its links go to the website. */
export const inviteUrl = (code: string): string => `${isNativeApp ? brand.webUrl : window.location.origin}/join/${code}`

export async function copyInvite(code: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(inviteUrl(code))
  } catch {
    throw new Error("The link couldn't be copied. Press and hold it to copy it yourself.")
  }
}

/** Opens the share sheet, or copies the link where there is none. Says what happened. */
export async function shareInvite(group: { name: string; invite_code: string }): Promise<'shared' | 'copied' | 'dismissed'> {
  const invite = { title: `Join ${group.name}`, text: `Join my gym buddies group “${group.name}” on ${brand.name}`, url: inviteUrl(group.invite_code) }
  if (isNativeApp) return (await shareLinkNatively(invite)) ? 'shared' : 'dismissed'
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(invite)
      return 'shared'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'dismissed'
      // Sharing refused here: copy the link instead.
    }
  }
  await copyInvite(group.invite_code)
  return 'copied'
}
