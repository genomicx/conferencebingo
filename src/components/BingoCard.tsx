import { read, write } from '../lib/storage'
import { useLayoutEffect, useRef, useState } from 'react'
import { WINNING_LINES, type BingoMode } from '../bingo/engine'

interface BingoCardProps {
  items: (string | number)[]
  checkedCells: Set<number>
  mode: BingoMode
  onToggleCell: (index: number) => void
  onReset?: () => void
}

// Optional breaks keep technical terms intact in copied text and accessible names.
const breaks = new Map([
  ['snakemake', 5], ['heterogeneity', 6], ['reproducibility', 5],
  ['transmission', 5], ['technologies', 6], ['interpretive', 5],
  ['persistence', 7], ['canonical', 5],
])

function label(item: string | number) {
  if (typeof item !== 'string') return item
  return item.split(/(\s+)/).map((token, i) => {
    const word = token.replace(/^"|"$/g, '')
    const split = breaks.get(word.toLowerCase())
    if (!split) return token
    const cut = split + token.indexOf(word)
    return <span className="term" key={i}>{token.slice(0, cut)}<span className="word-break" aria-hidden="true" />{token.slice(cut)}</span>
  })
}

export function BingoCard({ items, checkedCells, mode, onToggleCell, onReset }: BingoCardProps) {
  const [preference, setPreference] = useState(() => read('bingo-view'))
  const [narrow, setNarrow] = useState(false)
  const board = useRef<HTMLDivElement>(null)
  // Respect an explicit choice. Otherwise switch when text scaling leaves too little room.
  useLayoutEffect(() => {
    if (typeof ResizeObserver === 'undefined') return
    const element = board.current!
    const measure = () => setNarrow(element.clientWidth < 17.5 * parseFloat(getComputedStyle(document.documentElement).fontSize))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const list = preference ? preference === 'list' : narrow
  const lines = WINNING_LINES.filter(line => line.every(i => i === 12 || checkedCells.has(i)))
  const won = new Set(lines.flat())
  return (
    <div ref={board} data-testid="bingo-card" className={list ? 'list-layout' : undefined}>
      {(onReset || lines.length > 0) && (
        <div className="row progress">
          <strong id="bingo-banner" role={lines.length ? 'alert' : 'status'} className={lines.length ? 'won' : ''}>
            {lines.length ? `Bingo! ${lines.length} ${lines.length === 1 ? 'line' : 'lines'}` : `${checkedCells.size} of 24 marked`}
          </strong>
          <button id="reset-btn" disabled={!checkedCells.size} onClick={onReset}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 4v7h7M4 10a9 9 0 1 1 2 9"/></svg>Clear marks</button>
          <button id="view-btn" onClick={() => {
            write('bingo-view', list ? 'grid' : 'list')
            setPreference(list ? 'grid' : 'list')
          }}><svg aria-hidden="true" viewBox="0 0 24 24"><path d={list ? "M3 3h18v18H3zM12 3v18M3 12h18" : "M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13"}/></svg>{list ? 'Grid view' : 'Large-text list'}</button>
        </div>
      )}
      <div id="bingo-grid" className={list ? 'list' : ''} role="group" aria-label="Bingo card">
        {[...'BINGO'].map(letter => <div className="bingo-header-cell" key={letter}>{letter}</div>)}
        {items.map((item, i) => {
          const classes = 'bingo-cell' + (won.has(i) ? ' winning' : '')
          const coordinate = list && mode === 'conference' &&
            <span className="position-label">{'BINGO'[i % 5]}{Math.floor(i / 5) + 1}</span>
          if (i === 12) return (
            <div key={i} className={classes + ' free-space checked'}>
              {coordinate}
              <svg aria-hidden="true" viewBox="0 0 32 32"><path d="M16 1l4.7 9.5L31 12l-7.5 7.3L25 30l-9-5-9 5 1.5-10.7L1 12l10.3-1.5z"/></svg>FREE
            </div>
          )
          return (
            <button key={i} className={classes + (mode === 'number' ? ' number-mode' : '') + (checkedCells.has(i) ? ' checked' : '')}
              aria-pressed={checkedCells.has(i)} onClick={() => onToggleCell(i)}>
              {coordinate}
              {mode === 'number' && list && <span className="column-letter">{'BINGO'[i % 5]} </span>}
              <span className="phrase">{label(item)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
