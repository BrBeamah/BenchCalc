import { Plus, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, type FormatConfig, type FormatMode } from '../math/format'
import { useSessionState } from '../state/useSessionState'
import {
  GAS_PRESETS,
  type GasDiameterUnit,
  type GasId,
  type GasMassFlowUnit,
  type GasPressureUnit,
  type GasTemperatureUnit,
} from '../tools/custom/gasFlow'
import { computeRichardson, type ConvectionRegime } from '../tools/custom/richardson'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton, PasteButton } from './ClipboardControls'
import { FormatBar } from './FormatBar'

interface RichardsonToolProps {
  formatConfig: FormatConfig
  showFormatBar: boolean
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
  onNotify: (msg: string) => void
}

interface RichardsonStreamRow {
  id: string
  gasId: GasId
  flowRaw: string
  flowUnit: GasMassFlowUnit
  tempRaw: string
  tempUnit: GasTemperatureUnit
}

const DEFAULT_STREAMS: RichardsonStreamRow[] = [
  { id: 'ri-stream-1', gasId: 'nitrogen', flowRaw: '10', flowUnit: 'SLPM', tempRaw: '25', tempUnit: 'C' },
]

const TUBE_PRESETS: { label: string; value: string; unit: GasDiameterUnit }[] = [
  { label: '1/4" Tube', value: '4.57', unit: 'mm' },
  { label: '1/2" Tube', value: '10.21', unit: 'mm' },
  { label: '1" Sch40', value: '26.64', unit: 'mm' },
  { label: '2" Sch40', value: '52.50', unit: 'mm' },
  { label: '4" Sch40', value: '102.26', unit: 'mm' },
  { label: '5.75" ID', value: '5.75', unit: 'in' },
  { label: '9" ID', value: '9', unit: 'in' },
]

function regimeMeta(regime: ConvectionRegime): { color: string; desc: string } {
  switch (regime) {
    case 'Forced':
      return {
        color: '#22d3ee',
        desc: 'Ri < 0.1 — Inertia dominates; buoyancy effects negligible',
      }
    case 'Mixed':
      return {
        color: '#f59e0b',
        desc: '0.1 ≤ Ri ≤ 10 — Both buoyancy and forced flow are significant',
      }
    case 'Natural':
      return {
        color: '#fb7185',
        desc: 'Ri > 10 — Buoyancy dominates over forced convection',
      }
  }
}

/** Maps Ri onto a 0–100% log scale from 1e-3 to 1e3 for visual regime indicator */
function riLogPercent(ri: number): number {
  if (!Number.isFinite(ri) || ri <= 0) return 0
  const logVal = Math.log10(ri)
  // Range [-3, 3] -> [0, 100]
  return Math.max(0, Math.min(100, ((logVal + 3) / 6) * 100))
}

export function RichardsonTool({
  formatConfig,
  showFormatBar,
  onModeChange,
  onPrecisionChange,
  onNotify,
}: RichardsonToolProps) {
  const [streams, setStreams] = useSessionState<RichardsonStreamRow[]>('richardson:streams:v2', DEFAULT_STREAMS)
  const [wallTempRaw, setWallTempRaw] = useSessionState('richardson:wallTempRaw', '600')
  const [wallTempUnit, setWallTempUnit] = useSessionState<GasTemperatureUnit>('richardson:wallTempUnit', 'C')
  const [pressureRaw, setPressureRaw] = useSessionState('richardson:pressureRaw', '0')
  const [pressureUnit, setPressureUnit] = useSessionState<GasPressureUnit>('richardson:pressureUnit', 'psig')
  const [diamRaw, setDiamRaw] = useSessionState('richardson:diamRaw', '52.50')
  const [diamUnit, setDiamUnit] = useSessionState<GasDiameterUnit>('richardson:diamUnit', 'mm')
  const [useCustomLength, setUseCustomLength] = useSessionState<boolean>('richardson:useCustomL', false)
  const [customLengthRaw, setCustomLengthRaw] = useSessionState('richardson:customLRaw', '100')
  const [customLengthUnit, setCustomLengthUnit] = useSessionState<GasDiameterUnit>('richardson:customLUnit', 'mm')

  const updateStream = (rowId: string, patch: Partial<RichardsonStreamRow>) => {
    setStreams((prev) => prev.map((row) => (row.id === rowId ? { ...row, ...patch } : row)))
  }

  const addStream = () => {
    setStreams((prev) => {
      const used = new Set(prev.map((r) => r.gasId))
      const nextGas = GAS_PRESETS.find((g) => !used.has(g.id))?.id ?? 'argon'
      const last = prev[prev.length - 1]
      return [
        ...prev,
        {
          id: `ri-stream-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          gasId: nextGas,
          flowRaw: '5',
          flowUnit: last?.flowUnit ?? 'SLPM',
          tempRaw: '25',
          tempUnit: last?.tempUnit ?? 'C',
        },
      ]
    })
  }

  const removeStream = (rowId: string) => {
    setStreams((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== rowId) : prev))
  }

  const result = useMemo(() => {
    const pEval = evaluateExpression(pressureRaw)
    const wEval = evaluateExpression(wallTempRaw)
    const dEval = evaluateExpression(diamRaw)
    if (!pEval.ok || !wEval.ok || !dEval.ok) return null

    let customLVal: number | undefined
    if (useCustomLength) {
      const lEval = evaluateExpression(customLengthRaw)
      if (!lEval.ok) return null
      customLVal = lEval.value
    }

    const parsedStreams = []
    for (const row of streams) {
      const fEval = evaluateExpression(row.flowRaw)
      const tEval = evaluateExpression(row.tempRaw)
      if (!fEval.ok || !tEval.ok) return null
      parsedStreams.push({
        gasId: row.gasId,
        flowValue: fEval.value,
        flowUnit: row.flowUnit,
        tempValue: tEval.value,
        tempUnit: row.tempUnit,
      })
    }

    return computeRichardson({
      streams: parsedStreams,
      gaugePressureValue: pEval.value,
      gaugePressureUnit: pressureUnit,
      wallTempValue: wEval.value,
      wallTempUnit,
      diameterValue: dEval.value,
      diameterUnit: diamUnit,
      useCustomLength,
      customLengthValue: customLVal,
      customLengthUnit,
    })
  }, [
    streams,
    pressureRaw,
    pressureUnit,
    wallTempRaw,
    wallTempUnit,
    diamRaw,
    diamUnit,
    useCustomLength,
    customLengthRaw,
    customLengthUnit,
  ])

  const copyTile = (val: string, label: string) => {
    void copyTextToClipboard(val, onNotify, label)
  }

  return (
    <main className="page-body">
      {showFormatBar && (
        <FormatBar
          config={formatConfig}
          onModeChange={onModeChange}
          onPrecisionChange={onPrecisionChange}
        />
      )}

      {/* Constituent Gas Streams */}
      <section className="panel form-grid">
        <div className="section-header" style={{ marginBottom: 0 }}>
          <h2 className="section-label">Constituent Gas Streams ({streams.length})</h2>
          <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            Adiabatic mix · STP 0 °C
          </span>
        </div>

        <div className="gas-stream-list">
          {streams.map((row, idx) => (
            <div key={row.id} className="gas-stream-card">
              <div className="gas-stream-top">
                <select
                  className="field-select"
                  style={{ flex: 1, height: 38 }}
                  aria-label={`Stream ${idx + 1} gas`}
                  value={row.gasId}
                  onChange={(e) => updateStream(row.id, { gasId: e.target.value as GasId })}
                >
                  {GAS_PRESETS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                {streams.length > 1 && (
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 34, height: 34, flexShrink: 0 }}
                    aria-label={`Remove stream ${idx + 1}`}
                    onClick={() => removeStream(row.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>

              <div className="field-row">
                <div className="input-with-paste">
                  <input
                    type="text"
                    className="field-input"
                    aria-label={`Stream ${idx + 1} flow rate`}
                    placeholder="Flow"
                    value={row.flowRaw}
                    onChange={(e) => updateStream(row.id, { flowRaw: e.target.value })}
                  />
                  <PasteButton
                    onPaste={(v) => updateStream(row.id, { flowRaw: v })}
                    onNotify={onNotify}
                    ariaLabel={`Paste stream ${idx + 1} flow`}
                  />
                </div>
                <select
                  className="field-select mono"
                  aria-label={`Stream ${idx + 1} flow unit`}
                  value={row.flowUnit}
                  onChange={(e) => updateStream(row.id, { flowUnit: e.target.value as GasMassFlowUnit })}
                >
                  <option value="SLPM">SLPM</option>
                  <option value="SCCM">SCCM</option>
                  <option value="g_min">g/min</option>
                  <option value="g_s">g/s</option>
                  <option value="kg_hr">kg/hr</option>
                  <option value="lb_hr">lb/hr</option>
                </select>
              </div>

              <div className="field-row">
                <div className="input-with-paste">
                  <input
                    type="text"
                    className="field-input"
                    aria-label={`Stream ${idx + 1} inlet temperature`}
                    placeholder="Inlet Temp"
                    value={row.tempRaw}
                    onChange={(e) => updateStream(row.id, { tempRaw: e.target.value })}
                  />
                  <PasteButton
                    onPaste={(v) => updateStream(row.id, { tempRaw: v })}
                    onNotify={onNotify}
                    ariaLabel={`Paste stream ${idx + 1} temperature`}
                  />
                </div>
                <select
                  className="field-select mono"
                  aria-label={`Stream ${idx + 1} temperature unit`}
                  value={row.tempUnit}
                  onChange={(e) => updateStream(row.id, { tempUnit: e.target.value as GasTemperatureUnit })}
                >
                  <option value="C">°C</option>
                  <option value="F">°F</option>
                  <option value="K">K</option>
                </select>
              </div>
            </div>
          ))}
        </div>

        <button type="button" className="add-gas-btn" onClick={addStream}>
          <Plus size={15} />
          <span>Add Gas Stream</span>
        </button>
      </section>

      {/* Wall Temperature, Operating Pressure & Tube Geometry */}
      <section className="panel form-grid">
        <div className="field-group">
          <label className="field-label" htmlFor="ri-wall-temp-input">
            <span>Wall / Reference Temp (T_wall)</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>inline math ok</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="ri-wall-temp-input"
                type="text"
                className="field-input"
                value={wallTempRaw}
                onChange={(e) => setWallTempRaw(e.target.value)}
              />
              <PasteButton onPaste={setWallTempRaw} onNotify={onNotify} ariaLabel="Paste wall temperature" />
            </div>
            <select
              className="field-select mono"
              aria-label="Wall temperature unit"
              value={wallTempUnit}
              onChange={(e) => setWallTempUnit(e.target.value as GasTemperatureUnit)}
            >
              <option value="C">°C</option>
              <option value="F">°F</option>
              <option value="K">K</option>
            </select>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="ri-pressure-input">
            <span>Operating Gauge Pressure</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="ri-pressure-input"
                type="text"
                className="field-input"
                value={pressureRaw}
                onChange={(e) => setPressureRaw(e.target.value)}
              />
              <PasteButton onPaste={setPressureRaw} onNotify={onNotify} ariaLabel="Paste gauge pressure" />
            </div>
            <select
              className="field-select mono"
              aria-label="Operating pressure unit"
              value={pressureUnit}
              onChange={(e) => setPressureUnit(e.target.value as GasPressureUnit)}
            >
              <option value="psig">psig</option>
              <option value="barg">bar(g)</option>
              <option value="kPag">kPa(g)</option>
              <option value="MPag">MPa(g)</option>
              <option value="inH2Og">inH₂O(g)</option>
            </select>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="ri-diam-input">
            <span>Tube / Reactor Inner Diameter (D)</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="ri-diam-input"
                type="text"
                className="field-input"
                value={diamRaw}
                onChange={(e) => setDiamRaw(e.target.value)}
              />
              <PasteButton onPaste={setDiamRaw} onNotify={onNotify} ariaLabel="Paste tube inner diameter" />
            </div>
            <select
              className="field-select mono"
              aria-label="Tube diameter unit"
              value={diamUnit}
              onChange={(e) => setDiamUnit(e.target.value as GasDiameterUnit)}
            >
              <option value="mm">mm</option>
              <option value="in">in</option>
            </select>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
            {TUBE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className="pill-btn"
                style={{ fontSize: '0.72rem', padding: '3px 8px' }}
                onClick={() => {
                  setDiamRaw(p.value)
                  setDiamUnit(p.unit)
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
              fontSize: '0.82rem',
              color: 'var(--text-secondary)',
            }}
          >
            <input
              type="checkbox"
              checked={useCustomLength}
              onChange={(e) => setUseCustomLength(e.target.checked)}
            />
            <span>Override characteristic length L (default: L = D)</span>
          </label>

          {useCustomLength && (
            <div className="field-row" style={{ marginTop: 6 }}>
              <div className="input-with-paste">
                <input
                  id="ri-custom-l-input"
                  type="text"
                  className="field-input"
                  aria-label="Custom characteristic length L"
                  value={customLengthRaw}
                  onChange={(e) => setCustomLengthRaw(e.target.value)}
                />
                <PasteButton
                  onPaste={setCustomLengthRaw}
                  onNotify={onNotify}
                  ariaLabel="Paste characteristic length"
                />
              </div>
              <select
                className="field-select mono"
                aria-label="Custom characteristic length unit"
                value={customLengthUnit}
                onChange={(e) => setCustomLengthUnit(e.target.value as GasDiameterUnit)}
              >
                <option value="mm">mm</option>
                <option value="in">in</option>
              </select>
            </div>
          )}
        </div>
      </section>

      {result ? (
        <>
          {/* Hero Richardson Result Card */}
          {(() => {
            const riStr = formatNumber(result.richardson, formatConfig)
            const meta = regimeMeta(result.regime)
            const markerPct = riLogPercent(result.richardson)
            return (
              <section
                className="panel"
                style={{
                  borderColor: meta.color,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div>
                    <span className="metric-label">Richardson Number (Ri = Gr / Re²)</span>
                    <div
                      className="mono"
                      style={{
                        fontSize: '1.85rem',
                        fontWeight: 700,
                        color: meta.color,
                        lineHeight: 1.15,
                        marginTop: 2,
                      }}
                    >
                      {riStr}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                    <CopyButton value={riStr} label={`Ri = ${riStr}`} onNotify={onNotify} />
                    <span
                      className="mono"
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: 999,
                        border: `1px solid ${meta.color}`,
                        color: meta.color,
                      }}
                    >
                      {result.regime} Convection
                    </span>
                  </div>
                </div>

                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {meta.desc} · <strong style={{ color: 'var(--text-primary)' }}>{result.thermalDirection}</strong>
                </div>

                {/* Log-scale regime indicator (10^-3 to 10^3, thresholds at 0.1 and 10) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div
                    style={{
                      position: 'relative',
                      height: 8,
                      borderRadius: 999,
                      background:
                        'linear-gradient(90deg, rgba(34,211,238,0.45) 0%, rgba(34,211,238,0.45) 33.3%, rgba(245,158,11,0.5) 33.3%, rgba(245,158,11,0.5) 66.7%, rgba(251,113,133,0.5) 66.7%, rgba(251,113,133,0.5) 100%)',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        left: `${markerPct}%`,
                        top: -3,
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        background: meta.color,
                        border: '2px solid var(--bg-surface)',
                        transform: 'translateX(-50%)',
                      }}
                    />
                  </div>
                  <div
                    className="mono"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.68rem',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <span>Forced (&lt;0.1)</span>
                    <span>Mixed (0.1–10)</span>
                    <span>Natural (&gt;10)</span>
                  </div>
                </div>
              </section>
            )
          })()}

          {/* Target Ri = 0.1 (Forced Convection Threshold) */}
          {(() => {
            const t = result.targetRi01
            const reqSlpmStr = formatNumber(t.requiredSlpm, formatConfig)
            const reqTempCStr = t.requiredTMixC !== null ? formatNumber(t.requiredTMixC, formatConfig) : 'N/A'
            return (
              <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="section-header" style={{ marginBottom: 0 }}>
                  <h3 className="section-label">Target: Reach Ri = 0.1</h3>
                  <span className="mono" style={{ fontSize: '0.72rem', color: '#22d3ee' }}>
                    Forced / Mixed boundary
                  </span>
                </div>

                <div className="metrics-grid">
                  <div
                    className="metric-tile copyable"
                    onClick={() => copyTile(reqSlpmStr, `${reqSlpmStr} SLPM`)}
                  >
                    <div className="metric-tile-head">
                      <span className="metric-label">Total Flow Needed</span>
                      <CopyButton value={reqSlpmStr} label={`${reqSlpmStr} SLPM`} onNotify={onNotify} />
                    </div>
                    <span className="metric-value" style={{ color: '#22d3ee' }}>
                      {reqSlpmStr} SLPM
                    </span>
                    <span className="metric-sub">
                      At same temps ({formatNumber(t.flowScaleFactor, formatConfig)}× flow · {formatNumber(t.requiredMassFlowGMin, formatConfig)} g/min · {formatNumber(t.requiredVelocityMS, formatConfig)} m/s)
                    </span>
                  </div>

                  <div
                    className={`metric-tile ${t.requiredTMixC !== null ? 'copyable' : ''}`}
                    onClick={() => {
                      if (t.requiredTMixC !== null) copyTile(reqTempCStr, `${reqTempCStr} °C`)
                    }}
                  >
                    <div className="metric-tile-head">
                      <span className="metric-label">Avg Inlet Temp Needed</span>
                      {t.requiredTMixC !== null && (
                        <CopyButton value={reqTempCStr} label={`${reqTempCStr} °C`} onNotify={onNotify} />
                      )}
                    </div>
                    <span className="metric-value" style={{ color: '#22d3ee' }}>
                      {t.requiredTMixC !== null ? `${reqTempCStr} °C` : 'Always < 0.1'}
                    </span>
                    <span className="metric-sub">
                      {t.requiredTMixK !== null && t.requiredTMixF !== null
                        ? `${formatNumber(t.requiredTMixK, formatConfig)} K · ${formatNumber(t.requiredTMixF, formatConfig)} °F — ${t.tempNote}`
                        : t.tempNote}
                    </span>
                  </div>
                </div>
              </section>
            )
          })()}

          {/* Dimensionless & Thermal Metrics */}
          <section className="metrics-grid">
            {(() => {
              const grStr = formatNumber(result.grashof, formatConfig)
              const reStr = formatNumber(result.reynolds, formatConfig)
              const tMixCStr = formatNumber(result.tMixC, formatConfig)
              const tFilmCStr = formatNumber(result.tFilmC, formatConfig)
              const velStr = formatNumber(result.velocityMS, formatConfig)
              const lMmStr = formatNumber(result.characteristicLengthMm, formatConfig)
              return (
                <>
                  <div className="metric-tile copyable" onClick={() => copyTile(grStr, `Gr = ${grStr}`)}>
                    <div className="metric-tile-head">
                      <span className="metric-label">Grashof (Gr)</span>
                      <CopyButton value={grStr} label={`Gr = ${grStr}`} onNotify={onNotify} />
                    </div>
                    <span className="metric-value">{grStr}</span>
                    <span className="metric-sub">
                      β = {formatNumber(result.betaPerK * 1e3, formatConfig)}×10⁻³ K⁻¹
                    </span>
                  </div>

                  <div className="metric-tile copyable" onClick={() => copyTile(reStr, `Re = ${reStr}`)}>
                    <div className="metric-tile-head">
                      <span className="metric-label">Reynolds (Re)</span>
                      <CopyButton value={reStr} label={`Re = ${reStr}`} onNotify={onNotify} />
                    </div>
                    <span className="metric-value">{reStr}</span>
                    <span className="metric-sub">
                      Based on L = {lMmStr} mm &amp; ν_film
                    </span>
                  </div>

                  <div className="metric-tile copyable" onClick={() => copyTile(tMixCStr, `${tMixCStr} °C`)}>
                    <div className="metric-tile-head">
                      <span className="metric-label">Adiabatic T_mix</span>
                      <CopyButton value={tMixCStr} label={`${tMixCStr} °C`} onNotify={onNotify} />
                    </div>
                    <span className="metric-value">{tMixCStr} °C</span>
                    <span className="metric-sub">
                      {formatNumber(result.tMixK, formatConfig)} K · {formatNumber(result.tMixF, formatConfig)} °F
                    </span>
                  </div>

                  <div className="metric-tile copyable" onClick={() => copyTile(tFilmCStr, `${tFilmCStr} °C`)}>
                    <div className="metric-tile-head">
                      <span className="metric-label">Film Temp (T_film)</span>
                      <CopyButton value={tFilmCStr} label={`${tFilmCStr} °C`} onNotify={onNotify} />
                    </div>
                    <span className="metric-value">{tFilmCStr} °C</span>
                    <span className="metric-sub">
                      ΔT = {result.deltaTK >= 0 ? '+' : ''}
                      {formatNumber(result.deltaTK, formatConfig)} K
                    </span>
                  </div>

                  <div className="metric-tile copyable" onClick={() => copyTile(velStr, `${velStr} m/s`)}>
                    <div className="metric-tile-head">
                      <span className="metric-label">Bulk Velocity (U)</span>
                      <CopyButton value={velStr} label={`${velStr} m/s`} onNotify={onNotify} />
                    </div>
                    <span className="metric-value">{velStr} m/s</span>
                    <span className="metric-sub">
                      {formatNumber(result.velocityFtS, formatConfig)} ft/s · {formatNumber(result.actualFlowLpm, formatConfig)} LPM act
                    </span>
                  </div>

                  <div className="metric-tile copyable" onClick={() => copyTile(lMmStr, `${lMmStr} mm`)}>
                    <div className="metric-tile-head">
                      <span className="metric-label">Char. Length (L)</span>
                      <CopyButton value={lMmStr} label={`${lMmStr} mm`} onNotify={onNotify} />
                    </div>
                    <span className="metric-value">{lMmStr} mm</span>
                    <span className="metric-sub">
                      {useCustomLength ? 'Custom override' : 'L = Tube ID (D)'}
                    </span>
                  </div>
                </>
              )
            })()}
          </section>

          {/* Blend Composition & Transport Properties */}
          <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="section-header" style={{ marginBottom: 0 }}>
              <h3 className="section-label">Blend &amp; Film Properties</h3>
              <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {formatNumber(result.totalSlpm, formatConfig)} SLPM · {formatNumber(result.massFlowGMin, formatConfig)} g/min
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {result.components.map((c) => (
                <div
                  key={c.gasId}
                  className="mono"
                  style={{
                    fontSize: '0.75rem',
                    padding: '4px 9px',
                    borderRadius: 8,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <strong>{c.formula}</strong>: {(c.moleFraction * 100).toFixed(1)}% mol ·{' '}
                  {(c.massFraction * 100).toFixed(1)}% wt
                </div>
              ))}
            </div>

            <div className="metrics-grid">
              <div className="metric-tile">
                <span className="metric-label">Density (ρ_mix / ρ_film)</span>
                <span className="metric-value" style={{ fontSize: '0.98rem' }}>
                  {formatNumber(result.densityMixKgM3, formatConfig)} kg/m³
                </span>
                <span className="metric-sub">
                  Film: {formatNumber(result.densityFilmKgM3, formatConfig)} · Wall: {formatNumber(result.densityWallKgM3, formatConfig)}
                </span>
              </div>

              <div className="metric-tile">
                <span className="metric-label">Film Viscosity (μ / ν)</span>
                <span className="metric-value" style={{ fontSize: '0.98rem' }}>
                  {formatNumber(result.viscosityFilmPaS * 1e6, formatConfig)} μPa·s
                </span>
                <span className="metric-sub">
                  ν = {formatNumber(result.kinematicViscosityFilmM2S * 1e6, formatConfig)} mm²/s
                </span>
              </div>

              <div className="metric-tile">
                <span className="metric-label">Mix Specific Heat (Cp)</span>
                <span className="metric-value" style={{ fontSize: '0.98rem' }}>
                  {formatNumber(result.cpMixJKgK, formatConfig)} J/(kg·K)
                </span>
                <span className="metric-sub">
                  M_mix = {formatNumber(result.molarMassKgMol * 1e3, formatConfig)} g/mol
                </span>
              </div>
            </div>

            <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Ri = Gr / Re² = g · β · |T_wall − T_mix| · L / U² · β = 1 / T_film · T_mix = Σ(ṁᵢ·Cpᵢ·Tᵢ) / Σ(ṁᵢ·Cpᵢ)
            </div>
          </section>
        </>
      ) : (
        <section className="panel" style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          Enter positive flow rate(s), valid temperatures (&gt; 0 K), positive tube ID, and absolute pressure &gt; 0 to compute Richardson number.
        </section>
      )}
    </main>
  )
}
