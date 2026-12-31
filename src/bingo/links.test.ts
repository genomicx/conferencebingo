import { describe, it, expect } from 'vitest'
import { cardPath, readSettings, type Settings } from './links'

const items = Array.from({ length: 30 }, (_, i) => 'Café + Q&A #' + i)
const card: Settings = { mode: 'conference', seed: 'BADGE', preset: 'amr2026', custom: items }
const base = 'https://example.org/'
const link = new URL(cardPath(card, new URL(base)), base)

describe('shared cards', () => {
  it('keeps custom text in the fragment and reproduces the list', () => {
    expect(link.search).not.toContain('Caf')
    expect(readSettings(link)).toEqual({ settings: card, error: '' })
  })
  it('reads previous custom URLs unchanged', () => {
    const legacy = new URL(base + '?seed=BADGE&preset=amr2026#phrases=' + encodeURIComponent(items.join('\n')))
    expect(readSettings(legacy)).toEqual({ settings: card, error: '' })
  })
  it('rejects a truncated list with 25 valid entries, edited text and missing fragments', () => {
    for (const href of [link.href.split('%0A').slice(0, 25).join('%0A'), link.href.replace('Caf', 'Bar'), link.href.split('#')[0]]) {
      expect(readSettings(new URL(href)).error).toContain('incomplete')
    }
  })
  it('flags unknown presets instead of silently dealing a generic card', () => {
    expect(readSettings(new URL('?preset=absent', base)).error).toContain('absent')
  })
  it('removes the list when sharing a number card', () => {
    const path = cardPath({ ...card, mode: 'number' }, new URL(link.href))
    expect(path).not.toMatch(/custom|#|preset/)
  })
})
