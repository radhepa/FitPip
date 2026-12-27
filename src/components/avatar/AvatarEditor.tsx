import { useState } from 'react'
import { errorMessage } from '../../data/unwrap'
import { useAuth } from '../../hooks/useAuth'
import { useSettings } from '../../hooks/useSettings'
import { AVATAR_OPTIONS, AVATAR_PARTS, defaultAvatar, optionIds, randomAvatar, type AvatarPart } from '../../lib/avatar'
import { Button } from '../Button'
import { buzz } from '../fx'
import { Sheet } from '../Sheet'
import { Avatar } from './Avatar'

const TABS: Record<AvatarPart, string> = { shape: 'Shape', color: 'Colour', eyes: 'Eyes', design: 'Design', extra: 'Extra' }

/** Makes your avatar: a large live one on top, and every option shown on the avatar you have so far. */
export function AvatarEditor({ onClose }: { onClose: () => void }) {
  const { session } = useAuth()
  const { avatar, setAvatar } = useSettings()
  const seed = session?.user.id ?? ''
  const [look, setLook] = useState(() => avatar ?? defaultAvatar(seed))
  // On a short phone the options need the room more.
  const [previewSize] = useState(() => (window.innerHeight < 720 ? 116 : 168))
  const [part, setPart] = useState<AvatarPart>('shape')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    setError(null)
    try {
      await setAvatar(look)
      onClose()
    } catch (e) {
      setError(errorMessage(e))
      setSaving(false)
    }
  }

  return (
    <Sheet
      open
      title="Your avatar"
      onClose={onClose}
      footer={
        <>
          {error && <p className="mb-2 text-sm text-danger" role="alert">{error}</p>}
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" disabled={saving} onClick={save}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </>
      }
    >
      <div className="sticky -top-2 z-10 -mx-4 bg-surface px-4 pb-3">
        <div className="avatar-stage">
          <Avatar config={look} seed={seed} size={previewSize} label="Your avatar" />
          <Button size="sm" className="absolute right-2 bottom-2" onClick={() => { buzz(); setLook(randomAvatar()) }}>
            Shuffle
          </Button>
        </div>
        <div className="segmented avatar-tabs mt-3" role="group" aria-label="Part to change">
          {AVATAR_PARTS.map((p) => (
            <button key={p} type="button" aria-pressed={p === part} onClick={() => setPart(p)}>
              {TABS[p]}
            </button>
          ))}
        </div>
      </div>

      {/* Tall enough for the longest list, so changing tabs never moves the sheet. */}
      <div className="grid min-h-[18.5rem] grid-cols-4 content-start gap-2" role="group" aria-label={TABS[part]}>
        {optionIds(part).map((id) => (
          <button key={id} type="button" className="avatar-option" aria-pressed={look[part] === id} onClick={() => setLook({ ...look, [part]: id })}>
            <Avatar config={{ ...look, [part]: id }} seed={seed} size={56} animated={false} />
            <span>{(AVATAR_OPTIONS[part] as Record<string, string>)[id]}</span>
          </button>
        ))}
      </div>
    </Sheet>
  )
}
