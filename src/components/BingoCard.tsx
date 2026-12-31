import { useState } from 'react'
import { WINNING_LINES, type BingoMode } from '../bingo/engine'

interface BingoCardProps {
  items: (string | number)[]
  checkedCells: Set<number>
  mode: BingoMode
  onToggleCell: (index: number) => void
  onReset?: () => void
}

export function BingoCard({ items, checkedCells, mode, onToggleCell, onReset }: BingoCardProps) {
  const [list, setList] = useState(false)
  const lines = WINNING_LINES.filter(line => line.every(i => i === 12 || checkedCells.has(i)))
  const won = new Set(lines.flat())
  return (
    <div data-testid="bingo-card">
      {(onReset || lines.length > 0) && (
        <div className="row progress">
          <strong id="bingo-banner" role={lines.length ? 'alert' : 'status'} className={lines.length ? 'won' : ''}>
            {lines.length ? `Bingo! ${lines.length} ${lines.length === 1 ? 'line' : 'lines'}` : `${checkedCells.size} of 24 marked`}
          </strong>
          <button id="reset-btn" disabled={!checkedCells.size} onClick={onReset}>Clear marks</button>
          <button id="view-btn" onClick={() => setList(!list)}>{list ? 'Grid view' : 'List view'}</button>
        </div>
      )}
      <div id="bingo-grid" className={list ? 'list' : ''} role="group" aria-label="Bingo card">
        {[...'BINGO'].map(letter => <div className="bingo-header-cell" key={letter}>{letter}</div>)}
        {items.map((item, i) => {
          const classes = 'bingo-cell' + (won.has(i) ? ' winning' : '')
          if (i === 12) return (
            <div key={i} className={classes + ' free-space checked'}>
              <svg aria-hidden="true" viewBox="0 0 32 32"><path d="M16 1l4.7 9.5L31 12l-7.5 7.3L25 30l-9-5-9 5 1.5-10.7L1 12l10.3-1.5z"/></svg>FREE
            </div>
          )
          return (
            <button key={i} className={classes + (mode === 'number' ? ' number-mode' : '') + (checkedCells.has(i) ? ' checked' : '')}
              aria-pressed={checkedCells.has(i)} onClick={() => onToggleCell(i)}>{item}</button>
          )
        })}
      </div>
    </div>
  )
}
