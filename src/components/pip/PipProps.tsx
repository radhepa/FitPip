import type { PipVisualMood } from './types'

export function HandProp({ mood, id }: { mood: PipVisualMood; id: string }) {
  if (mood === 'box') return (
    <g stroke="#591E44" strokeWidth="3" transform="rotate(15 89 200)">
      <rect x="74" y="175" width="30" height="16" rx="5" fill="#FFF3DC" />
      <path d="M69 202C69 187 76 183 90 183Q102 183 105 194C116 191 116 208 104 213C101 226 69 224 69 202Z" fill="#FF4F5D" />
      <path d="M71 206Q94 220 104 195Q112 194 110 202Q108 208 102 210Q93 228 71 206" fill="#C52250" stroke="none" />
      <path d="M77 198Q78 191 87 190" stroke="#FFB899" strokeWidth="5" fill="none" strokeLinecap="round" />
    </g>
  )
  if (mood === 'lift') return (
    <g stroke="#11224A" strokeWidth="3" strokeLinejoin="round" transform="rotate(13 89 200)">
      <path d="M58 196H120V205H58Z" fill="#B1F8FF" />
      {[60, 103].map(x => (
        <g key={x}>
          <rect x={x} y="182" width="15" height="37" rx="6" fill={`url(#${id}-dark)`} />
          <rect x={x + 5} y="185" width="5" height="31" rx="2.5" fill={`url(#${id}-gold)`} stroke="none" />
        </g>
      ))}
      <path d="M79 198Q89 191 99 198V207Q89 218 79 207Z" fill={`url(#${id}-dark)`} />
      <path d="M86 197V203M92 197V203" stroke="#80A3D7" strokeLinecap="round" strokeWidth="2" />
    </g>
  )
  return null
}

export function GoldMedal({ id }: { id: string }) {
  return (
    <g className="pip-medal" strokeLinejoin="round">
      <path d="M101 156L135 202L169 156L154 160L135 183L116 160Z" fill="#F84B6F" stroke="#622245" strokeWidth="3" />
      <path d="M109 159L135 194L161 159" fill="none" stroke="#FFE0CE" strokeWidth="3" />
      <circle cx="135" cy="193" r="22" fill={`url(#${id}-gold)`} stroke="#713C24" strokeWidth="3" />
      <circle cx="135" cy="193" r="16" fill="#E48627" stroke="#FFF7B9" strokeWidth="2" />
      <path d="M135 179L139 188L149 189L142 196L143 205L135 200L127 205L128 196L121 189L131 188Z" fill="#FFFAAA" />
    </g>
  )
}

export function IdeaBulb({ id }: { id: string }) {
  return (
    <g className="pip-bulb" strokeLinejoin="round" strokeLinecap="round">
      <path d="M221 22V14M242 32L249 25M201 32L194 25M247 49H255M196 49H188" stroke="#FFB12E" strokeWidth="5" />
      <path d="M213 68C213 60 203 59 203 46A18 18 0 0 1 239 46C239 59 229 60 229 68Z" fill={`url(#${id}-gold)`} stroke="#9E510F" strokeWidth="3" />
      <path d="M211 45Q211 38 219 36" fill="none" stroke="#FFF" strokeWidth="5" />
      <path d="M221 67V55L215 50M221 55L227 50" fill="none" stroke="#BF6615" strokeWidth="3" />
      <rect x="212" y="65" width="18" height="11" rx="5" fill="#95EAFF" stroke="#10244A" strokeWidth="3" />
    </g>
  )
}

/** His tail doubles as a pillow, with the tips of both paws resting on it. */
export function Nap({ id }: { id: string }) {
  return (
    <g stroke="#112953" strokeWidth="3.5">
      <path d="M63 216C69 193 87 208 115 209C169 213 181 189 199 208C215 231 165 244 120 242C93 242 56 236 63 216Z" fill={`url(#${id}-tail)`} />
      <path d="M91 207Q82 217 84 235L104 239Q103 220 111 211ZM138 212Q135 220 139 240L159 238Q152 228 157 209Z" fill={`url(#${id}-cream)`} stroke="none" />
      {[94, 169].map(x => (
        <g key={x} transform={`translate(${x} 205)`}>
          <path d="M-16 3C-15-16 14-16 16 3Q16 12 0 11Q-16 12-16 3Z" fill={`url(#${id}-dark)`} />
          <path d="M-5 8V4M4 8V4" stroke="#80A3D7" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}
