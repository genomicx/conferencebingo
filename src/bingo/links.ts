import { generateRandomSeed, type BingoMode } from './engine'
import { PRESETS } from './presets'

export interface Settings {
  mode: BingoMode
  preset: string
  seed: string
  custom?: string[]
}

export function phrases(text: string) {
  return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
}

// Detect accidental edits in transit. The text itself stays in the fragment.
function checksum(text: string) {
  let value = 2166136261
  for (let i = 0; i < text.length; i++) {
    value = Math.imul(value ^ text.charCodeAt(i), 16777619)
  }
  return (value >>> 0).toString(36)
}

export function readSettings(url = new URL(location.href)) {
  const params = url.searchParams
  const preset = params.get('preset') || 'generic'
  const known = Object.prototype.hasOwnProperty.call(PRESETS, preset)
  const fragment = new URLSearchParams(url.hash.slice(1))
  const raw = fragment.get('phrases') || ''
  const items = phrases(raw)
  const versioned = params.has('custom') || fragment.has('check') || fragment.has('count')
  const invalid = versioned && (
    params.get('custom') !== '1' || fragment.get('count') !== String(items.length) ||
    fragment.get('check') !== checksum(raw) || fragment.getAll('phrases').length !== 1
  )
  const incomplete = invalid || ((versioned || fragment.has('phrases')) && items.length < 24)
  const settings: Settings = {
    mode: params.get('mode') === 'number' ? 'number' : 'conference',
    preset: known ? preset : 'generic',
    seed: params.get('seed')?.trim().toUpperCase() || generateRandomSeed(),
    custom: !incomplete && items.length >= 24 ? items : undefined,
  }
  const error = incomplete ? 'This custom link is incomplete or has changed. Ask for a fresh link.'
    : !known ? `Conference “${preset}” is unavailable. Check the link or choose another list.` : ''
  return { settings, error }
}

export function cardPath({ mode, preset, seed, custom }: Settings, url = new URL(location.href)) {
  url.searchParams.set('mode', mode)
  url.searchParams.set('seed', seed)
  if (mode === 'conference' && preset !== 'generic') url.searchParams.set('preset', preset)
  else url.searchParams.delete('preset')
  if (mode === 'conference' && custom) {
    const raw = custom.join('\n')
    url.searchParams.set('custom', '1')
    url.hash = new URLSearchParams({ count: String(custom.length), check: checksum(raw), phrases: raw }).toString()
  } else {
    url.searchParams.delete('custom')
    if (new URLSearchParams(url.hash.slice(1)).has('phrases') || url.hash.startsWith('#count=')) url.hash = ''
  }
  return url.pathname + url.search + url.hash
}
