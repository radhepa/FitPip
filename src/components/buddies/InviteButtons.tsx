import { useState } from 'react'
import { errorMessage } from '../../data/unwrap'
import { copyInvite, inviteUrl, shareInvite } from '../../lib/shareInvite'
import type { Group } from '../../types/groups'
import { Button } from '../Button'
import { CopyIcon, ShareIcon } from '../icons'

/** Share the invite link, or copy it. */
export function InviteButtons({ group, primary = false }: { group: Group; primary?: boolean }) {
  const [note, setNote] = useState<string | null>(null)

  async function run(action: () => Promise<string | null>) {
    setNote(null)
    try {
      setNote(await action())
    } catch (e) {
      setNote(errorMessage(e))
    }
  }

  return (
    <div>
      <div className="flex gap-2">
        <Button
          variant={primary ? 'primary' : 'secondary'}
          className="flex-1"
          onClick={() => run(async () => ((await shareInvite(group)) === 'copied' ? 'Link copied. Paste it into your group chat.' : null))}
        >
          <ShareIcon /> Share invite
        </Button>
        <Button aria-label="Copy the invite link" onClick={() => run(async () => { await copyInvite(group.invite_code); return 'Link copied. Paste it into your group chat.' })}>
          <CopyIcon />
        </Button>
      </div>
      <p className="mt-2 text-center text-xs break-all text-muted select-all">{inviteUrl(group.invite_code).replace(/^https?:\/\//, '')}</p>
      <p role="status" className="text-center text-sm font-bold text-accent">{note}</p>
    </div>
  )
}
