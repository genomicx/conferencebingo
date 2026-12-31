import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { BingoCard } from '../components/BingoCard'
import { PresetSelector } from '../components/PresetSelector'
import { ShareButton, copy } from '../components/ShareButton'
import { Souvenirs } from '../components/Souvenirs'
import { PRESETS } from '../bingo/presets'
import {
  generateConferenceCard, generateNumberCard, generateRandomSeed, SEED_WORDS,
  saveCheckedState, loadCheckedState, type BingoMode,
} from '../bingo/engine'
import { download } from '../bingo/export'

interface Settings {
  mode: BingoMode
  preset: string
  seed: string
  custom?: string[]
}

function phrases(text: string) {
  return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
}

function readSettings(): Settings {
  const params = new URLSearchParams(location.search)
  const preset = params.get('preset') || 'generic'
  const items = phrases(new URLSearchParams(location.hash.slice(1)).get('phrases') || '')
  return {
    mode: params.get('mode') === 'number' ? 'number' : 'conference',
    preset: Object.prototype.hasOwnProperty.call(PRESETS, preset) ? preset : 'generic',
    seed: params.get('seed')?.trim().toUpperCase() || generateRandomSeed(),
    custom: items.length >= 24 ? items : undefined,
  }
}

function writeSettings({ mode, preset, seed, custom }: Settings) {
  const url = new URL(location.href)
  url.searchParams.set('mode', mode)
  url.searchParams.set('seed', seed)
  if (mode === 'conference' && preset !== 'generic') url.searchParams.set('preset', preset)
  else url.searchParams.delete('preset')
  if (mode === 'conference' && custom) url.hash = 'phrases=' + encodeURIComponent(custom.join('\n'))
  else if (url.hash.startsWith('#phrases=')) url.hash = ''
  history.replaceState(history.state, '', url)
}

function storageList({mode, preset, custom}: Settings) {
  if (mode === 'number') return 'generic'
  return custom ? 'custom-' + JSON.stringify(custom) : preset
}

function load(settings: Settings) {
  return loadCheckedState(settings.mode, storageList(settings), settings.seed)
}

export function BingoPage() {
  const [settings, setSettings] = useState(readSettings)
  const { mode, preset, seed, custom } = settings
  const [incomplete, setIncomplete] = useState(() => location.hash.startsWith('#phrases=') && !custom)
  const [seedInput, setSeedInput] = useState(seed)
  const [checkedCells, setChecked] = useState(() => load(settings))
  const [text, setText] = useState(custom?.join('\n') || '')
  const [status, setStatus] = useState('')
  const [exporting, setExporting] = useState(false)
  const [open, setOpen] = useState(() => !matchMedia('(max-width: 800px)').matches)
  const editor = useRef<HTMLDetailsElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const title = mode === 'number' ? 'Number Bingo' : custom ? 'Custom conference' : PRESETS[preset].name
  const items = mode === 'number' ? generateNumberCard(seed) : generateConferenceCard(seed, preset, custom)!

  useEffect(() => {
    if (!incomplete) writeSettings(settings)
  }, [settings, incomplete])

  useEffect(() => {
    function restore() {
      const next = readSettings()
      setIncomplete(location.hash.startsWith('#phrases=') && !next.custom)
      setSettings(next)
      setSeedInput(next.seed)
      setChecked(load(next))
      setText(next.custom?.join('\n') || '')
    }
    window.addEventListener('hashchange', restore)
    return () => window.removeEventListener('hashchange', restore)
  }, [])

  function change(patch: Partial<Settings>) {
    setIncomplete(false)
    const next = { ...settings, ...patch }
    setSettings(next)
    setSeedInput(next.seed)
    setChecked(load(next))
  }

  function randomCard() {
    const choices = SEED_WORDS.filter(word => word !== seed)
    let next: string
    do {
      next = choices.splice(Math.floor(Math.random() * choices.length), 1)[0]
    } while (choices.length && load({ ...settings, seed: next }).size)
    change({ seed: next })
  }

  function mark(next: Set<number>) {
    setChecked(next)
    try {
      saveCheckedState(mode, storageList(settings), seed, next)
    } catch {
      toast.error('Marks could not be saved on this device.')
    }
  }

  function chooseList(id: string, list?: string[]) {
    change({ preset: id, custom: list })
    setStatus(list ? list.length + ' phrases in use.' : '')
    if (editor.current) editor.current.open = false
  }

  async function readFile(input?: File) {
    if (!input) return
    try {
      if (!/\.txt$/i.test(input.name)) throw new Error()
      setText(await input.text())
      setStatus('Check the list, then choose Use phrases.')
    } catch {
      setStatus('Choose a readable .txt file or paste your phrases.')
    }
  }

  async function save(format: 'png' | 'pdf') {
    setExporting(true)
    try {
      await download(format, { mode, preset: custom ? 'custom' : preset, seed, items, checkedCells }, title)
    } catch {
      toast.error('Download unavailable. Choose Print to save a PDF.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="game">
      <aside>
        <Souvenirs />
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
                <textarea id="custom-textarea" rows={5} value={text} onChange={e => { setText(e.target.value); setStatus('') }} />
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
                  <button id="use-custom-btn" onClick={() => {
                    const list = phrases(text)
                    if (list.length < 24) setStatus(`Found ${list.length} phrases. Add at least ${24 - list.length} more.`)
                    else chooseList(preset, list)
                  }}>Use phrases</button>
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
              <button id="generate-btn">Apply</button>
            </form>
            <p id="code-help">Use the same code and list to play the same card. Marks stay on this device.</p>
            <button id="new-card-btn" className="primary" onClick={randomCard}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-4-4 4 4-4 4"/></svg>
              New random card
            </button>
          </fieldset>
        </details>
        <p className="instructions">Tap a square to mark or unmark it. Five across, down or diagonally wins. The centre is free.</p>
      </aside>
      <section aria-labelledby="card-name">
        {incomplete && <p role="alert">The custom link is incomplete. Ask for the full link or choose a new card in Card settings.</p>}
        <div hidden={incomplete}>
        <div className="row heading">
          <h2 id="card-name">{title}</h2>
          <button id="seed-display" title="Copy card code" onClick={() => copy(seed, 'code')}>
            <span id="seed-code">{seed}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5V3H3v13h2"/></svg>
          </button>
        </div>
        <BingoCard items={items} mode={mode} checkedCells={checkedCells} onToggleCell={i => {
          const next = new Set(checkedCells)
          if (next.has(i)) next.delete(i)
          else next.add(i)
          mark(next)
        }} onReset={() => { if (confirm('Clear all marks on this card?')) mark(new Set()) }} />
        <div className="row actions">
          <ShareButton />
          <button id="print-btn" onClick={() => window.print()}>Print</button>
          <button id="export-pdf-btn" disabled={exporting} onClick={() => save('pdf')}>PDF</button>
          <button id="export-png-btn" disabled={exporting} onClick={() => save('png')}>PNG</button>
        </div>
        </div>
      </section>
    </div>
  )
}
