import { useMemo } from 'react'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, type FormatConfig, type FormatMode } from '../math/format'
import { useSessionState } from '../state/useSessionState'
import {
  computePipeFlow,
  FLUID_PRESETS,
  type PipeDiameterUnit,
  type PipeFlowUnit,
} from '../tools/custom/pipeFlow'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton, PasteButton } from './ClipboardControls'
import { FormatBar } from './FormatBar'

interface PipeFlowToolProps {
  formatConfig: FormatConfig
  showFormatBar: boolean
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
  onNotify: (msg: string) => void
}

export function PipeFlowTool({
  formatConfig,
  showFormatBar,
  onModeChange,
  onPrecisionChange,
  onNotify,
}: PipeFlowToolProps) {
  const [flowRaw, setFlowRaw] = useSessionState('pipe-flow:flowRaw', '10')
  const [flowUnit, setFlowUnit] = useSessionState<PipeFlowUnit>('pipe-flow:flowUnit', 'L_min')
  const [diamRaw, setDiamRaw] = useSessionState('pipe-flow:diamRaw', '10')
  const [diamUnit, setDiamUnit] = useSessionState<PipeDiameterUnit>('pipe-flow:diamUnit', 'mm')
  const [fluidId, setFluidId] = useSessionState('pipe-flow:fluidId', 'water-20c')
  const [customDensity, setCustomDensity] = useSessionState('pipe-flow:customDensity', '1000')
  const [customViscCp, setCustomViscCp] = useSessionState('pipe-flow:customViscCp', '1.0')

  const preset = FLUID_PRESETS.find((f) => f.id === fluidId) ?? FLUID_PRESETS[0]

  const result = useMemo(() => {
    const fEval = evaluateExpression(flowRaw)
    const dEval = evaluateExpression(diamRaw)
    if (!fEval.ok || !dEval.ok) return null

    let densityKgM3 = preset.densityKgM3
    let viscosityPaS = preset.viscosityPaS

    if (fluidId === 'custom') {
      const rhoEval = evaluateExpression(customDensity)
      const muEval = evaluateExpression(customViscCp)
      if (!rhoEval.ok || !muEval.ok) return null
      densityKgM3 = rhoEval.value
      viscosityPaS = muEval.value * 0.001 // cP -> Pa·s
    }

    return computePipeFlow({
      flowValue: fEval.value,
      flowUnit,
      diameterValue: dEval.value,
      diameterUnit: diamUnit,
      densityKgM3,
      viscosityPaS,
    })
  }, [flowRaw, flowUnit, diamRaw, diamUnit, fluidId, preset, customDensity, customViscCp])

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
          <label className="field-label" htmlFor="pipe-flow-input">
            <span>Volumetric Flow Rate</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>inline math ok</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="pipe-flow-input"
                type="text"
                className="field-input"
                value={flowRaw}
                onChange={(e) => setFlowRaw(e.target.value)}
              />
              <PasteButton onPaste={setFlowRaw} onNotify={onNotify} ariaLabel="Paste volumetric flow rate" />
            </div>
            <select
              className="field-select mono"
              aria-label="Flow rate unit"
              value={flowUnit}
              onChange={(e) => setFlowUnit(e.target.value as PipeFlowUnit)}
            >
              <option value="L_min">L/min</option>
              <option value="GPM">GPM</option>
              <option value="m3_hr">m³/hr</option>
              <option value="mL_min">mL/min</option>
              <option value="CFM">CFM</option>
            </select>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="pipe-id-input">
            <span>Pipe / Tube Inner Diameter (ID)</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>e.g. 0.5 - 2*0.035</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="pipe-id-input"
                type="text"
                className="field-input"
                value={diamRaw}
                onChange={(e) => setDiamRaw(e.target.value)}
              />
              <PasteButton onPaste={setDiamRaw} onNotify={onNotify} ariaLabel="Paste pipe inner diameter" />
            </div>
            <select
              className="field-select mono"
              aria-label="Diameter unit"
              value={diamUnit}
              onChange={(e) => setDiamUnit(e.target.value as PipeDiameterUnit)}
            >
              <option value="mm">mm</option>
              <option value="in">in</option>
            </select>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="pipe-fluid-select">
            <span>Fluid Properties</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>
              {fluidId !== 'custom' ? `ρ=${preset.densityKgM3} kg/m³ · ${preset.note}` : 'custom'}
            </span>
          </label>
          <select
            id="pipe-fluid-select"
            className="field-select"
            value={fluidId}
            onChange={(e) => setFluidId(e.target.value)}
          >
            {FLUID_PRESETS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        {fluidId === 'custom' && (
          <div className="field-row">
            <div className="field-group" style={{ flex: 1 }}>
              <label className="field-label" htmlFor="custom-rho">Density (kg/m³)</label>
              <div className="input-with-paste">
                <input
                  id="custom-rho"
                  type="text"
                  className="field-input"
                  value={customDensity}
                  onChange={(e) => setCustomDensity(e.target.value)}
                />
                <PasteButton onPaste={setCustomDensity} onNotify={onNotify} ariaLabel="Paste density" />
              </div>
            </div>
            <div className="field-group" style={{ flex: 1 }}>
              <label className="field-label" htmlFor="custom-mu">Viscosity (cP)</label>
              <div className="input-with-paste">
                <input
                  id="custom-mu"
                  type="text"
                  className="field-input"
                  value={customViscCp}
                  onChange={(e) => setCustomViscCp(e.target.value)}
                />
                <PasteButton onPaste={setCustomViscCp} onNotify={onNotify} ariaLabel="Paste viscosity" />
              </div>
            </div>
          </div>
        )}
      </section>

      {result ? (
        <section className="metrics-grid">
          {(() => {
            const velMs = formatNumber(result.velocityMS, formatConfig)
            const reVal = formatNumber(result.reynolds, formatConfig)
            const massKgHr = formatNumber(result.massFlowKgHr, formatConfig)
            const dynKPa = formatNumber(result.dynamicPressurePa / 1000, formatConfig)
            const areaMm2 = formatNumber(result.areaMm2, formatConfig)
            return (
              <>
                <div className="metric-tile copyable" onClick={() => copyTile(velMs, `${velMs} m/s`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Velocity</span>
                    <CopyButton value={velMs} label={`${velMs} m/s`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{velMs} m/s</span>
                  <span className="metric-sub">{formatNumber(result.velocityFtS, formatConfig)} ft/s</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(reVal, `Re ${reVal}`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Reynolds Number</span>
                    <CopyButton value={reVal} label={`Re ${reVal}`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{reVal}</span>
                  <span className={`regime-badge ${result.regime.toLowerCase()}`}>
                    {result.regime}
                  </span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(massKgHr, `${massKgHr} kg/hr`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Mass Flow</span>
                    <CopyButton value={massKgHr} label={`${massKgHr} kg/hr`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{massKgHr} kg/hr</span>
                  <span className="metric-sub">{formatNumber(result.massFlowLbHr, formatConfig)} lb/hr</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(dynKPa, `${dynKPa} kPa`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Dynamic Pressure</span>
                    <CopyButton value={dynKPa} label={`${dynKPa} kPa`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{dynKPa} kPa</span>
                  <span className="metric-sub">{formatNumber(result.dynamicPressurePsi, formatConfig)} psi</span>
                </div>

                <div className="metric-tile wide copyable" onClick={() => copyTile(areaMm2, `${areaMm2} mm²`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Cross-Sectional Flow Area</span>
                    <CopyButton value={areaMm2} label={`${areaMm2} mm²`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">
                    {areaMm2} mm²{' '}
                    <span className="metric-sub">/ {formatNumber(result.areaIn2, formatConfig)} in²</span>
                  </span>
                </div>
              </>
            )
          })()}
        </section>
      ) : (
        <div className="panel" style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.88rem' }}>
          Enter positive values for flow rate, pipe ID, density, and viscosity.
        </div>
      )}
    </main>
  )
}
