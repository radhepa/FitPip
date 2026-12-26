import type { CSSProperties } from 'react'
import { GoldMedal, HandProp, IdeaBulb, Nap } from './PipProps'
import type { PipVisualMood } from './types'

const tail = 'M106 194C57 208 47 179 61 146C74 116 66 89 51 86C30 82 36 107 25 135C2 194 37 244 110 228Z'

export function PipDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-coat`} x1="0" y1="0" x2=".8" y2="1">
        <stop stopColor="#85C7FF" /><stop offset=".45" stopColor="#529EEE" /><stop offset="1" stopColor="#2E6CBD" />
      </linearGradient>
      <linearGradient id={`${id}-dark`} x1="0" y1="0" x2=".6" y2="1">
        <stop stopColor="#304E79" /><stop offset="1" stopColor="#142640" />
      </linearGradient>
      <linearGradient id={`${id}-cream`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#F1F9FF" /><stop offset="1" stopColor="#B9DBF4" />
      </linearGradient>
      <linearGradient id={`${id}-tail`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#78B9F4" /><stop offset="1" stopColor="#3479CD" />
      </linearGradient>
      <radialGradient id={`${id}-aura`}>
        <stop stopColor="#75BCFF" stopOpacity=".23" /><stop offset="1" stopColor="#75BCFF" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-gold`} x2=".35" y2="1">
        <stop stopColor="#FFF2BD" /><stop offset="1" stopColor="#F3BB62" />
      </linearGradient>
      <clipPath id={`${id}-stripes`}><path d={tail} /></clipPath>
    </defs>
  )
}

export function PipTail({ id }: { id: string }) {
  return (
    <g className="pip-tail" data-part="tail">
      <path d={tail} fill={`url(#${id}-tail)`} />
      <g clipPath={`url(#${id}-stripes)`}>
        <path d="M17 130Q42 132 74 148L68 166Q43 152 10 150ZM10 173Q42 169 67 172L72 190Q43 192 15 199ZM40 227Q54 201 73 188L88 196Q73 213 69 236Z" fill="#C8E6FF" />
        <path d="M25 113Q46 108 76 124L81 76H30Z" fill="#284F7A" />
      </g>
      <path d={tail} fill="none" stroke="#244E82" strokeOpacity=".58" strokeWidth="1.8" />
    </g>
  )
}

function Paw({ id, side, mood }: { id: string; mood: PipVisualMood; side: 'left' | 'right' }) {
  return (
    <g className={`pip-arm pip-arm--${side}`} data-part={`arm-${side}`}>
      <path d="M99 161c-9-3-15 4-17 16l-4 16c-2 13 4 20 13 18 11-2 15-19 18-31 2-10-2-17-10-19Z" fill={`url(#${id}-coat)`} />
      <path d="M79 189c7-5 19-2 23 4 0 11-5 20-13 21-9 1-14-10-10-25Z" fill={`url(#${id}-dark)`} />
      <path className="pip-claws" d="m84 201 1 5m5-5v6m5-6-1 5" stroke="#89B2DC" strokeWidth="1.8" strokeLinecap="round" />
      <g className="pip-paw-pad" fill="#C2E7FF" transform="rotate(12 89 201)">
        <ellipse cx="89" cy="198" rx="5" ry="4" />
        <ellipse cx="83" cy="204" rx="2" ry="2.5" /><ellipse cx="89" cy="206" rx="2" ry="2.5" /><ellipse cx="95" cy="204" rx="2" ry="2.5" />
      </g>
      <HandProp mood={mood} id={id} />
    </g>
  )
}

export function PipBody({ id }: { id: string }) {
  return (
    <>
      <g className="pip-body" data-part="body">
        <path d="M103 150c-16 17-19 47-11 67 6 14 25 17 44 17s39-3 44-17c8-22 3-49-14-67Z" fill={`url(#${id}-dark)`} />
        <path d="M112 156c-9 12-11 34-3 45 7 10 41 10 49 0 7-11 5-33-4-45Z" fill={`url(#${id}-coat)`} />
        <path d="m124 166 11 7 11-7-4 17h-14Z" fill="#D9EFFF" opacity=".9" />
        <path d="M102 213q33 9 67 0" fill="none" stroke="#5379A4" strokeOpacity=".45" strokeWidth="2" />
      </g>
      <g className="pip-foot pip-foot--left" data-part="foot-left">
        <path d="M100 217c-12 1-19 9-17 17 7 6 25 7 38 1l-1-15Z" fill={`url(#${id}-dark)`} />
        <path d="m91 231 5 1m3-2 5 1" stroke="#91B7DB" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className="pip-foot pip-foot--right" data-part="foot-right">
        <path d="M165 217c12 1 19 9 17 17-7 6-25 7-38 1l1-15Z" fill={`url(#${id}-dark)`} />
        <path d="m174 231-5 1m-3-2-5 1" stroke="#91B7DB" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </>
  )
}

export function PipArms({ id, mood }: { id: string; mood: PipVisualMood }) {
  if (mood === 'sleep') return <Nap id={id} />
  return <><Paw mood={mood} id={id} side="left" /><g transform="translate(270 0) scale(-1 1)"><Paw mood={mood} id={id} side="right" /></g></>
}

export function PipEffects({ id, mood }: { id: string; mood: PipVisualMood }) {
  if (mood === 'box') return null
  if (mood === 'idea') return <IdeaBulb id={id} />
  if (mood === 'clap') return (
    <path className="pip-clap-flash" d="M135 161V151M117 165L108 157M153 165L162 157" fill="none" stroke="#FFE5A0" strokeWidth="5" strokeLinecap="round" />
  )
  if (mood === 'jog') return (
    <path className="pip-dust" d="M19 221H52M42 236H66M199 229H222M215 215H245" stroke="#8BD9F6" strokeWidth="5" strokeLinecap="round" />
  )
  if (mood === 'breathe') return (
    <g className="pip-exhale" stroke="#85C7FF" strokeWidth="2.5" fill="#F1F9FF">
      <circle cx="203" cy="147" r="4" /><circle cx="219" cy="140" r="7" /><circle cx="234" cy="122" r="10" />
    </g>
  )
  if (mood === 'sleep') return (
    <g className="pip-dreams" fill="#A4D8FF" aria-hidden="true">
      {[0, 1, 2].map((i) => <path key={i} className="pip-dream" style={{ '--i': i } as CSSProperties} d="M192 97h11l-11 12h11" fill="none" stroke="#66B5F1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />)}
    </g>
  )
  if (mood === 'think') return (
    <g className="pip-thoughts" fill="#BCE5FF" aria-hidden="true">
      {[0, 1, 2].map((i) => <circle key={i} className="pip-thought" cx={208 + i * 9} cy={65 - i * 14} r={3 + i} style={{ '--i': i } as CSSProperties} />)}
    </g>
  )
  if (mood === 'idle' || mood === 'stretch' || mood === 'yawn' || mood === 'nod') return null
  if (mood === 'dance') return (
    <g className="pip-music" fill="#BCE5FF" aria-hidden="true">
      {[0, 1].map((i) => (
        <g key={i} transform={`translate(${i ? 218 : 44} ${i ? 96 : 64})`}>
          <g className="pip-note" style={{ '--i': i, '--drift': `${i ? 6 : -6}px` } as CSSProperties}>
            <path d="M0 0v-19l13-3v17h-3v-12L3-15V0Z" />
            <ellipse cx="-2" rx="5" ry="3.5" /><ellipse cx="8" cy="-5" rx="5" ry="3.5" />
          </g>
        </g>
      ))}
    </g>
  )
  if (mood === 'flex') return (
    <g className="pip-strength-marks" fill="none" stroke="#FFE5A0" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
      <path d="m48 124-8-4m12-7-4-7m157 14 8-4m-12-7 4-7" />
    </g>
  )
  const love = mood === 'love'
  return (
    <g className={`pip-particles${love ? ' pip-particles--hearts' : ''}`} aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${[49, 213, 76, 192][i]} ${[104, 104, 53, 48][i]})`}>
          <g className="pip-particle" style={{ '--i': i, '--drift': `${i % 2 ? 9 : -9}px` } as CSSProperties}>
            {love ? <path d="M0 5C-20-7-7-18 0-9 7-18 20-7 0 5Z" fill="#FF98BA" /> : <path d="m0-9 2.6 6.4L9 0 2.6 2.6 0 9-2.6 2.6-9 0l6.4-2.6Z" fill={i % 2 ? '#FFE5A0' : '#BAE9FF'} />}
          </g>
        </g>
      ))}
    </g>
  )
}

export function PipFinishAccent({ id, mood }: { id: string; mood: PipVisualMood }) {
  if (mood === 'medal') return <GoldMedal id={id} />
  if (mood !== 'heart-hug') return null
  return <path className="pip-hug-heart" d="M135 208C74 172 109 143 135 166c26-23 61 6 0 42Z" fill="#FF9BC1" stroke="#FFDCEC" strokeWidth="2" />
}
