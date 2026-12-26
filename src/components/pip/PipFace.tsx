import { stripeCount } from '../../config/pip/growth'
import type { PipVisualMood } from './types'

type Side = 'left' | 'right'

function Ear({ id, side }: { id: string; side: Side }) {
  return (
    <g className={`pip-ear pip-ear--${side}`} data-part={`ear-${side}`}>
      <g transform={side === 'right' ? 'translate(270 0) scale(-1 1)' : undefined}>
        <path d="M82 72C69 62 63 44 66 28Q67 22 74 23C91 25 105 34 112 48Z" fill={`url(#${id}-dark)`} />
        <path d="M82 60Q72 47 73 31Q91 35 100 48Z" fill="#5379A4" />
        <path d="M85 63Q74 51 75 36L84 45L83 39Q95 44 100 53Z" fill="#BCDFF8" />
      </g>
    </g>
  )
}

function Eye({ side, focused }: { side: Side; focused: boolean }) {
  return (
    <g transform={`translate(${side === 'left' ? 110 : 160} 88)`}>
      <g className={`pip-eye pip-eye--${side}`}>
        <g transform={side === 'right' ? 'scale(-1 1)' : undefined}>
          <path d={focused ? 'M-8-4Q-8-9 7-4C10 11-10 11-8-4Z' : 'M-8-2C-8-12 8-11 8-2C9 11-9 11-8-2Z'} fill="#102039" />
          <path d="M-6 1Q0 6 6 0C6 8-5 9-6 1Z" fill="#244B79" />
        </g>
        <circle cx="-2.5" cy={focused ? -2 : -4} r="2.2" fill="#F1F9FF" />
      </g>
      <path className={`pip-lid pip-lid--${side}`} d="M-8 2Q0-4 8 2" stroke="#172B46" strokeWidth="3.6" strokeLinecap="round" fill="none" />
    </g>
  )
}

function Headband({ build }: { build: number }) {
  const stripes = stripeCount(build)
  return (
    <g data-part="headband">
      <path d="M78 63Q131 44 192 62L193 74Q140 57 77 76Z" fill="#244E82" opacity=".28" />
      <path d="M79 58Q130 39 191 57L194 70Q134 54 76 72Z" fill="#B8EFFF" />
      <path d="M78 62L79 58Q130 39 191 57Q135 43 78 62" fill="#E5FAFF" />
      <path d="M76 72L77 66Q89 61 102 61L96 64Q107 61 117 62Q97 65 76 72M194 70L191 57L176 54L184 60L173 59L187 68Z" fill="#8BD9F6" />
      {Array.from({ length: stripes }, (_, index) => (
        <g key={index} fill="#326CAC" transform={`translate(0 ${index * index * 0.48})`}>
          <path d="M116 53L121 53L124 61L119 61Z" transform={`translate(${-9 * index} 0)`} />
          <path d="M154 53L149 53L146 61L151 61Z" transform={`translate(${9 * index} 0)`} />
        </g>
      ))}
      <path d="M135 50L142 56L135 63L128 56Z" fill="#326CAC" />
      <path d="M128 56L135 50L142 56L135 54Z" fill="#599ED2" />
    </g>
  )
}

export function PipFace({ id, mood, build }: { id: string; mood: PipVisualMood; build: number }) {
  const happy = ['love', 'bounce', 'peekaboo', 'heart-hug', 'dance'].includes(mood)
  const grin = happy || ['cheer', 'celebrate', 'victory-dance', 'high-five', 'clap', 'idea', 'jacks', 'trophy', 'finish-line'].includes(mood)
  const focused = ['box', 'flex', 'lift', 'strong-finish', 'squat', 'dribble', 'chalk'].includes(mood)
  const relaxed = ['sleep', 'stretch', 'yawn', 'breathe', 'sip'].includes(mood)

  return (
    <>
      <Ear id={id} side="left" />
      <Ear id={id} side="right" />
      <g className="pip-band-ties" data-part="band-ties">
        <path d="M185 61Q205 62 224 77L211 79L216 86Q204 78 187 73Z" fill="#8BD9F6" />
        <path d="M188 60Q208 49 232 54L223 60L228 65Q210 62 193 69Z" fill="#BAEFFF" />
        <path d="M190 64Q200 59 214 58Q205 60 196 67Z" fill="#8BD9F6" />
      </g>
      {/* Broad cheeks and a low brow keep the face legible at card size. */}
      <path d="M80 60Q88 41 110 35L105 32Q114 29 125 31Q136 24 151 24L146 30Q157 28 166 32L161 35Q182 41 190 59C195 75 194 80 204 92L196 91Q199 100 207 106L193 108L197 113L182 115Q167 138 135 139Q103 138 88 115L73 113L77 108L63 106Q71 99 74 91L66 92C76 79 75 73 80 60Z" fill={`url(#${id}-coat)`} />
      <path d="M84 55Q95 40 120 37L116 34Q126 36 141 29L137 34L153 33Q123 40 118 46Z" fill="#85C7FF" opacity=".65" />
      <path d="M135 139Q104 138 88 115L73 113L82 109L73 107L90 98Q135 114 180 98L197 107L188 109L197 113L182 115Q167 138 135 139" fill="#275A94" opacity=".6" />
      <path d="M78 98C86 94 87 80 101 76C117 71 123 85 125 93L120 105Q135 97 150 105L145 93C147 85 153 71 169 76C183 80 184 94 192 98L181 99L184 103L164 112H106L86 103L89 99Z" fill={`url(#${id}-cream)`} />
      <path d="M90 92Q102 102 117 96Q115 103 100 110L93 108L98 104ZM180 92Q168 102 153 96Q155 103 170 110L177 108L172 104Z" fill="#326CAC" />
      <path d="M84 103Q97 110 105 107C115 104 122 98 135 98C149 98 155 105 165 107Q173 110 186 103L174 114L178 114Q162 135 135 135Q108 135 92 114L96 114Z" fill={`url(#${id}-cream)`} />
      <Headband build={build} />
      <g className="pip-brows" fill="#203A58">
        <path d={focused ? 'M95 71Q105 70 118 76L119 79Q103 77 95 71' : 'M95 74Q101 67 116 71Q119 72 118 75Q104 71 95 74'} />
        <path className="pip-brow--right" d={focused ? 'M175 71Q165 70 152 76L151 79Q167 77 175 71' : 'M175 74Q167 68 154 72Q151 73 152 76Q167 72 175 74'} />
      </g>
      <g className="pip-gaze" data-part="eyes">
        {relaxed || happy ? (
          <path d={relaxed ? 'M101 89Q110 96 119 89M151 89Q160 96 169 89' : 'M101 90Q110 78 119 90M151 90Q160 78 169 90'} fill="none" stroke="#172B46" strokeWidth="3.7" strokeLinecap="round" />
        ) : (
          <g className="pip-eye-drift"><Eye side="left" focused={focused} /><Eye side="right" focused={focused} /></g>
        )}
      </g>
      <g data-part="mouth">
        <path d="M126 105Q135 101 144 105C145 109 139 113 135 114C131 113 125 109 126 105Z" fill="#102039" />
        <path d="M128 106Q134 103 140 105L131 107Z" fill="#5379A4" />
        {mood === 'yawn' ? (
          <g className="pip-yawn-mouth">
            <ellipse cx="135" cy="122" rx="6" ry="7.5" fill="#16253E" />
            <path d="M131 126Q135 123 139 126Q135 131 131 126" fill="#F1A8BD" />
          </g>
        ) : grin ? (
          <g className="pip-smile">
            <path d="M122 116Q135 120 148 115C143 130 128 130 122 116Z" fill="#16253E" />
            <path d="M128 123Q136 119 143 122Q136 129 128 123" fill="#F1A8BD" />
          </g>
        ) : mood === 'sleep' || mood === 'breathe' || mood === 'sip' ? (
          <ellipse className="pip-snore" cx="135" cy="121" rx="3" ry="3.5" fill="#284A70" />
        ) : (
          <path className="pip-smile" d={mood === 'think' ? 'M128 121Q133 118 139 120' : 'M125 118Q135 125 146 116'} fill="none" stroke="#203A58" strokeWidth="2.8" strokeLinecap="round" />
        )}
      </g>
    </>
  )
}
