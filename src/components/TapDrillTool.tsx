import { useMemo, useState } from 'react'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, type FormatConfig, type FormatMode } from '../math/format'
import { computeCustomTapDrill, THREAD_SPECS } from '../tools/custom/tapDrill'
import { FormatBar } from './FormatBar'

interface TapDrillToolProps {
  formatConfig: FormatConfig
  showFormatBar: boolean
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
}

export function TapDrillTool({
  formatConfig,
  showFormatBar,
  onModeChange,
  onPrecisionChange,
}: TapDrillToolProps) {
  const [systemFilter, setSystemFilter] = useState<'all' | 'metric' | 'imperial'>('all')
  const [selectedId, setSelectedId] = useState('M4')
  const [customMajor, setCustomMajor] = useState('6')
  const [customPitch, setCustomPitch] = useState('1.0')
  const [engagement, setEngagement] = useState('75')

  const filteredSpecs = useMemo(
    () => THREAD_SPECS.filter((t) => systemFilter === 'all' || t.system === systemFilter),
    [systemFilter],
  )

  const selected = useMemo(
    () => THREAD_SPECS.find((t) => t.id === selectedId) ?? THREAD_SPECS[0],
    [selectedId],
  )

  const customCalc = useMemo(() => {
    const dEval = evaluateExpression(customMajor)
    const pEval = evaluateExpression(customPitch)
    const eEval = evaluateExpression(engagement)
    if (!dEval.ok || !pEval.ok || !eEval.ok) return null
    return computeCustomTapDrill(dEval.value, pEval.value, eEval.value)
  }, [customMajor, customPitch, engagement])

  return (
    <main className="page-body">
      {showFormatBar && (
        <FormatBar
          config={formatConfig}
          onModeChange={onModeChange}
          onPrecisionChange={onPrecisionChange}
        />
      )}

      {/* Standard Thread Lookup */}
      <section className="panel form-grid">
        <div className="filter-pills">
          {(['all', 'metric', 'imperial'] as const).map((sys) => (
            <button
              key={sys}
              type="button"
              className={`pill-btn ${systemFilter === sys ? 'amber' : ''}`}
              onClick={() => setSystemFilter(sys)}
            >
              {sys.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="thread-select">
            <span>Standard Thread Size</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>{selected.series}</span>
          </label>
          <select
            id="thread-select"
            className="field-select mono"
            value={selected.id}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {filteredSpecs.map((spec) => (
              <option key={spec.id} value={spec.id}>
                {spec.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Selected Thread Readout */}
      <section className="metrics-grid">
        <div className="metric-tile wide">
          <span className="metric-label">Tap Drill (75% Thread)</span>
          <span className="metric-value" style={{ color: 'var(--accent-amber)' }}>
            {selected.tapDrillLabel}
          </span>
          <span className="metric-sub">
            {formatNumber(selected.tapDrillMm, formatConfig)} mm · {formatNumber(selected.tapDrillMm / 25.4, formatConfig)} in
          </span>
        </div>

        <div className="metric-tile">
          <span className="metric-label">Close Clearance</span>
          <span className="metric-value">{formatNumber(selected.closeClearanceMm, formatConfig)} mm</span>
          <span className="metric-sub">{formatNumber(selected.closeClearanceMm / 25.4, formatConfig)} in</span>
        </div>

        <div className="metric-tile">
          <span className="metric-label">Free Clearance</span>
          <span className="metric-value">{formatNumber(selected.freeClearanceMm, formatConfig)} mm</span>
          <span className="metric-sub">{formatNumber(selected.freeClearanceMm / 25.4, formatConfig)} in</span>
        </div>

        <div className="metric-tile wide">
          <span className="metric-label">Nominal Geometry</span>
          <span className="metric-sub" style={{ color: 'var(--text-primary)' }}>
            Major: {formatNumber(selected.majorMm, formatConfig)} mm ({formatNumber(selected.majorMm / 25.4, formatConfig)} in) · Pitch: {formatNumber(selected.pitchMm, formatConfig)} mm
            {selected.tpi ? ` (${selected.tpi} TPI)` : ''}
          </span>
        </div>
      </section>

      {/* Custom Cut / Form Tap Formula */}
      <section className="panel form-grid">
        <div className="section-header" style={{ marginBottom: 0 }}>
          <h2 className="section-label">Custom Thread Tap Formula (60° ISO/UN)</h2>
        </div>

        <div className="field-row">
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="custom-major">Major Ø (mm)</label>
            <input
              id="custom-major"
              type="text"
              className="field-input"
              value={customMajor}
              onChange={(e) => setCustomMajor(e.target.value)}
            />
          </div>
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="custom-pitch">Pitch (mm)</label>
            <input
              id="custom-pitch"
              type="text"
              className="field-input"
              value={customPitch}
              onChange={(e) => setCustomPitch(e.target.value)}
            />
          </div>
          <div className="field-group" style={{ width: 82 }}>
            <label className="field-label" htmlFor="custom-eng">% Eng</label>
            <input
              id="custom-eng"
              type="text"
              className="field-input"
              value={engagement}
              onChange={(e) => setEngagement(e.target.value)}
            />
          </div>
        </div>

        {customCalc && (
          <div className="metrics-grid">
            <div className="metric-tile">
              <span className="metric-label">Cut Tap Drill</span>
              <span className="metric-value">{formatNumber(customCalc.cutTapMm, formatConfig)} mm</span>
              <span className="metric-sub">{formatNumber(customCalc.cutTapIn, formatConfig)} in</span>
            </div>
            <div className="metric-tile">
              <span className="metric-label">Form Tap Drill</span>
              <span className="metric-value">{formatNumber(customCalc.formTapMm, formatConfig)} mm</span>
              <span className="metric-sub">{formatNumber(customCalc.formTapIn, formatConfig)} in</span>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
