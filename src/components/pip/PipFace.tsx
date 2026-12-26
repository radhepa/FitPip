import type { PipVisualMood } from './types'

function Ear({ id, side }: { id: string; side: 'left' | 'right' }) {
  return (
    <g className={`pip-ear pip-ear--${side}`} data-part={`ear-${side}`}>
      <g transform={side === 'right' ? 'translate(270 0) scale(-1 1)' : undefined}>
        <path d="M67 86Q48 67 54 34Q55 24 66 26C86 29 100 42 106 61Z" fill={`url(#${id}-dark)`} stroke="#112953" strokeWidth="3.5" />
        <path d="M61 52Q57 27 68 31Q80 33 89 42Q76 36 68 36Q62 36 61 52" fill="#709BCD" />
        <path d="M70 76Q58 55 64 40Q83 44 94 63Z" fill={`url(#${id}-ear)`} />
        <path d="M70 74L65 59L74 62L71 51Q84 55 90 66Z" fill="#FFFAED" />
      </g>
    </g>
  )
}

function Eye({ id, x, side }: { id: string; x: number; side: 'left' | 'right' }) {
  return (
    <g transform={`translate(${x} 109)`}>
      <g className={`pip-eye pip-eye--${side}`}>
        <ellipse cy="1" rx="14" ry="16.5" fill="white" />
        <ellipse rx="13" ry="16" fill={`url(#${id}-iris)`} stroke="#0B1C40" strokeWidth="2.5" />
        <ellipse cy="-2" rx="10.8" ry="12" fill="#0C1A39" />
        <path d="M-10 7Q-2 17 10 6Q6 15 0 14Q-7 14-10 7" fill="#79F6FF" opacity=".8" />
        <circle cx="-5" cy="-6" r="4.7" fill="#fff" />
        <circle cx="5" cy="4" r="2.3" fill="#C7FDFF" />
        <circle cx="3" cy="-10" r="1.3" fill="#fff" />
      </g>
      <path className={`pip-lid pip-lid--${side}`} d="M-11 3Q0-12 11 3" stroke="#10244A" strokeWidth="5" strokeLinecap="round" fill="none" />
    </g>
  )
}

function Headband({ id }: { id: string }) {
  return (
    <g data-part="headband" strokeLinejoin="round">
      <path d="M62 76Q135 46 208 76L210 95Q135 64 60 95Z" fill="#113983" opacity=".38" />
      <path d="M62 71Q135 42 208 71L210 90Q135 59 60 90Z" fill={`url(#${id}-band)`} stroke="#125094" strokeWidth="2.8" />
      <path d="M65 74Q135 47 205 74" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" opacity=".9" />
      <path d="M62 85Q135 55 208 85" fill="none" stroke="#168EF1" strokeWidth="2" />
      <path d="M135 53L149 66L135 80L121 66Z" fill="#174897" stroke="#D9FEFF" strokeWidth="1.7" />
      <path d="M135 55L139 62L146 66L139 70L135 78L131 70L124 66L131 62Z" fill={`url(#${id}-gold)`} />
      <path className="pip-band-glint" d="M134 57L136 64L143 66L136 68L134 75L132 68L125 66L132 64Z" fill="white" />
    </g>
  )
}

export function PipFace({ id, mood }: { id: string; mood: PipVisualMood }) {
  const happy = ['cheer', 'bounce', 'love', 'celebrate', 'dance', 'peekaboo', 'victory-dance', 'heart-hug', 'clap', 'medal'].includes(mood)
  const asleep = mood === 'sleep'
  const relaxed = asleep || mood === 'stretch' || mood === 'yawn' || mood === 'breathe'
  const focused = ['flex', 'strong-finish', 'box', 'lift'].includes(mood)
  const grin = happy || ['jog', 'high-five', 'idea', 'lift'].includes(mood)
  return (
    <>
      <Ear id={id} side="left" />
      <Ear id={id} side="right" />
      <g className="pip-band-ties" data-part="band-ties" strokeLinejoin="round" stroke="#16518F" strokeWidth="2.5">
        <path d="M201 78Q222 86 233 106L217 105Q210 91 199 89Z" fill="#42C9FC" />
        <path d="M201 78Q220 69 243 78L235 84L240 91Q222 86 202 89Z" fill={`url(#${id}-band)`} />
        <path d="M212 80Q221 77 235 79" stroke="#F1FFFF" strokeLinecap="round" fill="none" />
      </g>
      <g strokeLinejoin="round">
        <path d="M64 82Q70 47 108 37L101 31Q116 28 128 34Q135 27 150 24L146 33Q160 31 171 36L164 39Q200 49 206 82L211 98L220 109L213 111Q219 120 221 123L211 124Q207 136 196 141Q174 166 135 166T74 141Q63 136 59 124L49 123L57 111L50 109L59 98Z" fill={`url(#${id}-coat)`} stroke="#102F62" strokeWidth="3.5" />
        <path d="M77 62Q89 44 117 39L111 34L129 38L144 29L140 39L160 37Q130 44 110 43Q95 46 77 62" fill="#ABEAFF" opacity=".9" />
        <path d="M94 56Q108 46 120 48M125 45L129 45" stroke="#E1FBFF" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".8" />
        <path d="M56 120L68 118L65 122L85 119L100 143Q78 144 69 134L76 135L62 125Z" fill="#2665BE" />
        <path d="M214 120L202 118L205 122L185 119L170 143Q192 144 201 134L194 135L208 125Z" fill="#1A57AF" />
        <path d="M71 109C74 92 88 80 103 81C119 81 126 97 123 115L119 126Q135 118 151 126L147 115C144 97 151 81 167 81C182 80 196 92 199 109Q199 120 191 126L204 125L198 133L202 132Q189 150 173 152Q157 164 135 164T97 152Q81 150 68 132L72 133L66 125L79 126Q71 120 71 109" fill={`url(#${id}-cream)`} />
        <path d="M78 116Q93 130 112 123L101 144L95 134L91 136Z M192 116Q177 130 158 123L169 144L175 134L179 136Z" fill="#3071C1" />
        <path d="M95 139C104 124 121 121 135 127C149 121 166 124 175 139C164 163 106 163 95 139Z" fill="#FFFCF3" />
        <g className="pip-blush">
          <ellipse cx="83" cy="128" rx="11.5" ry="6.5" fill="#FF91A4" />
          <ellipse cx="187" cy="128" rx="11.5" ry="6.5" fill="#FF91A4" />
          <path d="M79 126L77 130M85 126L83 130M185 126L183 130M191 126L189 130" fill="none" stroke="#FFD5CD" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        <g className="pip-brows" stroke="#163E78" strokeWidth="4.3" strokeLinecap="round">
          <path d={focused ? 'M92 85L111 91' : 'M92 89Q98 84 106 86'} fill="none" />
          <path className="pip-brow--right" d={focused ? 'M159 91L178 85' : 'M164 86Q172 84 178 89'} fill="none" />
        </g>
      </g>
      <g className="pip-gaze" data-part="eyes">
        {relaxed ? (
          <path d="M90 110Q101 122 113 110M157 110Q169 122 180 110" fill="none" stroke="#12294B" strokeWidth="5" strokeLinecap="round" />
        ) : happy ? (
          <path d="M89 114Q100 94 113 113M157 113Q170 94 181 114" fill="none" stroke="#112343" strokeWidth="6" strokeLinecap="round" />
        ) : (
          <g className="pip-eye-drift"><Eye id={id} x={103} side="left" /><Eye id={id} x={167} side="right" /></g>
        )}
      </g>
      <g data-part="mouth">
        <path d="M126 130C126 125 144 125 144 130Q144 134 135 137Q126 134 126 130Z" fill="#102441" />
        <path d="M130 130L135 129" stroke="#90BCD8" strokeWidth="2" strokeLinecap="round" />
        {mood === 'yawn' ? (
          <g className="pip-yawn-mouth">
            <ellipse cx="135" cy="147" rx="7" ry="10" fill="#16253E" />
            <path d="M130 151q5-4 10 0-5 6-10 0" fill="#FF879D" />
          </g>
        ) : grin ? (
          <g className="pip-smile">
            <path d="M120 140Q135 145 150 140C148 162 122 162 120 140Z" fill="#371C38" stroke="#152544" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M125 150Q135 144 145 150Q135 162 125 150" fill="#FF778B" />
            <path d="M123 142L129 143L125 147Z" fill="white" />
          </g>
        ) : asleep || mood === 'breathe' || mood === 'think' ? (
          <ellipse className="pip-snore" cx="135" cy="146" rx="4" ry="4.5" fill="#20375F" />
        ) : (
          <path className="pip-smile" d="M121 141Q128 151 135 141Q142 151 149 141" fill="none" stroke="#152B4B" strokeWidth="3.7" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </g>
      <Headband id={id} />
    </>
  )
}
