import { useMemo } from 'react'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, type FormatConfig, type FormatMode } from '../math/format'
import { useSessionState } from '../state/useSessionState'
import type { GasPressureUnit, GasTemperatureUnit } from '../tools/custom/gasFlow'
import {
  computePurgeTime,
  type PurgeFlowUnit,
  type PurgeVolumeUnit,
  type TargetResidualUnit,
} from '../tools/custom/purgeTime'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton, PasteButton } from './ClipboardControls'
import { FormatBar } from './FormatBar'

interface PurgeTimeToolProps {
  formatConfig: FormatConfig
  showFormatBar: boolean
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
  onNotify: (msg: string) => void
}

export function PurgeTimeTool({
  formatConfig,
  showFormatBar,
  onModeChange,
  onPrecisionChange,
  onNotify,
}: PurgeTimeToolProps) {
  const [volRaw, setVolRaw] = useSessionState('purge:volRaw', '10')
  const [volUnit, setVolUnit] = useSessionState<PurgeVolumeUnit>('purge:volUnit', 'L')
  const [flowRaw, setFlowRaw] = useSessionState('purge:flowRaw', '5')
  const [flowUnit, setFlowUnit] = useSessionState<PurgeFlowUnit>('purge:flowUnit', 'SLPM')
  const [pressRaw, setPressRaw] = useSessionState('purge:pressRaw', '0')
  const [pressUnit, setPressUnit] = useSessionState<GasPressureUnit>('purge:pressUnit', 'psig')
  const [tempRaw, setTempRaw] = useSessionState('purge:tempRaw', '20')
  const [tempUnit, setTempUnit] = useSessionState<GasTemperatureUnit>('purge:tempUnit', 'C')
  const [targetRaw, setTargetRaw] = useSessionState('purge:targetRaw', '1')
  const [targetUnit, setTargetUnit] = useSessionState<TargetResidualUnit>('purge:targetUnit', 'pct')

  const result = useMemo(() => {
    const v = evaluateExpression(volRaw)
    const f = evaluateExpression(flowRaw)
    const p = evaluateExpression(pressRaw)
    const t = evaluateExpression(tempRaw)
    const r = evaluateExpression(targetRaw)
    if (!v.ok || !f.ok || !p.ok || !t.ok || !r.ok) return null

    return computePurgeTime({
      volumeValue: v.value,
      volumeUnit: volUnit,
      flowValue: f.value,
      flowUnit,
      gaugePressureValue: p.value,
      gaugePressureUnit: pressUnit,
      temperatureValue: t.value,
      temperatureUnit: tempUnit,
      targetResidualValue: r.value,
      targetResidualUnit: targetUnit,
    })
  }, [volRaw, volUnit, flowRaw, flowUnit, pressRaw, pressUnit, tempRaw, tempUnit, targetRaw, targetUnit])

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
        <div className="field-group">
          <label className="field-label" htmlFor="purge-vol">
            <span>Chamber / System Volume</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="purge-vol"
                type="text"
                className="field-input"
                value={volRaw}
                onChange={(e) => setVolRaw(e.target.value)}
              />
              <PasteButton onPaste={setVolRaw} onNotify={onNotify} ariaLabel="Paste chamber volume" />
            </div>
            <select
              className="field-select mono"
              aria-label="Volume unit"
              value={volUnit}
              onChange={(e) => setVolUnit(e.target.value as PurgeVolumeUnit)}
            >
              <option value="L">L</option>
              <option value="mL">mL</option>
              <option value="ft3">ft³</option>
              <option value="in3">in³</option>
              <option value="gal">gal</option>
            </select>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="purge-flow">
            <span>Purge Gas Flow Rate</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="purge-flow"
                type="text"
                className="field-input"
                value={flowRaw}
                onChange={(e) => setFlowRaw(e.target.value)}
              />
              <PasteButton onPaste={setFlowRaw} onNotify={onNotify} ariaLabel="Paste purge flow rate" />
            </div>
            <select
              className="field-select mono"
              aria-label="Purge flow unit"
              value={flowUnit}
              onChange={(e) => setFlowUnit(e.target.value as PurgeFlowUnit)}
            >
              <option value="SLPM">SLPM</option>
              <option value="SCCM">SCCM</option>
              <option value="L_min">ALPM</option>
              <option value="SCFM">SCFM</option>
            </select>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="purge-target">
            <span>Target Residual Concentration (C / C₀)</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="purge-target"
                type="text"
                className="field-input"
                value={targetRaw}
                onChange={(e) => setTargetRaw(e.target.value)}
              />
              <PasteButton onPaste={setTargetRaw} onNotify={onNotify} ariaLabel="Paste target residual" />
            </div>
            <select
              className="field-select mono"
              aria-label="Residual concentration unit"
              value={targetUnit}
              onChange={(e) => setTargetUnit(e.target.value as TargetResidualUnit)}
            >
              <option value="pct">%</option>
              <option value="ppm">ppm</option>
            </select>
          </div>
          <div className="filter-pills" style={{ marginTop: 4 }}>
            {[
              { label: '1% (4.6τ)', val: '1', unit: 'pct' as const },
              { label: '0.1% (6.9τ)', val: '0.1', unit: 'pct' as const },
              { label: '100 ppm', val: '100', unit: 'ppm' as const },
              { label: '10 ppm', val: '10', unit: 'ppm' as const },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                className={`pill-btn ${targetRaw === p.val && targetUnit === p.unit ? 'amber' : ''}`}
                onClick={() => {
                  setTargetRaw(p.val)
                  setTargetUnit(p.unit)
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field-row">
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="purge-press">Chamber Pressure</label>
            <div className="field-row">
              <div className="input-with-paste">
                <input
                  id="purge-press"
                  type="text"
                  className="field-input"
                  value={pressRaw}
                  onChange={(e) => setPressRaw(e.target.value)}
                />
                <PasteButton onPaste={setPressRaw} onNotify={onNotify} ariaLabel="Paste chamber pressure" />
              </div>
              <select
                className="field-select mono"
                aria-label="Chamber pressure unit"
                value={pressUnit}
                onChange={(e) => setPressUnit(e.target.value as GasPressureUnit)}
              >
                <option value="psig">psig</option>
                <option value="barg">bar(g)</option>
                <option value="kPag">kPa(g)</option>
                <option value="inH2Og">inH₂O(g)</option>
              </select>
            </div>
          </div>
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="purge-temp">Temp</label>
            <div className="field-row">
              <div className="input-with-paste">
                <input
                  id="purge-temp"
                  type="text"
                  className="field-input"
                  value={tempRaw}
                  onChange={(e) => setTempRaw(e.target.value)}
                />
                <PasteButton onPaste={setTempRaw} onNotify={onNotify} ariaLabel="Paste chamber temperature" />
              </div>
              <select
                className="field-select mono"
                aria-label="Chamber temperature unit"
                value={tempUnit}
                onChange={(e) => setTempUnit(e.target.value as GasTemperatureUnit)}
              >
                <option value="C">°C</option>
                <option value="F">°F</option>
                <option value="K">K</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {result ? (
        <section className="metrics-grid">
          {(() => {
            const purgeMin = formatNumber(result.purgeTimeMin, formatConfig)
            const tauSec = formatNumber(result.residenceTimeSec, formatConfig)
            const exchStr = formatNumber(result.volumeExchanges, formatConfig)
            const gasL = formatNumber(result.totalGasStdL, formatConfig)
            return (
              <>
                <div className="metric-tile copyable" onClick={() => copyTile(purgeMin, `${purgeMin} min`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Purge Time</span>
                    <CopyButton value={purgeMin} label={`${purgeMin} min`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{purgeMin} min</span>
                  <span className="metric-sub">
                    {formatNumber(result.purgeTimeHr, formatConfig)} hr · {formatNumber(result.purgeTimeSec, formatConfig)} s
                  </span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(tauSec, `${tauSec} s`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Residence Time (τ)</span>
                    <CopyButton value={tauSec} label={`${tauSec} s`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{tauSec} s</span>
                  <span className="metric-sub">{formatNumber(result.residenceTimeMin, formatConfig)} min (1 vol)</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(exchStr, `${exchStr} τ`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Volume Exchanges</span>
                    <CopyButton value={exchStr} label={`${exchStr} τ`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{exchStr} τ</span>
                  <span className="metric-sub">CSTR perfect-mixing model</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(gasL, `${gasL} std L`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Total Gas Needed</span>
                    <CopyButton value={gasL} label={`${gasL} std L`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{gasL} std L</span>
                  <span className="metric-sub">{formatNumber(result.totalGasStdFt3, formatConfig)} scf</span>
                </div>
              </>
            )
          })()}
        </section>
      ) : (
        <div className="panel" style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.88rem' }}>
          Enter positive volume &amp; flow, valid pressure/temperature, and target residual between 0 and 100%.
        </div>
      )}
    </main>
  )
}
