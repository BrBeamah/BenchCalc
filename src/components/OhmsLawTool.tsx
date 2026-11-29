import { useMemo } from 'react'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, type FormatConfig, type FormatMode } from '../math/format'
import { useSessionState } from '../state/useSessionState'
import {
  AWG_OHM_PER_KFT,
  computeOhmsLaw,
  type AwgSize,
  type OhmsPairMode,
  type OhmsPhaseMode,
} from '../tools/custom/ohmsLaw'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton, PasteButton } from './ClipboardControls'
import { FormatBar } from './FormatBar'

interface OhmsLawToolProps {
  formatConfig: FormatConfig
  showFormatBar: boolean
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
  onNotify: (msg: string) => void
}

const PAIR_LABELS: Record<OhmsPairMode, { label: string; a: string; b: string }> = {
  V_P: { label: 'V & P', a: 'Voltage (V)', b: 'Power (W)' },
  V_R: { label: 'V & R', a: 'Voltage (V)', b: 'Resistance (Ω)' },
  V_I: { label: 'V & I', a: 'Voltage (V)', b: 'Current (A)' },
  I_R: { label: 'I & R', a: 'Current (A)', b: 'Resistance (Ω)' },
  P_R: { label: 'P & R', a: 'Power (W)', b: 'Resistance (Ω)' },
  P_I: { label: 'P & I', a: 'Power (W)', b: 'Current (A)' },
}

export function OhmsLawTool({
  formatConfig,
  showFormatBar,
  onModeChange,
  onPrecisionChange,
  onNotify,
}: OhmsLawToolProps) {
  const [phase, setPhase] = useSessionState<OhmsPhaseMode>('ohms:phase', 'dc_1ph')
  const [pair, setPair] = useSessionState<OhmsPairMode>('ohms:pair', 'V_P')
  const [aRaw, setARaw] = useSessionState('ohms:aRaw', '120')
  const [bRaw, setBRaw] = useSessionState('ohms:bRaw', '1000')
  const [wireLenRaw, setWireLenRaw] = useSessionState('ohms:wireLenRaw', '0')
  const [wireUnit, setWireUnit] = useSessionState<'ft' | 'm'>('ohms:wireUnit', 'ft')
  const [awg, setAwg] = useSessionState<AwgSize>('ohms:awg', '14')

  const meta = PAIR_LABELS[pair]

  const result = useMemo(() => {
    const a = evaluateExpression(aRaw)
    const b = evaluateExpression(bRaw)
    const len = evaluateExpression(wireLenRaw || '0')
    if (!a.ok || !b.ok || !len.ok) return null

    return computeOhmsLaw({
      phase,
      pair,
      aValue: a.value,
      bValue: b.value,
      wireLengthValue: len.value,
      wireLengthUnit: wireUnit,
      awg,
    })
  }, [phase, pair, aRaw, bRaw, wireLenRaw, wireUnit, awg])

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
            className={`pill-btn ${phase === 'dc_1ph' ? 'amber' : ''}`}
            onClick={() => setPhase('dc_1ph')}
          >
            DC / 1Φ AC
          </button>
          <button
            type="button"
            className={`pill-btn ${phase === '3ph' ? 'amber' : ''}`}
            onClick={() => setPhase('3ph')}
          >
            3Φ AC (BALANCED)
          </button>
        </div>

        <div className="field-group">
          <span className="field-label">Known Pair</span>
          <div className="filter-pills">
            {(Object.keys(PAIR_LABELS) as OhmsPairMode[]).map((k) => (
              <button
                key={k}
                type="button"
                className={`pill-btn ${pair === k ? 'accent' : ''}`}
                onClick={() => setPair(k)}
              >
                {PAIR_LABELS[k].label}
              </button>
            ))}
          </div>
        </div>

        <div className="field-row">
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="ohms-a">{meta.a}</label>
            <div className="input-with-paste">
              <input
                id="ohms-a"
                type="text"
                className="field-input"
                value={aRaw}
                onChange={(e) => setARaw(e.target.value)}
              />
              <PasteButton onPaste={setARaw} onNotify={onNotify} ariaLabel={`Paste ${meta.a}`} />
            </div>
          </div>
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="ohms-b">{meta.b}</label>
            <div className="input-with-paste">
              <input
                id="ohms-b"
                type="text"
                className="field-input"
                value={bRaw}
                onChange={(e) => setBRaw(e.target.value)}
              />
              <PasteButton onPaste={setBRaw} onNotify={onNotify} ariaLabel={`Paste ${meta.b}`} />
            </div>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="ohms-wire-len">
            <span>Copper Wire Run (One-Way, Optional)</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>
              {AWG_OHM_PER_KFT[awg]} Ω/kft
            </span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="ohms-wire-len"
                type="text"
                className="field-input"
                value={wireLenRaw}
                onChange={(e) => setWireLenRaw(e.target.value)}
              />
              <PasteButton onPaste={setWireLenRaw} onNotify={onNotify} ariaLabel="Paste wire length" />
            </div>
            <select
              className="field-select mono"
              aria-label="Wire length unit"
              value={wireUnit}
              onChange={(e) => setWireUnit(e.target.value as 'ft' | 'm')}
            >
              <option value="ft">ft</option>
              <option value="m">m</option>
            </select>
            <select
              className="field-select mono"
              aria-label="Wire AWG gauge"
              value={awg}
              onChange={(e) => setAwg(e.target.value as AwgSize)}
            >
              {(Object.keys(AWG_OHM_PER_KFT) as AwgSize[]).map((g) => (
                <option key={g} value={g}>
                  {g} AWG
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {result ? (
        <section className="metrics-grid">
          {(() => {
            const vStr = formatNumber(result.voltageV, formatConfig)
            const iStr = formatNumber(result.currentA, formatConfig)
            const rStr = formatNumber(result.resistanceOhm, formatConfig)
            const pStr = formatNumber(result.powerW, formatConfig)
            const vdStr = formatNumber(result.voltageDropV, formatConfig)
            return (
              <>
                <div className="metric-tile copyable" onClick={() => copyTile(vStr, `${vStr} V`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Voltage {phase === '3ph' ? '(V_LL)' : ''}</span>
                    <CopyButton value={vStr} label={`${vStr} V`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{vStr} V</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(iStr, `${iStr} A`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Current {phase === '3ph' ? '(Line)' : ''}</span>
                    <CopyButton value={iStr} label={`${iStr} A`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{iStr} A</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(rStr, `${rStr} Ω`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Resistance {phase === '3ph' ? '(Per Phase)' : ''}</span>
                    <CopyButton value={rStr} label={`${rStr} Ω`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{rStr} Ω</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(pStr, `${pStr} W`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Power</span>
                    <CopyButton value={pStr} label={`${pStr} W`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{pStr} W</span>
                  <span className="metric-sub">{formatNumber(result.powerKW, formatConfig)} kW</span>
                </div>

                {result.voltageDropV > 0 && (
                  <div className="metric-tile wide copyable" onClick={() => copyTile(vdStr, `${vdStr} V drop`)}>
                    <div className="metric-tile-head">
                      <span className="metric-label">Copper Wire Voltage Drop ({awg} AWG)</span>
                      <CopyButton value={vdStr} label={`${vdStr} V`} onNotify={onNotify} />
                    </div>
                    <span className="metric-value">
                      {vdStr} V{' '}
                      <span className="metric-sub">
                        ({formatNumber(result.voltageDropPct, { mode: 'fixed', precision: 2 })}%)
                      </span>
                    </span>
                    <span className="metric-sub">
                      {result.voltageDropPct > 3 ? 'Exceeds 3% branch circuit guideline' : 'Within 3% voltage drop guideline'}
                    </span>
                  </div>
                )}
              </>
            )
          })()}
        </section>
      ) : (
        <div className="panel" style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.88rem' }}>
          Enter positive values for both known electrical quantities.
        </div>
      )}
    </main>
  )
}
