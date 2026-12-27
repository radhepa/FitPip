import type { CSSProperties } from 'react'
import { GoldMedal, HandProp, IdeaBulb, Nap } from './PipProps'
import { Bottle, Trophy } from './TrainingProps'
import type { PipVisualMood } from './types'

const tail = 'M108 192C74 205 51 179 58 148C64 119 50 96 32 96C20 96 32 105 23 128C4 176 26 230 108 224Z'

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
        <path d="M10 110Q38 102 70 122L63 140Q39 120 9 132ZM8 150Q34 138 61 147L62 166Q35 161 9 175ZM15 195Q30 181 65 173L77 188Q54 202 48 223ZM67 227Q68 208 89 187L104 197Q90 214 92 234Z" fill="#C8E6FF" />
        <path d="M7 121Q31 106 70 127L66 69H17Z" fill={`url(#${id}-dark)`} />
        <path d="M32 96C77 123 7 179 101 213L106 194L106 223C41 216 28 179 37 146Q45 110 32 96Z" fill="#244E82" opacity=".21" />
      </g>
      <path d={tail} fill="none" stroke="#244E82" strokeOpacity=".4" strokeWidth="1.5" />
    </g>
  )
}

type Side = 'left' | 'right'

interface BodyProps { id: string; build: number }

function Paw({ id, side, mood, build }: BodyProps & { mood: PipVisualMood; side: Side }) {
  // Add width around the joint, leaving the wrist and the prop on their animation pivots.
  const bicep = 0.81 + build * 0.44
  const forearm = 0.9 + build * 0.2
  const coat = `url(#${id}-coat)`
  const dark = `url(#${id}-dark)`
  return (
    <g className={`pip-arm pip-arm--${side}`} data-part={`arm-${side}`}>
      <g transform={`translate(91 169) scale(${bicep} ${0.9 + 0.2 * build}) translate(-91 -169)`}>
        <path d="M111 144C107 130 89 130 83 144Q80 150 80 154Q72 161 75 172C78 181 92 182 98 173Q102 167 104 159Q114 152 111 144Z" fill={coat} />
        <path d="M80 155Q84 146 94 144Q88 146 85 154Z" fill="#85C7FF" opacity={0.3 + build * 0.65} />
        <path d="M107 146Q104 154 98 156L99 159Q98 168 88 175L91 179Q102 175 104 159Q113 151 107 146" fill="#244E82" opacity={0.12 + build * 0.52} />
        <path d="M81 154Q90 154 98 145Q95 155 81 154" fill="#244E82" opacity={build ** 3 * 0.52} />
      </g>
      <g className="pip-forearm">
        <g transform={`translate(86 0) scale(${forearm} 1) translate(-86 0)`}>
          <path d="M75 165C78 156 93 156 96 166Q100 174 98 186L78 188Q71 176 75 165Z" fill={coat} />
          <path d="M74 174Q84 170 98 173L99 184L77 188Z" fill={dark} />
          <path d="M75 177Q85 173 98 176L98 181Q86 178 76 182Z" fill="#B8EFFF" />
        </g>
        <path d="M77 185C83 180 95 180 99 185Q105 192 99 199Q96 204 85 203Q74 202 77 185" fill={dark} />
        <path className="pip-claws" d="M82 195L83 198M88 195L89 199M95 193Q91 186 98 186" stroke="#759ABF" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <g className="pip-paw-pad" fill="#91B7DB">
          <path d="M84 191Q89 181 94 191Q97 195 89 194Q81 195 84 191" />
          <circle cx="83" cy="196" r="1.9" /><circle cx="89" cy="198" r="2" /><circle cx="95" cy="196" r="1.9" />
        </g>
        {mood === 'chalk' && (
          <path d="M78 191Q83 194 87 191L92 195L100 190Q102 202 88 202Q77 202 78 191Z" fill="#E8F7FF" opacity=".72" />
        )}
        {side === 'right' && mood === 'sip' && <Bottle />}
        {side === 'right' && mood === 'trophy' && <Trophy id={id} />}
        {mood === 'rope' && <path d="M89 199V208" stroke="#18385E" strokeWidth="7" strokeLinecap="round" />}
        {(mood === 'lift' || mood === 'box') && (
          <g transform="translate(0 -9) rotate(-14 89 200)"><HandProp mood={mood} id={id} /></g>
        )}
      </g>
    </g>
  )
}

function Leg({ id, side, build }: BodyProps & { side: Side }) {
  const calf = 0.84 + 0.32 * build
  return (
    <g className={`pip-foot pip-foot--${side}`} data-part={`foot-${side}`}>
      <g transform={side === 'right' ? 'translate(270 0) scale(-1 1)' : undefined}>
        <g className="pip-calf">
          <g transform={`translate(109 0) scale(${calf} 1) translate(-109 0)`}>
            <path d="M103 189L128 196Q127 207 118 226L95 226Q92 207 103 189" fill={`url(#${id}-coat)`} />
            <path d="M101 199L126 204L119 218L115 212L95 210Z" fill="#244E82" opacity=".45" />
          </g>
        </g>
        <path d="M93 220L106 221L111 217L119 219L121 235Q102 240 76 236Q72 229 83 226Z" fill={`url(#${id}-dark)`} />
        <path d="M75 232Q88 235 105 233L120 231L121 236Q103 241 77 237Q74 236 75 232" fill="#B9DBF4" />
        <path d="M87 225L91 228M94 223L98 226" fill="none" stroke="#91B7DB" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </g>
  )
}

export function PipLegs({ id, build }: BodyProps) {
  return (
    <>
      <Leg id={id} build={build} side="left" />
      <Leg id={id} build={build} side="right" />
    </>
  )
}

export function PipBody({ id, build }: BodyProps) {
  // The original singlet is the midpoint. Round out the hem below it and widen the chest above it.
  const soft = Math.max(0, 1 - 2 * build)
  const strong = Math.max(0, 2 * build - 1)
  const chest = 30 + 6 * soft + 7 * strong
  const waist = 26 + 14 * soft - 3 * strong
  const curve = 28 + 25 * soft + 2 * strong
  const hem = 181 + 6 * soft - 2 * strong
  const dip = 4 + 13 * soft
  const shoulder = 41 + 6 * strong

  return (
    <g className="pip-body" data-part="body">
      {/* Shorts, singlet and the same diamond as the headband. */}
      <path d="M104 176L166 176Q173 190 176 204L145 210Q135 194 125 210L94 204Q97 190 104 176" fill={`url(#${id}-dark)`} />
      <path d="M104 186L98 201L103 202L110 187ZM166 186L172 201L167 202L160 187Z" fill="#529EEE" />
      <path d={`M116 122Q101 129 ${135 - shoulder} 137
        Q${128 - curve} 169 ${131 - waist} ${hem + 5} Q135 ${hem + dip + 5} ${139 + waist} ${hem + 5}
        Q${142 + curve} 169 ${135 + shoulder} 137 Q169 129 154 122Z`} fill={`url(#${id}-dark)`} />
      <path d={`M111 130L119 127Q135 154 151 127L159 130 Q155 149 ${135 + chest} 155
        Q${135 + curve} 171 ${135 + waist} ${hem} Q135 ${hem + dip} ${135 - waist} ${hem}
        Q${135 - curve} 171 ${135 - chest} 155 Q115 149 111 130Z`} fill={`url(#${id}-coat)`} />
      <path d="M114 130Q135 165 156 130L151 127Q135 158 119 127Z" fill="#B8EFFF" />
      <path d={`M${135 - chest} 155 Q${135 - curve} 171 ${135 - waist} ${hem} L134 ${hem + 2} L114 174Z
        M${135 + chest} 155 Q${135 + curve} 171 ${135 + waist} ${hem} L136 ${hem + 2} L156 174Z`}
        fill="#244E82" opacity={0.53 * (1 - soft)} />
      <path d="M106 156Q117 170 133 166Q119 177 110 168ZM164 156Q153 170 137 166Q151 177 160 168Z" fill="#244E82" opacity={0.48 * strong} />
      <path d={`M111 133Q115 149 ${135 - chest} 155M159 133Q155 149 ${135 + chest} 155`} stroke="#B8EFFF" strokeWidth="2.5" fill="none" />
      <g transform={`translate(0 ${6 * soft - 2 * strong})`}>
        <path d="M135 167L121 154L135 160L149 154Z" fill="#D9EFFF" />
        <path d="M135 151L139 155L135 158L131 155Z" fill="#F1F9FF" />
      </g>
      <path d="M108 134L119 127H152L162 134Q135 145 108 134" fill="#142640" opacity=".32" />
    </g>
  )
}

export function PipArms({ id, mood, build }: BodyProps & { mood: PipVisualMood }) {
  // Leave the arm pivots fixed where paws must meet a prop, the frame edge or each other.
  const fixedReach = ['box', 'high-five', 'lift', 'rope', 'squat', 'dribble', 'sip', 'trophy', 'clap', 'chalk', 'love', 'heart-hug', 'peekaboo'].includes(mood)
  const spread = fixedReach ? 0 : 5 * Math.abs(build * 2 - 1)
  if (mood === 'sleep') return <Nap id={id} />
  return (
    <>
      <g transform={`translate(${-spread} 0)`}><Paw mood={mood} id={id} build={build} side="left" /></g>
      <g transform={`translate(${270 + spread} 0) scale(-1 1)`}><Paw mood={mood} id={id} build={build} side="right" /></g>
    </>
  )
}

export function PipEffects({ id, mood }: { id: string; mood: PipVisualMood }) {
  if (mood === 'idea') return <IdeaBulb id={id} />
  if (mood === 'clap') return (
    <path className="pip-clap-flash" d="M135 151V145M118 154L112 149M152 154L158 149" fill="none" stroke="#FFE5A0" strokeWidth="5" strokeLinecap="round" />
  )
  if (mood === 'jog') return (
    <path className="pip-dust" d="M19 221H52M42 236H66M199 229H222M215 215H245" stroke="#8BD9F6" strokeWidth="5" strokeLinecap="round" />
  )
  if (mood === 'breathe') return (
    <g className="pip-exhale" stroke="#85C7FF" strokeWidth="2.5" fill="#F1F9FF">
      <circle cx="203" cy="122" r="4" /><circle cx="219" cy="115" r="7" /><circle cx="234" cy="97" r="10" />
    </g>
  )
  if (mood === 'sleep') return (
    <g className="pip-dreams" fill="#A4D8FF" aria-hidden="true">
      {[0, 1, 2].map((i) => <path key={i} className="pip-dream" style={{ '--i': i } as CSSProperties} d="M213 104h11l-11 12h11" fill="none" stroke="#66B5F1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />)}
    </g>
  )
  if (mood === 'think') return (
    <g className="pip-thoughts" fill="#BCE5FF" aria-hidden="true">
      {[0, 1, 2].map((i) => <circle key={i} className="pip-thought" cx={216 + i * 9} cy={43 - i * 13} r={3 + i} style={{ '--i': i } as CSSProperties} />)}
    </g>
  )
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
      <path d="M33 99L25 94M42 90L38 83M237 99L245 94M228 90L232 83" />
    </g>
  )
  if (!['love', 'bounce', 'cheer', 'celebrate', 'peekaboo'].includes(mood)) return null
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
  return <path className="pip-hug-heart" d="M135 190C74 154 109 125 135 148c26-23 61 6 0 42Z" fill="#FF9BC1" stroke="#FFDCEC" strokeWidth="2" />
}
