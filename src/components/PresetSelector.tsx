import { PRESETS, PRESET_IDS } from '../bingo/presets'

interface PresetSelectorProps {
  value: string
  onChange: (presetId: string) => void
  disabled?: boolean
}

export function PresetSelector({ value, onChange, disabled }: PresetSelectorProps) {
  return (
    <div className="preset-row">
      <label htmlFor="preset-select" className="preset-label">
        Phrase list
      </label>
      <select
        id="preset-select"
        className="preset-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      >
        {value === 'custom' && <option value="custom">Custom phrases</option>}
        {PRESET_IDS.map((id) => (
          <option key={id} value={id}>
            {PRESETS[id].name}
          </option>
        ))}
      </select>
    </div>
  )
}
