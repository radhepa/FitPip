import { useState } from 'react'
import { deleteAccount } from '../data/account'
import { errorMessage } from '../data/unwrap'
import { Button } from './Button'
import { Sheet } from './Sheet'

const CONFIRM_WORD = 'DELETE'

/** Deletes the account and all its data, after the person types DELETE (nothing can bring it back). */
export function DeleteAccountSheet({ open, userId, email, onClose }: { open: boolean; userId: string; email?: string; onClose: () => void }) {
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const confirmed = typed.trim().toUpperCase() === CONFIRM_WORD

  function close() {
    if (busy) return
    setTyped('')
    setError(null)
    onClose()
  }

  async function remove() {
    setBusy(true)
    setError(null)
    try {
      // Success signs out, which takes the app to the sign-in screen.
      await deleteAccount(userId)
    } catch (e) {
      setError(errorMessage(e))
      setBusy(false)
    }
  }

  return (
    <Sheet
      open={open}
      title="Delete account"
      onClose={close}
      footer={
        <Button variant="danger" block disabled={!confirmed || busy} onClick={remove}>
          {busy ? 'Deleting...' : 'Delete my account and data'}
        </Button>
      }
    >
      <p>
        This permanently deletes {email ? <strong className="break-all">{email}</strong> : 'your account'} and everything in it:
        workouts, sets, routines, your week plan, weigh-ins and settings, on every device. It can't be undone.
      </p>
      <p className="mt-2 text-sm text-muted">Want a copy first? Close this and use Your data to export.</p>
      <label className="mt-4 block text-sm font-bold" htmlFor="delete-confirm">
        Type {CONFIRM_WORD} to confirm
      </label>
      <input
        id="delete-confirm"
        className="field mt-1"
        value={typed}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        disabled={busy}
        onChange={(e) => setTyped(e.target.value)}
      />
      {error && <p role="alert" className="mt-3 text-sm font-bold text-danger">{error}</p>}
    </Sheet>
  )
}
