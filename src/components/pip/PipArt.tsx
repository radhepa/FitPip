import type { CSSProperties } from 'react'
import { GoldMedal, HandProp, IdeaBulb, Nap } from './PipProps'
import type { PipVisualMood } from './types'

const tail = 'M111 197C61 211 64 179 66 158C70 125 50 110 30 114C34 123 14 132 13 162C11 216 57 246 111 228Z'

export function PipDefs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-coat`} cx=".34" cy=".12" r=".9">
        <stop stopColor="#72DEFF" /><stop offset=".47" stopColor="#3CA5FF" /><stop offset=".83" stopColor="#2676E8" /><stop offset="1" stopColor="#2858B2" />
      </radialGradient>
      <linearGradient id={`${id}-dark`} x2=".3" y2="1">
        <stop stopColor="#315498" /><stop offset=".5" stopColor="#203B72" /><stop offset="1" stopColor="#101E47" />
      </linearGradient>
      <linearGradient id={`${id}-cream`} x2="0" y2="1">
        <stop stopColor="#FFF9EC" /><stop offset=".64" stopColor="#FFFEFA" /><stop offset="1" stopColor="#B9DDFF" />
      </linearGradient>
      <linearGradient id={`${id}-ear`} x2="0" y2="1">
        <stop stopColor="#FF8B9C" /><stop offset="1" stopColor="#FFD7BC" />
      </linearGradient>
      <linearGradient id={`${id}-iris`} x2="0" y2="1">
        <stop stopColor="#0E2451" /><stop offset=".64" stopColor="#1D55A9" /><stop offset="1" stopColor="#33DCFF" />
      </linearGradient>
      <linearGradient id={`${id}-band`}>
        <stop stopColor="#23BCEC" /><stop offset=".3" stopColor="#BFFFFF" /><stop offset=".66" stopColor="#79F9FF" /><stop offset="1" stopColor="#16ACF1" />
      </linearGradient>
      <linearGradient id={`${id}-gold`} x2=".28" y2="1">
        <stop stopColor="#FFFDC5" /><stop offset=".48" stopColor="#FFDF59" /><stop offset="1" stopColor="#FF922D" />
      </linearGradient>
      <linearGradient id={`${id}-tail`} x2=".4" y2="1">
        <stop stopColor="#60CDFF" /><stop offset="1" stopColor="#3376DC" />
      </linearGradient>
      <radialGradient id={`${id}-aura`}>
        <stop stopColor="#4E8EFF" stopOpacity=".42" /><stop offset="1" stopColor="#78D9FF" stopOpacity="0" />
      </radialGradient>
      <clipPath id={`${id}-stripes`}><path d={tail} /></clipPath>
    </defs>
  )
}

export function PipTail({ id }: { id: string }) {
  return (
    <g className="pip-tail" data-part="tail" strokeLinejoin="round">
      <path d={tail} fill={`url(#${id}-tail)`} />
      <g clipPath={`url(#${id}-stripes)`}>
        <path d="M7 141Q37 123 71 148L74 169Q43 147 5 163ZM8 186Q33 167 72 173L77 192Q43 191 21 210ZM46 229Q52 207 84 190L97 200Q73 214 70 241Z" fill={`url(#${id}-cream)`} />
        <path d="M10 142Q34 127 74 145L76 110L18 103Z" fill={`url(#${id}-dark)`} />
        <path d="M42 113Q69 149 45 177L53 175Q39 203 98 223L111 190L79 110Z" fill="#103C8B" opacity=".28" />
        <path d="M20 165Q20 144 32 131M21 175L22 179" stroke="#FFF" strokeOpacity=".65" strokeWidth="4" fill="none" strokeLinecap="round" />
      </g>
      <path d={tail} fill="none" stroke="#122F63" strokeWidth="3.5" />
    </g>
  )
}

function Paw({ id, side, mood }: { id: string; mood: PipVisualMood; side: 'left' | 'right' }) {
  return (
    <g className={`pip-arm pip-arm--${side}`} data-part={`arm-${side}`} strokeLinejoin="round">
      <path d="M109 167C103 151 86 156 81 174L76 193L103 202L110 181Z" fill={`url(#${id}-coat)`} stroke="#13366D" strokeWidth="3" />
      <path d="M83 179Q84 170 91 166" fill="none" stroke="#A1EFFF" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M80 180Q94 179 106 189L103 197L76 188Z" fill={`url(#${id}-band)`} stroke="#155499" strokeWidth="2" />
      <g className="pip-mitten">
        <path d="M76 189C82 183 94 186 100 192Q108 193 104 202L101 205C98 218 79 217 75 207Q71 201 76 189Z" stroke="#10244A" strokeWidth="3" fill={`url(#${id}-dark)`} />
        <path d="M80 194Q84 191 88 193" fill="none" stroke="#658ED0" strokeWidth="3" strokeLinecap="round" />
        <path className="pip-claws" d="M81 207L82 204M87 209L88 206M93 209L94 206" stroke="#80A3D7" strokeWidth="2.4" strokeLinecap="round" />
        <g className="pip-paw-pad" fill="#FFADB1" transform="rotate(16 89 201)">
          <path d="M82 198Q89 187 96 198C99 206 91 203 89 203S79 206 82 198" />
          <ellipse cx="81" cy="206" rx="2.5" ry="3" /><ellipse cx="89" cy="208" rx="2.6" ry="3.2" /><ellipse cx="97" cy="206" rx="2.5" ry="3" />
        </g>
        <HandProp mood={mood} id={id} />
      </g>
    </g>
  )
}

function Foot({ id, side }: { id: string; side: 'left' | 'right' }) {
  return (
    <g className={`pip-foot pip-foot--${side}`} data-part={`foot-${side}`}>
      <g transform={side === 'right' ? 'translate(270 0) scale(-1 1)' : undefined}>
        <path d="M95 214Q110 212 121 218Q126 226 123 236Q102 243 81 236Q76 224 94 221Z" fill={`url(#${id}-dark)`} stroke="#0C2046" strokeWidth="3" />
        <path d="M83 232Q96 236 122 232L122 236Q99 241 83 236Z" fill="#70E4FF" />
        <path d="M92 225L96 229M99 223L103 226" stroke="#C2EEFF" strokeWidth="3" strokeLinecap="round" />
      </g>
    </g>
  )
}

export function PipBody({ id }: { id: string }) {
  return (
    <>
      <g className="pip-body" data-part="body">
        <path d="M102 151C81 174 81 202 91 221Q108 231 129 228L135 222L141 228Q162 231 179 221C189 202 189 174 168 151Z" fill={`url(#${id}-dark)`} stroke="#0F234B" strokeWidth="3" />
        <path d="M106 150Q92 177 98 206Q135 220 172 206Q178 177 164 150Z" fill={`url(#${id}-coat)`} stroke="#153875" strokeWidth="3" />
        <path d="M100 162Q135 186 170 162L162 148H107Z" fill="#1849A0" opacity=".58" />
        <path d="M103 202Q135 214 167 202" stroke="#7EE9FF" strokeWidth="3" fill="none" />
        <path d="M137 172L122 191H132L129 203L149 182H138L144 172Z" fill={`url(#${id}-gold)`} stroke="#124692" strokeWidth="2" strokeLinejoin="round" />
      </g>
      <Foot id={id} side="left" />
      <Foot id={id} side="right" />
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
    <path className="pip-clap-flash" d="M135 161V151M117 165L108 157M153 165L162 157" fill="none" stroke="#FFD252" strokeWidth="5" strokeLinecap="round" />
  )
  if (mood === 'jog') return (
    <path className="pip-dust" d="M19 221H52M42 236H66M199 229H222M215 215H245" stroke="#62CFFF" strokeWidth="5" strokeLinecap="round" />
  )
  if (mood === 'breathe') return (
    <g className="pip-exhale" stroke="#59C5F9" strokeWidth="2.5" fill="#E3FEFF">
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
