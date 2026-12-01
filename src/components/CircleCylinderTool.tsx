import { useMemo } from 'react'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, type FormatConfig, type FormatMode } from '../math/format'
import { useSessionState } from '../state/useSessionState'
import { computeCircleCylinder, type GeomLengthUnit } from '../tools/custom/circleCylinder'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton, PasteButton } from './ClipboardControls'
import { FormatBar } from './FormatBar'

interface CircleCylinderToolProps {
  formatConfig: FormatConfig
  showFormatBar: boolean
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
  onNotify: (msg: string) => void
}

export function CircleCylinderTool({
  formatConfig,
  showFormatBar,
  onModeChange,
  onPrecisionChange,
  onNotify,
}: CircleCylinderToolProps) {
  const [odRaw, setOdRaw] = useSessionState('circ:odRaw', '1.0')
  const [idRaw, setIdRaw] = useSessionState('circ:idRaw', '0')
  const [lenRaw, setLenRaw] = useSessionState('circ:lenRaw', '0')
  const [unit, setUnit] = useSessionState<GeomLengthUnit>('circ:unit', 'in')

  const result = useMemo(() => {
    const od = evaluateExpression(odRaw)
    const id = evaluateExpression(idRaw.trim() || '0')
    const len = evaluateExpression(lenRaw.trim() || '0')
    if (!od.ok || !id.ok || !len.ok) return null

    return computeCircleCylinder({
      odValue: od.value,
      idValue: id.value,
      lengthValue: len.value,
      unit,
    })
  }, [odRaw, idRaw, lenRaw, unit])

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
          <label className="field-label" htmlFor="circ-od">
            <span>Outer Diameter (OD)</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>inline math ok</span>
          </label>
          <div className="field-row">
            <div className="input-with-paste">
              <input
                id="circ-od"
                type="text"
                className="field-input"
                value={odRaw}
                onChange={(e) => setOdRaw(e.target.value)}
              />
              <PasteButton onPaste={setOdRaw} onNotify={onNotify} ariaLabel="Paste outer diameter" />
            </div>
            <select
              className="field-select mono"
              aria-label="Dimension unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as GeomLengthUnit)}
            >
              <option value="in">in</option>
              <option value="mm">mm</option>
              <option value="m">m</option>
              <option value="ft">ft</option>
            </select>
          </div>
        </div>

        <div className="field-row">
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="circ-id">Inner Ø (ID, 0 = solid)</label>
            <div className="input-with-paste">
              <input
                id="circ-id"
                type="text"
                className="field-input"
                value={idRaw}
                onChange={(e) => setIdRaw(e.target.value)}
              />
              <PasteButton onPaste={setIdRaw} onNotify={onNotify} ariaLabel="Paste inner diameter" />
            </div>
          </div>
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="circ-len">Length / Height (0 = 2D)</label>
            <div className="input-with-paste">
              <input
                id="circ-len"
                type="text"
                className="field-input"
                value={lenRaw}
                onChange={(e) => setLenRaw(e.target.value)}
              />
              <PasteButton onPaste={setLenRaw} onNotify={onNotify} ariaLabel="Paste length" />
            </div>
          </div>
        </div>
      </section>

      {result ? (
        <section className="metrics-grid">
          {(() => {
            const areaMm2 = formatNumber(result.areaMm2, formatConfig)
            const areaIn2 = formatNumber(result.areaIn2, formatConfig)
            const circMm = formatNumber(result.circumferenceMm, formatConfig)
            const circIn = formatNumber(result.circumferenceIn, formatConfig)
            const wallMm = formatNumber(result.wallMm, formatConfig)
            const wallIn = formatNumber(result.wallIn, formatConfig)
            const volCm3 = formatNumber(result.volumeCm3, formatConfig)
            const volIn3 = formatNumber(result.volumeIn3, formatConfig)
            const surfMm2 = formatNumber(result.totalSurfaceMm2, formatConfig)
            return (
              <>
                <div className="metric-tile copyable" onClick={() => copyTile(areaIn2, `${areaIn2} in²`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">{result.isHollow ? 'Ring Area' : 'Circle Area'}</span>
                    <CopyButton value={areaIn2} label={`${areaIn2} in²`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{areaIn2} in²</span>
                  <span className="metric-sub">{areaMm2} mm²</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(circIn, `${circIn} in`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Circumference</span>
                    <CopyButton value={circIn} label={`${circIn} in`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{circIn} in</span>
                  <span className="metric-sub">{circMm} mm</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(wallIn, `${wallIn} in`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">{result.isHollow ? 'Wall Thickness' : 'Radius'}</span>
                    <CopyButton value={wallIn} label={`${wallIn} in`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{wallIn} in</span>
                  <span className="metric-sub">{wallMm} mm</span>
                </div>

                {result.hasLength && (
                  <>
                    <div className="metric-tile copyable" onClick={() => copyTile(volIn3, `${volIn3} in³`)}>
                      <div className="metric-tile-head">
                        <span className="metric-label">Volume</span>
                        <CopyButton value={volIn3} label={`${volIn3} in³`} onNotify={onNotify} />
                      </div>
                      <span className="metric-value">{volIn3} in³</span>
                      <span className="metric-sub">
                        {volCm3} mL · {formatNumber(result.volumeL, formatConfig)} L · {formatNumber(result.volumeGal, formatConfig)} gal
                      </span>
                    </div>

                    <div className="metric-tile wide copyable" onClick={() => copyTile(surfMm2, `${surfMm2} mm²`)}>
                      <div className="metric-tile-head">
                        <span className="metric-label">Surface Area (Total / Lateral)</span>
                        <CopyButton value={surfMm2} label={`${surfMm2} mm²`} onNotify={onNotify} />
                      </div>
                      <span className="metric-value">
                        {formatNumber(result.totalSurfaceIn2, formatConfig)} in²{' '}
                        <span className="metric-sub">({surfMm2} mm²)</span>
                      </span>
                      <span className="metric-sub">
                        Outer lateral: {formatNumber(result.outerSurfaceIn2, formatConfig)} in² ({formatNumber(result.outerSurfaceMm2, formatConfig)} mm²)
                      </span>
                    </div>
                  </>
                )}
              </>
            )
          })()}
        </section>
      ) : (
        <div className="panel" style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.88rem' }}>
          Enter OD &gt; 0, 0 ≤ ID &lt; OD, and length ≥ 0.
        </div>
      )}
    </main>
  )
}
