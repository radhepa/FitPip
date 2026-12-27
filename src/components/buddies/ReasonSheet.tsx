import { useState } from 'react'
import { giveReason } from '../../data/groups'
import { useServerAction } from '../../hooks/useServerData'
import { dateMs } from '../../lib/bodyWeight'
import { formatDate } from '../../lib/format'
import { LIMITS } from '../../lib/groups'
import type { GroupDay } from '../../types/groups'
import { Button } from '../Button'
import { Sheet } from '../Sheet'

export function ReasonSheet({ groupId, day, onClose, onSent }: { groupId: string; day: GroupDay; onClose: () => void; onSent: () => void }) {
  const [reason, setReason] = useState('')
  const { busy, error, run } = useServerAction()
  return (
    <Sheet
      open
      title={`Reason for ${formatDate(dateMs(day.date))}`}
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          block
          disabled={busy || !reason.trim()}
          onClick={async () => {
            if (await run(() => giveReason(groupId, day.date, reason.trim()))) {
              onClose()
              onSent()
            }
          }}
        >
          {busy ? 'Sending…' : 'Send to the group'}
        </Button>
      }
    >
      <label className="block">
        <span className="section-label">What happened?</span>
        <textarea className="note-field" rows={3} maxLength={LIMITS.reason} value={reason} placeholder="Sick, travelling, family…" onChange={(e) => setReason(e.target.value)} />
      </label>
      <p className="mt-2 text-sm text-muted">Everyone in the group can read this. The first person to answer decides if it counts.</p>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </Sheet>
  )
}
