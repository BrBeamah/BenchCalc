import { useMemo } from 'react'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, type FormatConfig, type FormatMode } from '../math/format'
import { useSessionState } from '../state/useSessionState'
import type { GasTemperatureUnit } from '../tools/custom/gasFlow'
import {
  computeThermalExpansion,
  EXPANSION_MATERIAL_MAP,
  EXPANSION_MATERIALS,
  type ExpansionLengthUnit,
  type ExpansionMaterialId,
} from '../tools/custom/thermalExpansion'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton, PasteButton } from './ClipboardControls'
import { FormatBar } from './FormatBar'

interface ThermalExpansionToolProps {
  formatConfig: FormatConfig
  showFormatBar: boolean
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
  onNotify: (msg: string) => void
}

export function ThermalExpansionTool({
  formatConfig,
  showFormatBar,
  onModeChange,
  onPrecisionChange,
  onNotify,
}: ThermalExpansionToolProps) {
  const [materialId, setMaterialId] = useSessionState<ExpansionMaterialId>('expansion:materialId', 'ss316')
  const [customCteRaw, setCustomCteRaw] = useSessionState('expansion:customCteRaw', '16.0')
  const [lenRaw, setLenRaw] = useSessionState('expansion:lenRaw', '100')
  const [lenUnit, setLenUnit] = useSessionState<ExpansionLengthUnit>('expansion:lenUnit', 'mm')
  const [t1Raw, setT1Raw] = useSessionState('expansion:t1Raw', '20')
  const [t2Raw, setT2Raw] = useSessionState('expansion:t2Raw', '400')
  const [tempUnit, setTempUnit] = useSessionState<GasTemperatureUnit>('expansion:tempUnit', 'C')

  const mat = EXPANSION_MATERIAL_MAP[materialId]

  const result = useMemo(() => {
    const l = evaluateExpression(lenRaw)
    const t1 = evaluateExpression(t1Raw)
    const t2 = evaluateExpression(t2Raw)
    const cte = evaluateExpression(customCteRaw)
    if (!l.ok || !t1.ok || !t2.ok) return null
    if (materialId === 'custom' && !cte.ok) return null

    return computeThermalExpansion({
      materialId,
      customCtePpmK: cte.ok ? cte.value : undefined,
      lengthValue: l.value,
      lengthUnit: lenUnit,
      tempInitialValue: t1.value,
      tempFinalValue: t2.value,
      tempUnit,
    })
  }, [materialId, customCteRaw, lenRaw, lenUnit, t1Raw, t2Raw, tempUnit])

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
          <label className="field-label" htmlFor="exp-material">
            <span>Material</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>
              {materialId !== 'custom' ? `α = ${mat.ctePpmK} µm/(m·K)` : 'custom CTE'}
            </span>
          </label>
          <select
            id="exp-material"
            className="field-select"
            value={materialId}
            onChange={(e) => setMaterialId(e.target.value as ExpansionMaterialId)}
          >
            {EXPANSION_MATERIALS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {materialId === 'custom' && (
          <div className="field-group">
            <label className="field-label" htmlFor="exp-cte">Linear CTE α (µm/(m·K) or ppm/°C)</label>
            <div className="input-with-paste">
              <input
                id="exp-cte"
                type="text"
                className="field-input"
                value={customCteRaw}
                onChange={(e) => setCustomCteRaw(e.target.value)}
              />
              <PasteButton onPaste={setCustomCteRaw} onNotify={onNotify} ariaLabel="Paste custom CTE" />
            </div>
          </div>
        )}

        <div className="field-group">
          <label className="field-label" htmlFor="exp-len">
            <span>Initial Length / Diameter (L₀)</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="exp-len"
                type="text"
                className="field-input"
                value={lenRaw}
                onChange={(e) => setLenRaw(e.target.value)}
              />
              <PasteButton onPaste={setLenRaw} onNotify={onNotify} ariaLabel="Paste initial length" />
            </div>
            <select
              className="field-select mono"
              aria-label="Length unit"
              value={lenUnit}
              onChange={(e) => setLenUnit(e.target.value as ExpansionLengthUnit)}
            >
              <option value="mm">mm</option>
              <option value="in">in</option>
              <option value="m">m</option>
              <option value="ft">ft</option>
            </select>
          </div>
        </div>

        <div className="field-row">
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="exp-t1">T initial</label>
            <div className="input-with-paste">
              <input
                id="exp-t1"
                type="text"
                className="field-input"
                value={t1Raw}
                onChange={(e) => setT1Raw(e.target.value)}
              />
              <PasteButton onPaste={setT1Raw} onNotify={onNotify} ariaLabel="Paste initial temperature" />
            </div>
          </div>
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="exp-t2">T final</label>
            <div className="input-with-paste">
              <input
                id="exp-t2"
                type="text"
                className="field-input"
                value={t2Raw}
                onChange={(e) => setT2Raw(e.target.value)}
              />
              <PasteButton onPaste={setT2Raw} onNotify={onNotify} ariaLabel="Paste final temperature" />
            </div>
          </div>
          <div className="field-group" style={{ width: 72 }}>
            <label className="field-label" htmlFor="exp-tunit">Unit</label>
            <select
              id="exp-tunit"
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
      </section>

      {result ? (
        <section className="metrics-grid">
          {(() => {
            const dMm = formatNumber(result.deltaLMm, formatConfig)
            const dThou = formatNumber(result.deltaLThou, formatConfig)
            const fMm = formatNumber(result.finalLengthMm, formatConfig)
            const strainStr = formatNumber(result.strainPct, formatConfig)
            return (
              <>
                <div className="metric-tile copyable" onClick={() => copyTile(dMm, `${dMm} mm`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Expansion (ΔL)</span>
                    <CopyButton value={dMm} label={`${dMm} mm`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{dMm} mm</span>
                  <span className="metric-sub">{formatNumber(result.deltaLUm, formatConfig)} µm</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(dThou, `${dThou} thou`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Expansion (Imperial)</span>
                    <CopyButton value={dThou} label={`${dThou} thou`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{dThou} thou</span>
                  <span className="metric-sub">{formatNumber(result.deltaLIn, formatConfig)} in</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(fMm, `${fMm} mm`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Final Dimension</span>
                    <CopyButton value={fMm} label={`${fMm} mm`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{fMm} mm</span>
                  <span className="metric-sub">{formatNumber(result.finalLengthIn, formatConfig)} in</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(strainStr, `${strainStr}%`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Thermal Strain</span>
                    <CopyButton value={strainStr} label={`${strainStr}%`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{strainStr}%</span>
                  <span className="metric-sub">
                    {formatNumber(result.strainPpm, formatConfig)} ppm · ΔT = {formatNumber(result.deltaTK, formatConfig)} °C
                  </span>
                </div>
              </>
            )
          })()}
        </section>
      ) : (
        <div className="panel" style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.88rem' }}>
          Enter a positive initial length and temperatures above absolute zero.
        </div>
      )}
    </main>
  )
}
