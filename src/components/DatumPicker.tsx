import { DATUM_LABELS, type DatumAnchor } from '../cnc/types'

interface DatumPickerProps {
  value: DatumAnchor
  onChange: (datum: DatumAnchor) => void
}

export function DatumPicker({ value, onChange }: DatumPickerProps) {
  const dots: { id: DatumAnchor; left: string; top: string }[] = [
    { id: 'BL', left: '0%', top: '0%' },
    { id: 'BR', left: '100%', top: '0%' },
    { id: 'C', left: '50%', top: '50%' },
    { id: 'FL', left: '0%', top: '100%' },
    { id: 'FR', left: '100%', top: '100%' },
  ]

  return (
    <div className="datum-picker-wrap">
      <div className="field-label">
        <span>Part Datum (X0, Y0)</span>
        <span className="mono" style={{ color: 'var(--accent-amber)' }}>
          {DATUM_LABELS[value]}
        </span>
      </div>
      <div className="datum-stage">
        <span className="datum-axis-hint top">BACK (+Y)</span>
        <div className="datum-box">
          <span className="datum-box-caption">STOCK BILLET</span>
          {dots.map((d) => {
            const active = value === d.id
            return (
              <button
                key={d.id}
                type="button"
                className={`datum-dot ${active ? 'active' : ''}`}
                style={{ left: d.left, top: d.top }}
                aria-label={`Set datum to ${DATUM_LABELS[d.id]}`}
                title={DATUM_LABELS[d.id]}
                onClick={() => onChange(d.id)}
              >
                {d.id}
              </button>
            )
          })}
        </div>
        <span className="datum-axis-hint bottom">FRONT (−Y)</span>
      </div>
    </div>
  )
}
