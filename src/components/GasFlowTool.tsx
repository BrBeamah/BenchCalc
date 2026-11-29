import { Plus, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, type FormatConfig, type FormatMode } from '../math/format'
import { useSessionState } from '../state/useSessionState'
import {
  computeGasFlow,
  GAS_PRESETS,
  type GasDiameterUnit,
  type GasId,
  type GasLengthUnit,
  type GasMassFlowUnit,
  type GasPressureUnit,
  type GasTemperatureUnit,
} from '../tools/custom/gasFlow'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton, PasteButton } from './ClipboardControls'
import { FormatBar } from './FormatBar'

interface GasFlowToolProps {
  formatConfig: FormatConfig
  showFormatBar: boolean
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
  onNotify: (msg: string) => void
}

interface GasStreamRow {
  id: string
  gasId: GasId
  flowRaw: string
  flowUnit: GasMassFlowUnit
}

const DEFAULT_STREAMS: GasStreamRow[] = [
  { id: 'stream-1', gasId: 'nitrogen', flowRaw: '10', flowUnit: 'SLPM' },
]

export function GasFlowTool({
  formatConfig,
  showFormatBar,
  onModeChange,
  onPrecisionChange,
  onNotify,
}: GasFlowToolProps) {
  const [streams, setStreams] = useSessionState<GasStreamRow[]>('gas-flow:streams', DEFAULT_STREAMS)
  const [pressureRaw, setPressureRaw] = useSessionState('gas-flow:pressureRaw', '0')
  const [pressureUnit, setPressureUnit] = useSessionState<GasPressureUnit>('gas-flow:pressureUnit', 'psig')
  const [tempRaw, setTempRaw] = useSessionState('gas-flow:tempRaw', '20')
  const [tempUnit, setTempUnit] = useSessionState<GasTemperatureUnit>('gas-flow:tempUnit', 'C')
  const [diamRaw, setDiamRaw] = useSessionState('gas-flow:diamRaw', '4.57')
  const [diamUnit, setDiamUnit] = useSessionState<GasDiameterUnit>('gas-flow:diamUnit', 'mm')
  const [lengthRaw, setLengthRaw] = useSessionState('gas-flow:lengthRaw', '5')
  const [lengthUnit, setLengthUnit] = useSessionState<GasLengthUnit>('gas-flow:lengthUnit', 'm')

  const updateStream = (rowId: string, patch: Partial<GasStreamRow>) => {
    setStreams((prev) => prev.map((row) => (row.id === rowId ? { ...row, ...patch } : row)))
  }

  const addStream = () => {
    setStreams((prev) => {
      const used = new Set(prev.map((r) => r.gasId))
      const nextGas = GAS_PRESETS.find((g) => !used.has(g.id))?.id ?? 'hydrogen'
      const lastUnit = prev[prev.length - 1]?.flowUnit ?? 'SLPM'
      return [
        ...prev,
        {
          id: `stream-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          gasId: nextGas,
          flowRaw: '0',
          flowUnit: lastUnit,
        },
      ]
    })
  }

  const removeStream = (rowId: string) => {
    setStreams((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== rowId) : prev))
  }

  const result = useMemo(() => {
    const pEval = evaluateExpression(pressureRaw)
    const tEval = evaluateExpression(tempRaw)
    const dEval = evaluateExpression(diamRaw)
    const lEval = evaluateExpression(lengthRaw)
    if (!pEval.ok || !tEval.ok || !dEval.ok || !lEval.ok) return null

    const parsedStreams: { gasId: GasId; massFlowValue: number; massFlowUnit: GasMassFlowUnit }[] = []
    for (const row of streams) {
      const fEval = evaluateExpression(row.flowRaw)
      if (!fEval.ok) return null
      parsedStreams.push({
        gasId: row.gasId,
        massFlowValue: fEval.value,
        massFlowUnit: row.flowUnit,
      })
    }

    return computeGasFlow({
      streams: parsedStreams,
      gaugePressureValue: pEval.value,
      gaugePressureUnit: pressureUnit,
      temperatureValue: tEval.value,
      temperatureUnit: tempUnit,
      diameterValue: dEval.value,
      diameterUnit: diamUnit,
      lengthValue: lEval.value,
      lengthUnit,
    })
  }, [
    streams,
    pressureRaw,
    pressureUnit,
    tempRaw,
    tempUnit,
    diamRaw,
    diamUnit,
    lengthRaw,
    lengthUnit,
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

      {/* Gas Streams Panel */}
      <section className="panel form-grid">
        <div className="section-header" style={{ marginBottom: 0 }}>
          <h2 className="section-label">Gas Streams ({streams.length})</h2>
          <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            SLPM/SCCM @ 0 °C, 1 atm
          </span>
        </div>

        <div className="gas-stream-list">
          {streams.map((row, idx) => (
            <div key={row.id} className="gas-stream-card">
              <div className="gas-stream-top">
                <select
                  className="field-select"
                  style={{ flex: 1, height: 38 }}
                  aria-label={`Gas ${idx + 1}`}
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
                    className="remove-gas-btn"
                    title="Remove gas stream"
                    aria-label={`Remove gas ${idx + 1}`}
                    onClick={() => removeStream(row.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>

              <div className="field-row">
                <div className="input-with-paste">
                  <input
                    id={`gas-flow-input-${row.id}`}
                    type="text"
                    className="field-input"
                    aria-label={`Flow rate for gas ${idx + 1}`}
                    value={row.flowRaw}
                    onChange={(e) => updateStream(row.id, { flowRaw: e.target.value })}
                  />
                  <PasteButton
                    onPaste={(txt) => updateStream(row.id, { flowRaw: txt })}
                    onNotify={onNotify}
                    ariaLabel={`Paste flow rate for gas ${idx + 1}`}
                  />
                </div>
                <select
                  className="field-select mono"
                  aria-label={`Flow unit for gas ${idx + 1}`}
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
            </div>
          ))}
        </div>

        <button type="button" className="add-gas-btn" onClick={addStream}>
          <Plus size={15} />
          <span>Add Gas Stream</span>
        </button>
      </section>

      {/* Shared Pipe & Outlet Conditions */}
      <section className="panel form-grid">
        <div className="field-group">
          <label className="field-label" htmlFor="gas-pressure-input">
            <span>Outlet Gauge Pressure</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>inline math ok</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="gas-pressure-input"
                type="text"
                className="field-input"
                value={pressureRaw}
                onChange={(e) => setPressureRaw(e.target.value)}
              />
              <PasteButton onPaste={setPressureRaw} onNotify={onNotify} ariaLabel="Paste outlet gauge pressure" />
            </div>
            <select
              className="field-select mono"
              aria-label="Gauge pressure unit"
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
          <label className="field-label" htmlFor="gas-temp-input">
            <span>Gas Temperature</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="gas-temp-input"
                type="text"
                className="field-input"
                value={tempRaw}
                onChange={(e) => setTempRaw(e.target.value)}
              />
              <PasteButton onPaste={setTempRaw} onNotify={onNotify} ariaLabel="Paste gas temperature" />
            </div>
            <select
              className="field-select mono"
              aria-label="Temperature unit"
              value={tempUnit}
              onChange={(e) => setTempUnit(e.target.value as GasTemperatureUnit)}
            >
              <option value="C">°C</option>
              <option value="F">°F</option>
              <option value="K">K</option>
            </select>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="gas-id-input">
            <span>Pipe / Tube Inner Diameter (ID)</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>e.g. 0.25 - 2*0.035</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="gas-id-input"
                type="text"
                className="field-input"
                value={diamRaw}
                onChange={(e) => setDiamRaw(e.target.value)}
              />
              <PasteButton onPaste={setDiamRaw} onNotify={onNotify} ariaLabel="Paste pipe inner diameter" />
            </div>
            <select
              className="field-select mono"
              aria-label="Pipe diameter unit"
              value={diamUnit}
              onChange={(e) => setDiamUnit(e.target.value as GasDiameterUnit)}
            >
              <option value="mm">mm</option>
              <option value="in">in</option>
            </select>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="gas-length-input">
            <span>Pipe Length</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="gas-length-input"
                type="text"
                className="field-input"
                value={lengthRaw}
                onChange={(e) => setLengthRaw(e.target.value)}
              />
              <PasteButton onPaste={setLengthRaw} onNotify={onNotify} ariaLabel="Paste pipe length" />
            </div>
            <select
              className="field-select mono"
              aria-label="Pipe length unit"
              value={lengthUnit}
              onChange={(e) => setLengthUnit(e.target.value as GasLengthUnit)}
            >
              <option value="m">m</option>
              <option value="ft">ft</option>
              <option value="in">in</option>
              <option value="mm">mm</option>
            </select>
          </div>
        </div>
      </section>

      {result ? (
        <section className="metrics-grid">
          {(() => {
            const dpPsi = formatNumber(result.backpressurePsi, formatConfig)
            const velMs = formatNumber(result.velocityMS, formatConfig)
            const reVal = formatNumber(result.reynolds, formatConfig)
            const inletPsi = formatNumber(result.inletGaugePressurePsi, formatConfig)
            const mixSlpm = formatNumber(result.totalSlpm, formatConfig)
            return (
              <>
                <div
                  className="metric-tile copyable"
                  onClick={() => copyTile(dpPsi, `${dpPsi} psi`)}
                >
                  <div className="metric-tile-head">
                    <span className="metric-label">Backpressure (ΔP)</span>
                    <CopyButton value={dpPsi} label={`${dpPsi} psi`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{dpPsi} psi</span>
                  <span className="metric-sub">
                    {formatNumber(result.backpressureKPa, formatConfig)} kPa · {formatNumber(result.backpressureBar, formatConfig)} bar
                  </span>
                </div>

                <div
                  className="metric-tile copyable"
                  onClick={() => copyTile(velMs, `${velMs} m/s`)}
                >
                  <div className="metric-tile-head">
                    <span className="metric-label">Fluid Velocity</span>
                    <CopyButton value={velMs} label={`${velMs} m/s`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{velMs} m/s</span>
                  <span className="metric-sub">
                    {formatNumber(result.velocityFtS, formatConfig)} ft/s
                    {result.mach >= 0.01 ? ` · Ma ${formatNumber(result.mach, { mode: 'fixed', precision: 2 })}` : ''}
                  </span>
                </div>

                <div
                  className="metric-tile copyable"
                  onClick={() => copyTile(reVal, `Re ${reVal}`)}
                >
                  <div className="metric-tile-head">
                    <span className="metric-label">Reynolds Number</span>
                    <CopyButton value={reVal} label={`Re ${reVal}`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{reVal}</span>
                  <span className={`regime-badge ${result.regime.toLowerCase()}`}>
                    {result.regime}
                  </span>
                </div>

                <div
                  className="metric-tile copyable"
                  onClick={() => copyTile(inletPsi, `${inletPsi} psig`)}
                >
                  <div className="metric-tile-head">
                    <span className="metric-label">Inlet Gauge Pressure</span>
                    <CopyButton value={inletPsi} label={`${inletPsi} psig`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{inletPsi} psig</span>
                  <span className="metric-sub">{formatNumber(result.inletGaugePressureKPa, formatConfig)} kPa(g)</span>
                </div>

                <div
                  className="metric-tile wide copyable"
                  onClick={() => copyTile(mixSlpm, `${mixSlpm} SLPM`)}
                >
                  <div className="metric-tile-head">
                    <span className="metric-label">
                      Mixture State (ε = 0.0015 mm drawn tubing)
                    </span>
                    <CopyButton value={mixSlpm} label={`${mixSlpm} SLPM`} onNotify={onNotify} />
                  </div>
                  {result.components.length > 1 && (
                    <>
                      <span className="metric-sub" style={{ color: 'var(--accent-cyan)' }}>
                        Mole %:{' '}
                        {result.components
                          .map((c) => `${(c.moleFraction * 100).toFixed(1)}% ${c.formula}`)
                          .join(' · ')}{' '}
                        (M = {(result.molarMassKgMol * 1000).toFixed(2)} g/mol)
                      </span>
                      <span className="metric-sub" style={{ color: 'var(--accent-amber)' }}>
                        Mass %:{' '}
                        {result.components
                          .map((c) => `${(c.massFraction * 100).toFixed(1)}% ${c.formula}`)
                          .join(' · ')}
                      </span>
                    </>
                  )}
                  <span className="metric-sub">
                    ρ = {formatNumber(result.densityKgM3, formatConfig)} kg/m³ · μ = {formatNumber(result.viscosityPaS * 1e6, formatConfig)} µPa·s · f = {formatNumber(result.frictionFactor, { mode: 'fixed', precision: 4 })}
                  </span>
                  <span className="metric-sub">
                    Total: {mixSlpm} SLPM · {formatNumber(result.massFlowGMin, formatConfig)} g/min ({formatNumber(result.massFlowKgHr, formatConfig)} kg/hr) · {formatNumber(result.actualFlowLpm, formatConfig)} ALPM
                    {result.mach >= 0.3 ? ' · High Mach' : ''}
                  </span>
                </div>
              </>
            )
          })()}
        </section>
      ) : (
        <div className="panel" style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.88rem' }}>
          Enter valid values (absolute pressure &gt; 0, temperature &gt; 0 K, positive pipe ID, non-negative flows &amp; length).
        </div>
      )}
    </main>
  )
}
