import type { FormatConfig, FormatMode } from '../math/format'

interface FormatBarProps {
  config: FormatConfig
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
}

const MODES: Array<{ id: FormatMode; label: string }> = [
  { id: 'auto', label: 'AUTO' },
  { id: 'eng', label: 'ENG' },
  { id: 'sci', label: 'SCI' },
  { id: 'fixed', label: 'FIX' },
]

export function FormatBar({ config, onModeChange, onPrecisionChange }: FormatBarProps) {
  return (
    <div className="format-bar" role="region" aria-label="Number formatting controls">
      <div className="format-modes">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`seg-btn ${config.mode === m.id ? 'active' : ''}`}
            onClick={() => onModeChange(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="prec-controls">
        <span>{config.mode === 'fixed' ? 'DEC' : 'SIG'}</span>
        <button
          type="button"
          className="prec-btn"
          aria-label="Decrease precision"
          onClick={() => onPrecisionChange(config.precision - 1)}
        >
          −
        </button>
        <span>{config.precision}</span>
        <button
          type="button"
          className="prec-btn"
          aria-label="Increase precision"
          onClick={() => onPrecisionChange(config.precision + 1)}
        >
          +
        </button>
      </div>
    </div>
  )
}
