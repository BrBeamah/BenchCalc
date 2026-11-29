import { useMemo } from 'react'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, type FormatConfig, type FormatMode } from '../math/format'
import { useSessionState } from '../state/useSessionState'
import type { GasTemperatureUnit } from '../tools/custom/gasFlow'
import {
  computeThermalPower,
  THERMAL_MEDIA,
  THERMAL_MEDIA_MAP,
  type ThermalFlowUnit,
  type ThermalMediumId,
} from '../tools/custom/thermalPower'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton, PasteButton } from './ClipboardControls'
import { FormatBar } from './FormatBar'

interface ThermalPowerToolProps {
  formatConfig: FormatConfig
  showFormatBar: boolean
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
  onNotify: (msg: string) => void
}

export function ThermalPowerTool({
  formatConfig,
  showFormatBar,
  onModeChange,
  onPrecisionChange,
  onNotify,
}: ThermalPowerToolProps) {
  const [mediumId, setMediumId] = useSessionState<ThermalMediumId>('thermal:mediumId', 'nitrogen')
  const [flowRaw, setFlowRaw] = useSessionState('thermal:flowRaw', '20')
  const [flowUnit, setFlowUnit] = useSessionState<ThermalFlowUnit>('thermal:flowUnit', 'SLPM')
  const [tInRaw, setTInRaw] = useSessionState('thermal:tInRaw', '20')
  const [tOutRaw, setTOutRaw] = useSessionState('thermal:tOutRaw', '300')
  const [tempUnit, setTempUnit] = useSessionState<GasTemperatureUnit>('thermal:tempUnit', 'C')
  const [effRaw, setEffRaw] = useSessionState('thermal:effRaw', '100')
  const [customCpRaw, setCustomCpRaw] = useSessionState('thermal:customCpRaw', '1000')

  const medium = THERMAL_MEDIA_MAP[mediumId]

  const result = useMemo(() => {
    const f = evaluateExpression(flowRaw)
    const tIn = evaluateExpression(tInRaw)
    const tOut = evaluateExpression(tOutRaw)
    const eff = evaluateExpression(effRaw)
    const cp = evaluateExpression(customCpRaw)
    if (!f.ok || !tIn.ok || !tOut.ok || !eff.ok) return null
    if (mediumId === 'custom' && !cp.ok) return null

    return computeThermalPower({
      mediumId,
      flowValue: f.value,
      flowUnit,
      tempInValue: tIn.value,
      tempOutValue: tOut.value,
      tempUnit,
      efficiencyPct: eff.value,
      customCpJKgK: cp.ok ? cp.value : undefined,
    })
  }, [mediumId, flowRaw, flowUnit, tInRaw, tOutRaw, tempUnit, effRaw, customCpRaw])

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
          <label className="field-label" htmlFor="thermal-medium">
            <span>Fluid / Gas</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>
              {mediumId !== 'custom' ? `Cp = ${medium.cpJKgK} J/(kg·K)` : 'custom Cp'}
            </span>
          </label>
          <select
            id="thermal-medium"
            className="field-select"
            value={mediumId}
            onChange={(e) => {
              const nextId = e.target.value as ThermalMediumId
              setMediumId(nextId)
              const nextMed = THERMAL_MEDIA_MAP[nextId]
              if (nextMed.phase === 'gas' && (flowUnit === 'L_min' || flowUnit === 'GPM')) {
                setFlowUnit('SLPM')
              } else if (nextMed.phase === 'liquid' && (flowUnit === 'SLPM' || flowUnit === 'SCCM')) {
                setFlowUnit('L_min')
              }
            }}
          >
            {THERMAL_MEDIA.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {mediumId === 'custom' && (
          <div className="field-group">
            <label className="field-label" htmlFor="thermal-cp">Specific Heat Cp (J/kg·K)</label>
            <div className="input-with-paste">
              <input
                id="thermal-cp"
                type="text"
                className="field-input"
                value={customCpRaw}
                onChange={(e) => setCustomCpRaw(e.target.value)}
              />
              <PasteButton onPaste={setCustomCpRaw} onNotify={onNotify} ariaLabel="Paste specific heat" />
            </div>
          </div>
        )}

        <div className="field-group">
          <label className="field-label" htmlFor="thermal-flow">
            <span>Flow Rate</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>
              {flowUnit === 'SLPM' || flowUnit === 'SCCM' ? 'STP: 0 °C, 1 atm' : 'inline math ok'}
            </span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="thermal-flow"
                type="text"
                className="field-input"
                value={flowRaw}
                onChange={(e) => setFlowRaw(e.target.value)}
              />
              <PasteButton onPaste={setFlowRaw} onNotify={onNotify} ariaLabel="Paste flow rate" />
            </div>
            <select
              className="field-select mono"
              aria-label="Flow rate unit"
              value={flowUnit}
              onChange={(e) => setFlowUnit(e.target.value as ThermalFlowUnit)}
            >
              {medium.phase === 'gas' ? (
                <>
                  <option value="SLPM">SLPM</option>
                  <option value="SCCM">SCCM</option>
                </>
              ) : (
                <>
                  <option value="L_min">L/min</option>
                  <option value="GPM">GPM</option>
                </>
              )}
              <option value="g_min">g/min</option>
              <option value="kg_hr">kg/hr</option>
              <option value="lb_hr">lb/hr</option>
            </select>
          </div>
        </div>

        <div className="field-row">
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="thermal-tin">T in</label>
            <div className="input-with-paste">
              <input
                id="thermal-tin"
                type="text"
                className="field-input"
                value={tInRaw}
                onChange={(e) => setTInRaw(e.target.value)}
              />
              <PasteButton onPaste={setTInRaw} onNotify={onNotify} ariaLabel="Paste inlet temperature" />
            </div>
          </div>
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="thermal-tout">T out</label>
            <div className="input-with-paste">
              <input
                id="thermal-tout"
                type="text"
                className="field-input"
                value={tOutRaw}
                onChange={(e) => setTOutRaw(e.target.value)}
              />
              <PasteButton onPaste={setTOutRaw} onNotify={onNotify} ariaLabel="Paste outlet temperature" />
            </div>
          </div>
          <div className="field-group" style={{ width: 72 }}>
            <label className="field-label" htmlFor="thermal-tunit">Unit</label>
            <select
              id="thermal-tunit"
              className="field-select mono"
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
          <label className="field-label" htmlFor="thermal-eff">
            <span>Heater / Chiller Efficiency (%)</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>e.g. 85 for heat loss</span>
          </label>
          <div className="input-with-paste">
            <input
              id="thermal-eff"
              type="text"
              className="field-input"
              value={effRaw}
              onChange={(e) => setEffRaw(e.target.value)}
            />
            <PasteButton onPaste={setEffRaw} onNotify={onNotify} ariaLabel="Paste efficiency percent" />
          </div>
        </div>
      </section>

      {result ? (
        <section className="metrics-grid">
          {(() => {
            const wStr = formatNumber(result.powerW, formatConfig)
            const reqW = formatNumber(result.requiredInputW, formatConfig)
            const dtC = formatNumber(result.deltaTC, formatConfig)
            const massGMin = formatNumber(result.massFlowGMin, formatConfig)
            return (
              <>
                <div className="metric-tile copyable" onClick={() => copyTile(wStr, `${wStr} W`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">{result.mode} Duty (Q)</span>
                    <CopyButton value={wStr} label={`${wStr} W`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{wStr} W</span>
                  <span className="metric-sub">
                    {formatNumber(result.powerKW, formatConfig)} kW · {formatNumber(result.powerBtuHr, formatConfig)} BTU/hr
                  </span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(reqW, `${reqW} W`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Required Input</span>
                    <CopyButton value={reqW} label={`${reqW} W`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{reqW} W</span>
                  <span className="metric-sub">{formatNumber(result.requiredInputKW, formatConfig)} kW</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(dtC, `${dtC} °C`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">ΔT</span>
                    <CopyButton value={dtC} label={`${dtC} °C`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{dtC} °C</span>
                  <span className="metric-sub">{formatNumber(result.deltaTF, formatConfig)} °F</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(massGMin, `${massGMin} g/min`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Mass Flow</span>
                    <CopyButton value={massGMin} label={`${massGMin} g/min`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{massGMin} g/min</span>
                  <span className="metric-sub">{formatNumber(result.massFlowKgHr, formatConfig)} kg/hr</span>
                </div>
              </>
            )
          })()}
        </section>
      ) : (
        <div className="panel" style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.88rem' }}>
          Enter valid non-negative flow, temperatures &gt; 0 K, and positive efficiency / Cp.
        </div>
      )}
    </main>
  )
}
