/** Swap depth at the top of the arc and under the shoes, with both ends on the grips. */
export function JumpRope({ behind = false }: { behind?: boolean }) {
  return (
    <g className={behind ? 'pip-rope-back' : 'pip-rope-front'}>
      <path className="pip-cord" d="M43 173C3 173 18 11 135 11S267 173 227 173"
        fill="none" stroke="#32BBC9" strokeWidth="4.5" strokeLinecap="round" />
    </g>
  )
}

export function Kettlebell({ id }: { id: string }) {
  return (
    <g strokeLinejoin="round">
      <path d="M118 181C109 148 111 149 135 149S161 148 152 181" stroke="#162D4E" strokeWidth="9" fill="none" />
      <path d="M121 148H149" stroke="#779AC2" strokeWidth="2.5" />
      <path d="M118 202C100 182 114 164 135 164S170 182 152 202Z" fill={`url(#${id}-dark)`} stroke="#102843" strokeWidth="2" />
      <path d="M115 184Q116 174 125 172" stroke="#769EC9" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="135" cy="184" r="11" fill="#20375A" stroke="#73CEE9" strokeWidth="2" />
      <path d="M127 181L135 185L143 181L135 190Z" fill="#B8EFFF" />
    </g>
  )
}

export function Basketball() {
  return (
    <>
      <ellipse className="pip-ball-shadow" cx="215" cy="238" rx="18" ry="4" opacity=".22" fill="#12294C" />
      <g className="pip-ball">
        <g stroke="#793E2E" strokeWidth="2" fill="none">
          <circle cx="215" cy="165" r="22" fill="#FF9848" />
          <path d="M195 172A22 22 0 0 0 228 148A22 22 0 0 1 195 172" fill="#D46232" stroke="none" />
          <path className="pip-ball-seams" d="M193 165H237M215 143V187M201 148Q219 165 201 182M229 148Q211 165 229 182" />
          <path d="M207 149L211 147" stroke="#FFE9A9" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      </g>
    </>
  )
}

/** The wrist rotates around the grip, independent of the elbow. */
export function Bottle() {
  return (
    <g className="pip-bottle">
      <path d="M85 161V153H93V161" fill="#182E50" />
      <rect x="82" y="156" width="14" height="6" rx="2" fill="#87E7ED" />
      <path d="M79 167Q79 163 89 163Q99 163 99 167L103 174V208Q103 213 97 213H81Q75 213 75 208V174Z"
        fill="#42C4D0" stroke="#154E75" strokeWidth="2" />
      <path d="M94 168L100 176V207Q100 210 94 210H80Q94 205 94 186Z" fill="#1A91AC" />
      <rect x="76" y="161" width="26" height="7" rx="3" fill="#1F3C62" />
      <path d="M81 176V183" stroke="#B9FFFF" strokeWidth="4" strokeLinecap="round" />
      <path d="M77 185Q94 182 98 189Q102 197 96 201Q88 205 77 200Z" fill="#1C3355" />
      <path d="M94 191H89M95 196H90" stroke="#759ABF" strokeWidth="2" strokeLinecap="round" />
    </g>
  )
}

export function Trophy({ id }: { id: string }) {
  return (
    <g className="pip-cup" strokeLinejoin="round">
      <path d="M72 136H61Q59 157 82 159M106 136H117Q119 157 96 159" fill="none" stroke="#DD953A" strokeWidth="5" />
      <path d="M84 162H94V175L104 180H74L84 175Z" fill="#E69936" />
      <path d="M69 131H109Q109 165 89 167Q69 165 69 131Z" fill={`url(#${id}-gold)`} stroke="#C8812E" strokeWidth="2" />
      <path d="M76 137Q76 148 80 152" fill="none" stroke="#FFFFDC" strokeWidth="3" strokeLinecap="round" />
      <path d="M89 139L96 147L89 155L82 147Z" fill="#B86E2F" />
      <rect x="66" y="127" width="46" height="7" rx="3" fill="#FFDE7C" stroke="#C8812E" strokeWidth="1.5" />
      <rect x="71" y="179" width="36" height="11" rx="3" fill="#152B4E" />
      <path d="M80 184H98" stroke="#FFDE7C" strokeWidth="4" strokeLinecap="round" />
      <path className="pip-glint" d="M73 115L76 126L87 129L76 132L73 143L70 132L59 129L70 126Z" fill="#FFFFEA" />
    </g>
  )
}

export function FinishTape() {
  return (
    <g>
      {[false, true].map(right => (
        <g key={String(right)} transform={right ? 'translate(270 0) scale(-1 1)' : undefined}>
          <g className="pip-tape">
            <path d="M12 148Q84 162 135 162V178Q74 177 12 164Z" fill="#E35056" />
            <path d="M12 150Q84 164 135 164" fill="none" stroke="#FFB8AA" strokeWidth="3" />
            <path d="M24 157L33 161L24 163M44 161L53 165L44 167M64 164L73 168L64 170" fill="#FFF5EA" />
          </g>
        </g>
      ))}
    </g>
  )
}

export function ChalkCloud() {
  return (
    <g fill="#E8F7FF">
      {[false, true].map(right => (
        <g key={String(right)} transform={right ? 'translate(270 0) scale(-1 1)' : undefined}>
          <g className="pip-dust-cloud">
            <circle cx="117" cy="162" r="13" /><circle cx="99" cy="170" r="11" /><circle cx="110" cy="178" r="9" />
            <circle cx="118" cy="147" r="6" /><circle cx="97" cy="152" r="7" />
          </g>
          <path className="pip-chalk-specks" d="M74 147h1M93 128h1M114 195h1M72 182h1M103 154h1M122 137h1M88 161h1"
            fill="none" stroke="#F5FCFF" strokeWidth="5" strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}
