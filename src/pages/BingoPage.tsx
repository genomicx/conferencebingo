import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { BingoCard } from '../components/BingoCard'
import { PresetSelector } from '../components/PresetSelector'
import { ShareButton, copy } from '../components/ShareButton'
import { FieldNote } from '../components/Souvenirs'
import { PRESETS } from '../bingo/presets'
import {
  generateConferenceCard, generateNumberCard, generateRandomSeed, SEED_WORDS,
  saveCheckedState, loadCheckedState,
} from '../bingo/engine'
import { download } from '../bingo/export'
import { cardPath, phrases, readSettings, type Settings } from '../bingo/links'

function storageList({mode, preset, custom}: Settings) {
  if (mode === 'number') return 'generic'
  return custom ? 'custom-' + JSON.stringify(custom) : preset
}

function load(settings: Settings) {
  return loadCheckedState(settings.mode, storageList(settings), settings.seed)
}

interface BingoPageProps {
  draft?: string
  setDraft: (value: string) => void
}

export function BingoPage({ draft, setDraft }: BingoPageProps) {
  const navigate = useNavigate()
  const { state } = useLocation()
  // A history entry survives reload and About, but is never copied into a shared number link.
  const [initial] = useState(() => {
    const result = readSettings()
    if (result.settings.mode === 'number' && !result.error && state?.conference) {
      const { preset, custom } = state.conference
      return { ...result, settings: { ...result.settings, preset, custom } as Settings }
    }
    return result
  })
  const [settings, setSettings] = useState(initial.settings)
  const [error, setError] = useState(initial.error)
  const [previous, setPrevious] = useState<Settings>()
  const [confirmation, setConfirmation] = useState('')
  const [duplicates, setDuplicates] = useState<string[]>()
  const heading = useRef<HTMLHeadingElement>(null)
  const { mode, preset, seed, custom } = settings
  const [seedInput, setSeedInput] = useState(seed)
  const [checkedCells, setChecked] = useState(() => load(settings))
  const text = draft ?? custom?.join('\n') ?? ''
  const [status, setStatus] = useState('')
  const [exportError, setExportError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [open, setOpen] = useState(() => !matchMedia('(max-width: 800px)').matches)
  const editor = useRef<HTMLDetailsElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const title = mode === 'number' ? 'Number Bingo' : custom ? 'Custom conference' : PRESETS[preset].name
  const items = useMemo(() => mode === 'number'
    ? generateNumberCard(seed)
    : generateConferenceCard(seed, preset, custom)!, [mode, seed, preset, custom])
  const longLines = useMemo(() => custom && mode === 'conference'
    ? custom.flatMap((line, i) => line.length > 75 && items.includes(line) ? [i + 1] : [])
    : [], [custom, mode, items])

  useEffect(() => {
    if (!error) {
      const path = cardPath(settings)
      if (path !== location.pathname + location.search + location.hash) {
        const conference = settings.mode === 'number' ? { preset: settings.preset, custom: settings.custom } : undefined
        navigate(path, { replace: true, state: conference ? { conference } : null })
      }
    }
  }, [settings, error, navigate])

  useEffect(() => {
    function restore() {
      const { settings: next, error: issue } = readSettings()
      setError(issue)
      setExportError('')
      setPrevious(undefined)
      setConfirmation('')
      setDuplicates(undefined)
      setStatus('')
      setSettings(next)
      setSeedInput(next.seed)
      setChecked(load(next))
      setDraft(next.custom?.join('\n') || '')
    }
    window.addEventListener('hashchange', restore)
    return () => window.removeEventListener('hashchange', restore)
  }, [setDraft])

  function change(patch: Partial<Settings>) {
    setError('')
    setPrevious(undefined)
    setExportError('')
    setConfirmation('')
    const next = { ...settings, ...patch }
    setSettings(next)
    if (patch.seed !== undefined) setSeedInput(next.seed)
    setChecked(load(next))
  }

  function randomCard() {
    const choices = SEED_WORDS.filter(word => word !== seed)
    let next: string
    do {
      next = choices.splice(Math.floor(Math.random() * choices.length), 1)[0]
    } while (choices.length && load({ ...settings, seed: next }).size)
    change({ seed: next })
    if (!error) setPrevious(settings)
  }

  function mark(next: Set<number>) {
    setChecked(next)
    if (!saveCheckedState(mode, storageList(settings), seed, next)) {
      toast('Storage is unavailable. Marks will last until you reload.', { id: 'storage' })
    }
  }

  function chooseList(id: string, list?: string[]) {
    change({ preset: id, custom: list })
    setStatus('')
    setDuplicates(undefined)
    if (list) {
      setDraft(list.join('\n'))
      setConfirmation(list.length + ' custom phrases in use.')
      if (matchMedia('(max-width: 800px)').matches) setOpen(false)
      requestAnimationFrame(() => {
        heading.current?.focus({ preventScroll: true })
        heading.current?.scrollIntoView({ block: 'nearest' })
      })
    }
    if (editor.current) editor.current.open = false
  }

  function applyList() {
    const list = phrases(text)
    const seen = new Set<string>()
    const unique = list.filter(line => {
      const key = line.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    if (unique.length !== list.length) {
      setDuplicates(unique)
      setStatus(`Found ${unique.length} distinct phrases and ${list.length - unique.length} repeats. You need 24 distinct phrases.`)
    } else if (list.length < 24) {
      setStatus(`Found ${list.length} phrases. Add at least ${24 - list.length} more.`)
    } else chooseList(preset, list)
  }

  async function readFile(input?: File) {
    if (!input) return
    setDuplicates(undefined)
    try {
      if (!/\.txt$/i.test(input.name)) throw new Error()
      setDraft(await input.text())
      setStatus('Check the list, then choose Use phrases.')
    } catch {
      setStatus('Choose a readable .txt file or paste your phrases.')
    }
  }

  async function save(format: 'png' | 'pdf') {
    setExportError('')
    setExporting(true)
    try {
      await download(format, { mode, preset: custom ? 'custom' : preset, seed, items, checkedCells }, title, mode === 'conference' ? custom : undefined)
    } catch (cause) {
      setExportError(cause instanceof RangeError ? cause.message : 'Download unavailable. Choose Print to save a PDF.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="game">
      <aside>
        <FieldNote subject={mode === "number" ? "number" : custom ? "custom" : preset} />
        <details id="settings" open={open} onToggle={e => setOpen(e.currentTarget.open)}>
          <summary>Card settings</summary>
          <fieldset id="controls">
            <div className="mode-tabs">
              {(['conference', 'number'] as const).map(value => (
                <button key={value} className="mode-tab" data-mode={value} aria-pressed={mode === value}
                  onClick={() => change({ mode: value })}>{value === 'conference' ? 'Conference' : 'Numbers'}</button>
              ))}
            </div>
            <div id="custom-section" hidden={mode === 'number'}>
              <PresetSelector value={custom ? 'custom' : preset} onChange={id => chooseList(id)} />
              <details id="custom-body" ref={editor}>
                <summary>Custom phrases</summary>
                <label htmlFor="custom-textarea">Enter at least 24 phrases, one per line.</label>
                <textarea id="custom-textarea" rows={5} value={text} onChange={e => { setDraft(e.target.value); setStatus(''); setDuplicates(undefined) }} />
                <button id="custom-drop" onClick={() => file.current?.click()}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => { e.preventDefault(); readFile(e.dataTransfer.files[0]) }}>
                  Drop or choose a .txt file
                </button>
                <input type="file" id="custom-file-input" accept=".txt" hidden ref={file}
                  onChange={e => { readFile(e.target.files?.[0]); e.target.value = '' }} />
                <p>Anyone with the link can read the full list.</p>
                <div id="custom-status" role="status">{status}</div>
                <div className="row">
                  {duplicates && <button onClick={() => {
                    setDraft(duplicates.join('\n'))
                    setStatus(duplicates.length < 24 ? `Add ${24 - duplicates.length} more distinct phrases.` : 'Repeats removed. Choose Use phrases to apply.')
                    setDuplicates(undefined)
                  }}>Remove repeats</button>}
                  <button id="use-custom-btn" onClick={applyList}>Use phrases</button>
                  <button id="reset-custom-btn" onClick={() => chooseList(preset)}>Use preset</button>
                </div>
              </details>
            </div>
            <form className="row" onSubmit={e => {
              e.preventDefault()
              change({ seed: seedInput.trim().toUpperCase() || generateRandomSeed() })
            }}>
              <label htmlFor="seed-input">Card code</label>
              <input id="seed-input" value={seedInput} onChange={e => setSeedInput(e.target.value)}
                aria-describedby="code-help" maxLength={20} autoComplete="off" spellCheck={false} placeholder="Random" />
              <button id="generate-btn">Apply code</button>
            </form>
            <p id="code-help" role="status">{seedInput.trim().toUpperCase() === seed
              ? 'Open a layout for this list.'
              : `Not applied. This card and its link still use ${seed}.`}</p>
            <button id="new-card-btn" className="primary" onClick={randomCard}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-4-4 4 4-4 4"/></svg>
              New random card
            </button>
          </fieldset>
        </details>
      </aside>
      <section aria-labelledby="card-name">
        {error && <div className="notice">
          <p role="alert">{error}</p>
          <button onClick={() => change({ mode: 'conference', preset: 'generic', custom: undefined })}>Use Generic Conference</button>
        </div>}
        <div hidden={!!error}>
          {previous && <div className="row undo">
            <span>New card</span>
            <button onClick={() => change(previous)}>Undo shuffle</button>
          </div>}
          <div className="row heading">
            <h2 id="card-name" ref={heading} tabIndex={-1}>{title}</h2>
            <button id="seed-display" aria-label={`Copy code ${seed}`} title="Use this code with the same list" onClick={() => copy(seed, 'code')}>
              <span id="seed-code">{seed}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5V3H3v13h2"/></svg>
            </button>
          </div>
          <p className="quick-rule">Tap to mark. Five in a row wins.</p>
          {confirmation && <p className="card-note" role="status">{confirmation}</p>}
          {longLines.length > 0 && <p className="card-note" role="status">
            {longLines.length === 1 ? 'A long phrase' : 'Long phrases'} on {longLines.length === 1 ? 'line' : 'lines'} {longLines.join(', ')} may span multiple printed pages.
            Shorten them in Custom phrases for a one-page card.
          </p>}
          <button className="skip-grid" onClick={() => document.getElementById('share-btn')?.focus()}>
            Skip to sharing and printing
          </button>
          <BingoCard items={items} mode={mode} checkedCells={checkedCells} onToggleCell={i => {
            const next = new Set(checkedCells)
            if (next.has(i)) next.delete(i)
            else next.add(i)
            mark(next)
          }} onReset={() => { if (confirm('Clear all marks on this card?')) mark(new Set()) }} />
          <div className="row actions">
            <ShareButton />
            <button id="print-btn" onClick={() => window.print()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6M6 17H2V9h20v8h-4M6 14h12v7H6zM18 12h1"/></svg>Print</button>
            <button id="export-pdf-btn" disabled={exporting} onClick={() => save('pdf')}>PDF</button>
            <button id="export-png-btn" disabled={exporting} onClick={() => save('png')}>PNG</button>
          </div>
          {exportError && <p role="alert" className="card-note">{exportError}</p>}
          <p className="card-note">Use the code with the same list. Copy link shares the {custom && mode === 'conference' ? 'full custom list' : 'list'} and code without your marks.</p>
        </div>
      </section>
    </div>
  )
}
