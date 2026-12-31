function Sketch({ subject }: { subject: string }) {
  switch (subject) {
    case 'amr2026':
      return <>
        <g transform="translate(93 88) rotate(-18)">
          <circle r="61" />
          <path d="M-74 -1A74 74 0 0 1 -24 -70L-27 -77L-5 -64L-20 -47L-21 -53A57 57 0 0 0 -57 -1Z" fill="#bde4d1"/>
          <path d="M10 -73A74 74 0 0 1 73 10L81 11L61 29L48 6L56 7A57 57 0 0 0 8 -56Z" fill="#ebf76c" stroke="var(--pen)"/>
          <path d="M36 65A74 74 0 0 1 -55 49L-61 54L-63 28L-39 34L-44 39A57 57 0 0 0 28 50Z" fill="#bde4d1"/>
          <path d="M-68 12l11 -2m-9 10 11 -4m107 22 9 7m-15 0 8 8"/>
        </g>
        <path className="annotation" d="M245 79Q230 35 165 45l10 -9m-10 9 11 5" stroke="var(--pen)"/>
        <text className="annotation" x="171" y="99">resistance</text>
        <text className="annotation" x="198" y="122">gene</text>
        <text className="annotation" x="59" y="93" transform="rotate(-7 93 88)">plasmid</text>
      </>
    case 'abphm':
      return <>
        <g transform="rotate(-5 130 90)">
          <path d="M15 88H45V46H85V26H170M85 46V66H117V51H170M117 66V81H170M45 88V132H95V116H170M95 132V148H170"/>
          {[26,51,81,116,148].map(y => <circle key={y} cx="170" cy={y} r="7" fill={y === 51 || y === 81 ? '#ebf76c' : '#bde4d1'}/>)}
          <path className="annotation" d="M187 42q13 0 10 15q0 9 9 9q-9 0 -9 10q3 15 -10 15" stroke="var(--pen)"/>
          <text className="annotation" x="211" y="73">clade</text>
        </g>
      </>
    case 'number':
      return <>
        {[[67,103,7,-12],[144,62,42,8],[208,116,63,-9]].map(([x,y,n,angle]) =>
          <g key={n} transform={`translate(${x} ${y}) rotate(${angle})`}>
            <circle r="46" fill={n === 42 ? '#ebf76c' : '#bde4d1'}/>
            <circle r="32" fill="#fffef6"/>
            <path d="M-34 -19q6 -12 19 -16"/>
            <text textAnchor="middle" y="13" style={{ fontSize: 42, fill: '#2653a0' }}>{n}</text>
          </g>)}
      </>
    default:
      return <>
        <g transform="rotate(-9 118 100)">
          <path d="M69 4l41 55h17L87 3m73 9-34 47h-15l34-50" fill="#bde4d1"/>
          <rect x="36" y="54" width="165" height="107" rx="8" fill="#bde4d1"/>
          <rect x="42" y="84" width="153" height="70" rx="4" fill="#fffef6"/>
          <rect x="101" y="48" width="34" height="17" rx="5" fill="#fffef6"/>
          <circle cx="74" cy="108" r="11" fill="#deef94"/>
          <path d="M55 139q16 -36 38 0Z" fill="#deef94"/>
          <path d="M109 127l67 -1m-66 12 45 -1"/>
          <text className="annotation" x="110" y="114" style={{ fill: '#2653a0' }}>Hello!</text>
        </g>
        <path d="M215 67l11 -18m-3 29 27 -9m-25 20 16 6" stroke="var(--pen)"/>
      </>
  }
}

export function FieldNote({ subject }: { subject: string }) {
  return (
    <div className="field-note">
      <svg className="science" aria-hidden="true" viewBox="0 0 280 180" fill="none" stroke="#185a5e" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <Sketch subject={subject} />
      </svg>
      <div>
        <strong>Five in a row!</strong>
        <p>Five across, down or diagonally wins. The centre is free. Tap again to unmark.</p>
      </div>
    </div>
  )
}
