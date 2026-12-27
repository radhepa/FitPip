import { useRef } from 'react'
import { useAuth } from '../hooks/useAuth'
import { usePipFacts } from '../hooks/usePipFacts'
import { usePipVoice } from '../hooks/usePipVoice'
import type { PlanInput } from '../lib/pip/planFacts'
import { reduceMotion } from './fx'
import { Pip, type PipPose } from './Pip'
import { PipGrowthPanel } from './pip/PipGrowthPanel'
import { PipTalk } from './PipTalk'

interface Props {
  pose?: PipPose
  size?: number
  /** Today's plan and the week so far, so Pip can talk about them. Memoise it. */
  plan?: PlanInput | null
  /** False while the page is still loading the plan, so Pip waits rather than opening with half the picture. */
  ready?: boolean
}

/**
 * Pip with a speech bubble. He opens with what fits your day, says something new and acts it out
 * on every tap, with prompts for a progress update, throwback, pep talk or trick.
 */
export function PipSpeech(props: Props) {
  const userId = useAuth().session?.user.id ?? 'anonymous'
  return <Conversation key={userId} {...props} userId={userId} />
}

function Conversation({ userId, pose = 'idle', size = 96, plan = null, ready = true }: Props & { userId: string }) {
  const facts = usePipFacts({ plan, ready })
  const voice = usePipVoice({ userId, facts, base: pose })
  const conversation = useRef<HTMLDivElement>(null)

  // The reply buttons can still be visible when Pip is above the viewport and paused.
  function revealReply() {
    const card = conversation.current
    if (card && card.getBoundingClientRect().top < 0) {
      card.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'instant' : 'smooth' })
    }
  }

  return (
    <div ref={conversation} className="pip-talk-wrap">
      <div className="flex items-end gap-3">
        <button
          type="button"
          onClick={voice.tap}
          aria-label="Tap Pip to hear something new"
          className="pip-button shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0"
          style={{ width: size, maxWidth: '38%', visibility: !facts && !voice.said ? 'hidden' : undefined }}
        >
          <Pip build={facts?.growth.build} pose={pose} reaction={voice.reaction} reactionId={voice.nonce} size={size} />
        </button>
        <p className="speech mb-3 min-w-0 flex-1 text-[.95rem]" aria-live="polite" aria-atomic="true" aria-busy={voice.said === null}>
          {voice.said ? (
            <span key={voice.nonce} className="speech-in block">
              {voice.said.text}
            </span>
          ) : (
            <span className="pip-typing" role="status" aria-label="Pip is thinking">
              <i />
              <i />
              <i />
            </span>
          )}
        </p>
      </div>
      <PipTalk
        said={voice.said}
        onTalk={(kind) => { revealReply(); voice.talk(kind) }}
        onChoose={(index) => { revealReply(); voice.choose(index) }}
      />
      <PipGrowthPanel growth={facts?.growth} loading={!voice.said} />
    </div>
  )
}
