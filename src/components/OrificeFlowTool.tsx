import { useMemo } from 'react'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, type FormatConfig, type FormatMode } from '../math/format'
import { useSessionState } from '../state/useSessionState'
import {
  GAS_PRESETS,
  type GasDiameterUnit,
  type GasId,
  type GasPressureUnit,
  type GasTemperatureUnit,
} from '../tools/custom/gasFlow'
import { computeOrificeFlow, type OrificeMode } from '../tools/custom/orificeFlow'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton, PasteButton } from './ClipboardControls'
import { FormatBar } from './FormatBar'

interface OrificeFlowToolProps {
  formatConfig: FormatConfig
  showFormatBar: boolean
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
  onNotify: (msg: string) => void
}

export function OrificeFlowTool({
  formatConfig,
  showFormatBar,
  onModeChange,
  onPrecisionChange,
  onNotify,
}: OrificeFlowToolProps) {
  const [mode, setMode] = useSessionState<OrificeMode>('orifice:mode', 'orifice')
  const [gasId, setGasId] = useSessionState<GasId>('orifice:gasId', 'nitrogen')
  const [p1Raw, setP1Raw] = useSessionState('orifice:p1Raw', '30')
  const [p1Unit, setP1Unit] = useSessionState<GasPressureUnit>('orifice:p1Unit', 'psig')
  const [p2Raw, setP2Raw] = useSessionState('orifice:p2Raw', '0')
  const [p2Unit, setP2Unit] = useSessionState<GasPressureUnit>('orifice:p2Unit', 'psig')
  const [tempRaw, setTempRaw] = useSessionState('orifice:tempRaw', '20')
  const [tempUnit, setTempUnit] = useSessionState<GasTemperatureUnit>('orifice:tempUnit', 'C')
  const [diamRaw, setDiamRaw] = useSessionState('orifice:diamRaw', '1.0')
  const [diamUnit, setDiamUnit] = useSessionState<GasDiameterUnit>('orifice:diamUnit', 'mm')
  const [cdRaw, setCdRaw] = useSessionState('orifice:cdRaw', '0.62')
  const [cvRaw, setCvRaw] = useSessionState('orifice:cvRaw', '0.05')

  const result = useMemo(() => {
    const p1 = evaluateExpression(p1Raw)
    const p2 = evaluateExpression(p2Raw)
    const t = evaluateExpression(tempRaw)
    const d = evaluateExpression(diamRaw)
    const cd = evaluateExpression(cdRaw)
    const cv = evaluateExpression(cvRaw)
    if (!p1.ok || !p2.ok || !t.ok) return null
    if (mode === 'orifice' && (!d.ok || !cd.ok)) return null
    if (mode === 'cv' && !cv.ok) return null

    return computeOrificeFlow({
      mode,
      gasId,
      upstreamPressureValue: p1.value,
      upstreamPressureUnit: p1Unit,
      downstreamPressureValue: p2.value,
      downstreamPressureUnit: p2Unit,
      temperatureValue: t.value,
      temperatureUnit: tempUnit,
      orificeDiameterValue: d.ok ? d.value : 1,
      orificeDiameterUnit: diamUnit,
      dischargeCoeff: cd.ok ? cd.value : 0.62,
      cvValue: cv.ok ? cv.value : 0.05,
    })
  }, [mode, gasId, p1Raw, p1Unit, p2Raw, p2Unit, tempRaw, tempUnit, diamRaw, diamUnit, cdRaw, cvRaw])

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

      <section className="panel form-grid">
        <div className="filter-pills">
          <button
            type="button"
            className={`pill-btn ${mode === 'orifice' ? 'amber' : ''}`}
            onClick={() => setMode('orifice')}
          >
            ORIFICE (d, Cd)
          </button>
          <button
            type="button"
            className={`pill-btn ${mode === 'cv' ? 'amber' : ''}`}
            onClick={() => setMode('cv')}
          >
            VALVE Cv
          </button>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="orifice-gas-select">
            <span>Gas</span>
          </label>
          <select
            id="orifice-gas-select"
            className="field-select"
            value={gasId}
            onChange={(e) => setGasId(e.target.value as GasId)}
          >
            {GAS_PRESETS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="orifice-p1">
            <span>Upstream Gauge Pressure (P₁)</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="orifice-p1"
                type="text"
                className="field-input"
                value={p1Raw}
                onChange={(e) => setP1Raw(e.target.value)}
              />
              <PasteButton onPaste={setP1Raw} onNotify={onNotify} ariaLabel="Paste upstream pressure" />
            </div>
            <select
              className="field-select mono"
              aria-label="Upstream pressure unit"
              value={p1Unit}
              onChange={(e) => setP1Unit(e.target.value as GasPressureUnit)}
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
          <label className="field-label" htmlFor="orifice-p2">
            <span>Downstream Gauge Pressure (P₂)</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="orifice-p2"
                type="text"
                className="field-input"
                value={p2Raw}
                onChange={(e) => setP2Raw(e.target.value)}
              />
              <PasteButton onPaste={setP2Raw} onNotify={onNotify} ariaLabel="Paste downstream pressure" />
            </div>
            <select
              className="field-select mono"
              aria-label="Downstream pressure unit"
              value={p2Unit}
              onChange={(e) => setP2Unit(e.target.value as GasPressureUnit)}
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
          <label className="field-label" htmlFor="orifice-temp">
            <span>Gas Temperature</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="orifice-temp"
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

        {mode === 'orifice' ? (
          <div className="field-row">
            <div className="field-group" style={{ flex: 2 }}>
              <label className="field-label" htmlFor="orifice-diam">Orifice Diameter</label>
              <div className="field-row">
                <div className="input-with-paste">
                  <input
                    id="orifice-diam"
                    type="text"
                    className="field-input"
                    value={diamRaw}
                    onChange={(e) => setDiamRaw(e.target.value)}
                  />
                  <PasteButton onPaste={setDiamRaw} onNotify={onNotify} ariaLabel="Paste orifice diameter" />
                </div>
                <select
                  className="field-select mono"
                  aria-label="Orifice diameter unit"
                  value={diamUnit}
                  onChange={(e) => setDiamUnit(e.target.value as GasDiameterUnit)}
                >
                  <option value="mm">mm</option>
                  <option value="in">in</option>
                </select>
              </div>
            </div>
            <div className="field-group" style={{ flex: 1 }}>
              <label className="field-label" htmlFor="orifice-cd">Cd</label>
              <div className="input-with-paste">
                <input
                  id="orifice-cd"
                  type="text"
                  className="field-input"
                  value={cdRaw}
                  onChange={(e) => setCdRaw(e.target.value)}
                />
                <PasteButton onPaste={setCdRaw} onNotify={onNotify} ariaLabel="Paste discharge coefficient" />
              </div>
            </div>
          </div>
        ) : (
          <div className="field-group">
            <label className="field-label" htmlFor="orifice-cv">
              <span>Valve Flow Coefficient (Cv)</span>
              <span className="mono" style={{ color: 'var(--text-muted)' }}>Swagelok / ISA</span>
            </label>
            <div className="input-with-paste">
              <input
                id="orifice-cv"
                type="text"
                className="field-input"
                value={cvRaw}
                onChange={(e) => setCvRaw(e.target.value)}
              />
              <PasteButton onPaste={setCvRaw} onNotify={onNotify} ariaLabel="Paste valve Cv" />
            </div>
          </div>
        )}
      </section>

      {result ? (
        <section className="metrics-grid">
          {(() => {
            const slpmStr = formatNumber(result.slpm, formatConfig)
            const massGMin = formatNumber(result.massFlowGMin, formatConfig)
            const dpPsi = formatNumber(result.deltaPPsi, formatConfig)
            const cvStr = formatNumber(result.equivalentCv, formatConfig)
            return (
              <>
                <div className="metric-tile copyable" onClick={() => copyTile(slpmStr, `${slpmStr} SLPM`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Standard Flow</span>
                    <CopyButton value={slpmStr} label={`${slpmStr} SLPM`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{slpmStr} SLPM</span>
                  <span className="metric-sub">{formatNumber(result.scfm, formatConfig)} SCFM</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(massGMin, `${massGMin} g/min`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Mass Flow</span>
                    <CopyButton value={massGMin} label={`${massGMin} g/min`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{massGMin} g/min</span>
                  <span className="metric-sub">{formatNumber(result.massFlowKgHr, formatConfig)} kg/hr</span>
                </div>

                <div className="metric-tile">
                  <span className="metric-label">Flow Regime</span>
                  <span className={`regime-badge ${result.isChoked ? 'turbulent' : 'laminar'}`}>
                    {result.isChoked ? 'Choked (Sonic)' : 'Subsonic'}
                  </span>
                  <span className="metric-sub">
                    P₂/P₁ = {result.pressureRatio.toFixed(3)} (crit {result.criticalRatio.toFixed(3)})
                  </span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(dpPsi, `${dpPsi} psi`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Pressure Drop (ΔP)</span>
                    <CopyButton value={dpPsi} label={`${dpPsi} psi`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{dpPsi} psi</span>
                  <span className="metric-sub">{formatNumber(result.deltaPKPa, formatConfig)} kPa</span>
                </div>

                <div className="metric-tile wide copyable" onClick={() => copyTile(cvStr, `Cv ${cvStr}`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Equivalent Valve Cv</span>
                    <CopyButton value={cvStr} label={`Cv ${cvStr}`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">Cv = {cvStr}</span>
                  <span className="metric-sub">SLPM referenced to 0 °C, 1 atm (STP)</span>
                </div>
              </>
            )
          })()}
        </section>
      ) : (
        <div className="panel" style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.88rem' }}>
          Ensure P₁ ≥ P₂ (both &gt; 0 abs), temperature &gt; 0 K, and positive orifice / Cv inputs.
        </div>
      )}
    </main>
  )
}
