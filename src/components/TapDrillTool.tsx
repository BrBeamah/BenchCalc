import { useMemo } from 'react'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, type FormatConfig, type FormatMode } from '../math/format'
import { useSessionState } from '../state/useSessionState'
import { computeCustomTapDrill, THREAD_SPECS } from '../tools/custom/tapDrill'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton, PasteButton } from './ClipboardControls'
import { FormatBar } from './FormatBar'

interface TapDrillToolProps {
  formatConfig: FormatConfig
  showFormatBar: boolean
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
  onNotify: (msg: string) => void
}

export function TapDrillTool({
  formatConfig,
  showFormatBar,
  onModeChange,
  onPrecisionChange,
  onNotify,
}: TapDrillToolProps) {
  const [systemFilter, setSystemFilter] = useSessionState<'all' | 'metric' | 'imperial'>(
    'tap-drill:systemFilter',
    'all',
  )
  const [selectedId, setSelectedId] = useSessionState('tap-drill:selectedId', 'M4')
  const [customMajor, setCustomMajor] = useSessionState('tap-drill:customMajor', '6')
  const [customPitch, setCustomPitch] = useSessionState('tap-drill:customPitch', '1.0')
  const [engagement, setEngagement] = useSessionState('tap-drill:engagement', '75')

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

  const copyTile = (val: string, label: string) => {
    void copyTextToClipboard(val, onNotify, label)
  }

  const tapMm = formatNumber(selected.tapDrillMm, formatConfig)
  const closeMm = formatNumber(selected.closeClearanceMm, formatConfig)
  const freeMm = formatNumber(selected.freeClearanceMm, formatConfig)
  const majorMm = formatNumber(selected.majorMm, formatConfig)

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
        <div className="metric-tile wide copyable" onClick={() => copyTile(tapMm, `${tapMm} mm`)}>
          <div className="metric-tile-head">
            <span className="metric-label">Tap Drill (75% Thread)</span>
            <CopyButton value={tapMm} label={`${tapMm} mm`} onNotify={onNotify} />
          </div>
          <span className="metric-value" style={{ color: 'var(--accent-amber)' }}>
            {selected.tapDrillLabel}
          </span>
          <span className="metric-sub">
            {tapMm} mm · {formatNumber(selected.tapDrillMm / 25.4, formatConfig)} in
          </span>
        </div>

        <div className="metric-tile copyable" onClick={() => copyTile(closeMm, `${closeMm} mm`)}>
          <div className="metric-tile-head">
            <span className="metric-label">Close Clearance</span>
            <CopyButton value={closeMm} label={`${closeMm} mm`} onNotify={onNotify} />
          </div>
          <span className="metric-value">{closeMm} mm</span>
          <span className="metric-sub">{formatNumber(selected.closeClearanceMm / 25.4, formatConfig)} in</span>
        </div>

        <div className="metric-tile copyable" onClick={() => copyTile(freeMm, `${freeMm} mm`)}>
          <div className="metric-tile-head">
            <span className="metric-label">Free Clearance</span>
            <CopyButton value={freeMm} label={`${freeMm} mm`} onNotify={onNotify} />
          </div>
          <span className="metric-value">{freeMm} mm</span>
          <span className="metric-sub">{formatNumber(selected.freeClearanceMm / 25.4, formatConfig)} in</span>
        </div>

        <div className="metric-tile wide copyable" onClick={() => copyTile(majorMm, `${majorMm} mm`)}>
          <div className="metric-tile-head">
            <span className="metric-label">Nominal Geometry</span>
            <CopyButton value={majorMm} label={`${majorMm} mm`} onNotify={onNotify} />
          </div>
          <span className="metric-sub" style={{ color: 'var(--text-primary)' }}>
            Major: {majorMm} mm ({formatNumber(selected.majorMm / 25.4, formatConfig)} in) · Pitch: {formatNumber(selected.pitchMm, formatConfig)} mm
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
            <div className="input-with-paste">
              <input
                id="custom-major"
                type="text"
                className="field-input"
                value={customMajor}
                onChange={(e) => setCustomMajor(e.target.value)}
              />
              <PasteButton onPaste={setCustomMajor} onNotify={onNotify} ariaLabel="Paste major diameter" />
            </div>
          </div>
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="custom-pitch">Pitch (mm)</label>
            <div className="input-with-paste">
              <input
                id="custom-pitch"
                type="text"
                className="field-input"
                value={customPitch}
                onChange={(e) => setCustomPitch(e.target.value)}
              />
              <PasteButton onPaste={setCustomPitch} onNotify={onNotify} ariaLabel="Paste thread pitch" />
            </div>
          </div>
          <div className="field-group" style={{ width: 96 }}>
            <label className="field-label" htmlFor="custom-eng">% Eng</label>
            <div className="input-with-paste">
              <input
                id="custom-eng"
                type="text"
                className="field-input"
                value={engagement}
                onChange={(e) => setEngagement(e.target.value)}
              />
              <PasteButton onPaste={setEngagement} onNotify={onNotify} ariaLabel="Paste thread engagement" />
            </div>
          </div>
        </div>

        {customCalc && (
          <div className="metrics-grid">
            {(() => {
              const cutMm = formatNumber(customCalc.cutTapMm, formatConfig)
              const formMm = formatNumber(customCalc.formTapMm, formatConfig)
              return (
                <>
                  <div className="metric-tile copyable" onClick={() => copyTile(cutMm, `${cutMm} mm`)}>
                    <div className="metric-tile-head">
                      <span className="metric-label">Cut Tap Drill</span>
                      <CopyButton value={cutMm} label={`${cutMm} mm`} onNotify={onNotify} />
                    </div>
                    <span className="metric-value">{cutMm} mm</span>
                    <span className="metric-sub">{formatNumber(customCalc.cutTapIn, formatConfig)} in</span>
                  </div>
                  <div className="metric-tile copyable" onClick={() => copyTile(formMm, `${formMm} mm`)}>
                    <div className="metric-tile-head">
                      <span className="metric-label">Form Tap Drill</span>
                      <CopyButton value={formMm} label={`${formMm} mm`} onNotify={onNotify} />
                    </div>
                    <span className="metric-value">{formMm} mm</span>
                    <span className="metric-sub">{formatNumber(customCalc.formTapIn, formatConfig)} in</span>
                  </div>
                </>
              )
            })()}
          </div>
        )}
      </section>
    </main>
  )
}
