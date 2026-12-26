import type { PipTalk as TalkKind } from '../lib/pip/types'
import type { Said } from '../lib/pip/voice'
import './pip/talk.css'

const CHIPS: { kind: TalkKind; label: string }[] = [
  { kind: 'progress', label: 'How am I doing?' },
  { kind: 'throwback', label: 'Throwback' },
  { kind: 'pep', label: 'Pep talk' },
  { kind: 'trick', label: 'Show a trick' },
]

interface Props {
  said: Said | null
  onTalk: (kind: TalkKind) => void
  onChoose: (index: number) => void
}

/** What you can say to Pip: his quick replies while he has asked something, else the "ask Pip" chips. */
export function PipTalk({ said, onTalk, onChoose }: Props) {
  const choices = said?.choices
  return (
    <div key={choices ? 'question' : 'chips'} className="pip-talk pip-talk-in" role="group" aria-label={choices ? 'Answer Pip' : 'Ask Pip'}>
      {choices
        ? choices.map((choice, i) => (
            <button key={choice.label} type="button" className="pip-chip pip-chip--reply" onClick={() => onChoose(i)}>
              {choice.label}
            </button>
          ))
        : CHIPS.map(({ kind, label }) => (
            <button key={kind} type="button" className={`pip-chip pip-chip--${kind}`} onClick={() => onTalk(kind)}>
              {kind === 'trick' && (
                <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
                  <path d="M8 3Q9 10 16 11Q9 12 8 19Q7 12 0 11Q7 10 8 3M16 0Q16 4 20 4Q16 4 16 8Q15 4 12 4Q15 4 16 0" />
                </svg>
              )}
              {label}
            </button>
          ))}
    </div>
  )
}
