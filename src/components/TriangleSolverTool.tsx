import { useMemo } from 'react'
import { evaluateExpression } from '../math/evaluator'
import { formatNumber, type FormatConfig, type FormatMode } from '../math/format'
import { useSessionState } from '../state/useSessionState'
import { solveTriangle } from '../tools/custom/triangleSolver'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton, PasteButton } from './ClipboardControls'
import { FormatBar } from './FormatBar'

interface TriangleSolverToolProps {
  formatConfig: FormatConfig
  showFormatBar: boolean
  onModeChange: (mode: FormatMode) => void
  onPrecisionChange: (precision: number) => void
  onNotify: (msg: string) => void
}

function parseOptional(raw: string): { valid: boolean; value: number | null } {
  if (!raw.trim()) return { valid: true, value: null }
  const res = evaluateExpression(raw)
  if (!res.ok) return { valid: false, value: null }
  return { valid: true, value: res.value }
}

export function TriangleSolverTool({
  formatConfig,
  showFormatBar,
  onModeChange,
  onPrecisionChange,
  onNotify,
}: TriangleSolverToolProps) {
  const [aRaw, setARaw] = useSessionState('tri:a', '3')
  const [bRaw, setBRaw] = useSessionState('tri:b', '4')
  const [cRaw, setCRaw] = useSessionState('tri:c', '')
  const [angARaw, setAngARaw] = useSessionState('tri:A', '')
  const [angBRaw, setAngBRaw] = useSessionState('tri:B', '')
  const [angCRaw, setAngCRaw] = useSessionState('tri:C', '90')

  const solved = useMemo(() => {
    const a = parseOptional(aRaw)
    const b = parseOptional(bRaw)
    const c = parseOptional(cRaw)
    const A = parseOptional(angARaw)
    const B = parseOptional(angBRaw)
    const C = parseOptional(angCRaw)

    if (!a.valid || !b.valid || !c.valid || !A.valid || !B.valid || !C.valid) {
      return { ok: false as const, message: 'Check expression syntax in entered fields.' }
    }

    return solveTriangle({
      a: a.value,
      b: b.value,
      c: c.value,
      A: A.value,
      B: B.value,
      C: C.value,
    })
  }, [aRaw, bRaw, cRaw, angARaw, angBRaw, angCRaw])

  const clearAll = () => {
    setARaw('')
    setBRaw('')
    setCRaw('')
    setAngARaw('')
    setAngBRaw('')
    setAngCRaw('')
  }

  const setRightPreset = () => {
    setAngCRaw('90')
    if (angARaw && angBRaw) setAngBRaw('')
  }

  const copyTile = (val: string, label: string) => {
    void copyTextToClipboard(val, onNotify, label)
  }

  // Compute proportional SVG vertex coordinates when solved
  const svgPoints = useMemo(() => {
    if (!solved.ok) return null
    const { a, b, c, A } = solved.solution
    const radA = (A * Math.PI) / 180
    // Place vertex A at (0,0), vertex B at (c, 0), vertex C at (b*cosA, b*sinA)
    const xA = 0
    const yA = 0
    const xB = c
    const yB = 0
    const xC = b * Math.cos(radA)
    const yC = b * Math.sin(radA)

    const minX = Math.min(xA, xB, xC)
    const maxX = Math.max(xA, xB, xC)
    const minY = Math.min(yA, yB, yC)
    const maxY = Math.max(yA, yB, yC)
    const spanX = Math.max(maxX - minX, 1e-6)
    const spanY = Math.max(maxY - minY, 1e-6)

    const padX = 36
    const padY = 26
    const w = 260
    const h = 136
    const scale = Math.min((w - 2 * padX) / spanX, (h - 2 * padY) / spanY)

    const offX = (w - spanX * scale) / 2
    const offY = (h - spanY * scale) / 2

    const mapX = (x: number) => offX + (x - minX) * scale
    const mapY = (y: number) => h - (offY + (y - minY) * scale)

    const pA = { x: mapX(xA), y: mapY(yA) }
    const pB = { x: mapX(xB), y: mapY(yB) }
    const pC = { x: mapX(xC), y: mapY(yC) }

    void a
    return { pA, pB, pC }
  }, [solved])

  return (
    <main className="page-body">
      {showFormatBar && (
        <FormatBar
          config={formatConfig}
          onModeChange={onModeChange}
          onPrecisionChange={onPrecisionChange}
        />
      )}

      {/* Live Proportional Diagram */}
      <section className="panel" style={{ padding: 10 }}>
        <div className="metric-tile-head" style={{ marginBottom: 4 }}>
          <span className="section-label">Enter any 3 values (≥1 side)</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="pill-btn accent" onClick={setRightPreset}>
              C = 90°
            </button>
            <button type="button" className="pill-btn" onClick={clearAll}>
              CLR
            </button>
          </div>
        </div>

        <svg
          viewBox="0 0 260 136"
          style={{ width: '100%', maxHeight: 136, display: 'block' }}
          aria-label="Triangle diagram"
        >
          {svgPoints ? (
            <>
              <polygon
                points={`${svgPoints.pA.x},${svgPoints.pA.y} ${svgPoints.pB.x},${svgPoints.pB.y} ${svgPoints.pC.x},${svgPoints.pC.y}`}
                fill="var(--domain-geometry-soft)"
                stroke="var(--domain-geometry)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Vertex angle labels */}
              <text x={svgPoints.pA.x - 12} y={svgPoints.pA.y + 12} fill="var(--accent-amber)" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono, monospace">A</text>
              <text x={svgPoints.pB.x + 5} y={svgPoints.pB.y + 12} fill="var(--accent-amber)" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono, monospace">B</text>
              <text x={svgPoints.pC.x - 4} y={svgPoints.pC.y - 8} fill="var(--accent-amber)" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono, monospace">C</text>
              {/* Side midpoint labels */}
              <text x={(svgPoints.pB.x + svgPoints.pC.x) / 2 + 8} y={(svgPoints.pB.y + svgPoints.pC.y) / 2} fill="var(--text-primary)" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace">a</text>
              <text x={(svgPoints.pA.x + svgPoints.pC.x) / 2 - 14} y={(svgPoints.pA.y + svgPoints.pC.y) / 2} fill="var(--text-primary)" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace">b</text>
              <text x={(svgPoints.pA.x + svgPoints.pB.x) / 2 - 3} y={(svgPoints.pA.y + svgPoints.pB.y) / 2 + 15} fill="var(--text-primary)" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace">c</text>
            </>
          ) : (
            <>
              <polygon
                points="46,110 214,110 110,24"
                fill="var(--domain-geometry-soft)"
                stroke="var(--border-strong)"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <text x="34" y="122" fill="var(--accent-amber)" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono, monospace">A</text>
              <text x="218" y="122" fill="var(--accent-amber)" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono, monospace">B</text>
              <text x="106" y="16" fill="var(--accent-amber)" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono, monospace">C</text>
              <text x="170" y="64" fill="var(--text-muted)" fontSize="11" fontFamily="IBM Plex Mono, monospace">a</text>
              <text x="66" y="64" fill="var(--text-muted)" fontSize="11" fontFamily="IBM Plex Mono, monospace">b</text>
              <text x="128" y="125" fill="var(--text-muted)" fontSize="11" fontFamily="IBM Plex Mono, monospace">c</text>
            </>
          )}
        </svg>
      </section>

      {/* 3 Sides + 3 Angles Input Grid */}
      <section className="panel form-grid">
        <div className="field-row">
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="tri-a">Side a (opp A)</label>
            <div className="input-with-paste">
              <input
                id="tri-a"
                type="text"
                className="field-input"
                placeholder="—"
                value={aRaw}
                onChange={(e) => setARaw(e.target.value)}
              />
              <PasteButton onPaste={setARaw} onNotify={onNotify} ariaLabel="Paste side a" />
            </div>
          </div>
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="tri-A">Angle A (°)</label>
            <div className="input-with-paste">
              <input
                id="tri-A"
                type="text"
                className="field-input"
                placeholder="—"
                value={angARaw}
                onChange={(e) => setAngARaw(e.target.value)}
              />
              <PasteButton onPaste={setAngARaw} onNotify={onNotify} ariaLabel="Paste angle A" />
            </div>
          </div>
        </div>

        <div className="field-row">
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="tri-b">Side b (opp B)</label>
            <div className="input-with-paste">
              <input
                id="tri-b"
                type="text"
                className="field-input"
                placeholder="—"
                value={bRaw}
                onChange={(e) => setBRaw(e.target.value)}
              />
              <PasteButton onPaste={setBRaw} onNotify={onNotify} ariaLabel="Paste side b" />
            </div>
          </div>
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="tri-B">Angle B (°)</label>
            <div className="input-with-paste">
              <input
                id="tri-B"
                type="text"
                className="field-input"
                placeholder="—"
                value={angBRaw}
                onChange={(e) => setAngBRaw(e.target.value)}
              />
              <PasteButton onPaste={setAngBRaw} onNotify={onNotify} ariaLabel="Paste angle B" />
            </div>
          </div>
        </div>

        <div className="field-row">
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="tri-c">Side c (opp C)</label>
            <div className="input-with-paste">
              <input
                id="tri-c"
                type="text"
                className="field-input"
                placeholder="—"
                value={cRaw}
                onChange={(e) => setCRaw(e.target.value)}
              />
              <PasteButton onPaste={setCRaw} onNotify={onNotify} ariaLabel="Paste side c" />
            </div>
          </div>
          <div className="field-group" style={{ flex: 1 }}>
            <label className="field-label" htmlFor="tri-C">Angle C (°)</label>
            <div className="input-with-paste">
              <input
                id="tri-C"
                type="text"
                className="field-input"
                placeholder="—"
                value={angCRaw}
                onChange={(e) => setAngCRaw(e.target.value)}
              />
              <PasteButton onPaste={setAngCRaw} onNotify={onNotify} ariaLabel="Paste angle C" />
            </div>
          </div>
        </div>
      </section>

      {solved.ok ? (
        <section className="metrics-grid">
          {(() => {
            const s = solved.solution
            const aS = formatNumber(s.a, formatConfig)
            const bS = formatNumber(s.b, formatConfig)
            const cS = formatNumber(s.c, formatConfig)
            const AS = formatNumber(s.A, formatConfig)
            const BS = formatNumber(s.B, formatConfig)
            const CS = formatNumber(s.C, formatConfig)
            const areaS = formatNumber(s.area, formatConfig)
            const perimS = formatNumber(s.perimeter, formatConfig)
            return (
              <>
                <div className="metric-tile copyable" onClick={() => copyTile(aS, `a = ${aS}`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Side a / Angle A</span>
                    <CopyButton value={aS} label={`a = ${aS}`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">a = {aS}</span>
                  <span className="metric-sub">A = {AS}°</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(bS, `b = ${bS}`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Side b / Angle B</span>
                    <CopyButton value={bS} label={`b = ${bS}`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">b = {bS}</span>
                  <span className="metric-sub">B = {BS}°</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(cS, `c = ${cS}`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Side c / Angle C</span>
                    <CopyButton value={cS} label={`c = ${cS}`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">c = {cS}</span>
                  <span className="metric-sub">C = {CS}°</span>
                </div>

                <div className="metric-tile copyable" onClick={() => copyTile(areaS, `Area ${areaS}`)}>
                  <div className="metric-tile-head">
                    <span className="metric-label">Area &amp; Perimeter</span>
                    <CopyButton value={areaS} label={`Area ${areaS}`} onNotify={onNotify} />
                  </div>
                  <span className="metric-value">{areaS}</span>
                  <span className="metric-sub">P = {perimS} · h_c = {formatNumber(s.heightC, formatConfig)}</span>
                </div>

                <div className="metric-tile wide">
                  <span className="metric-label">Triangle Type ({s.caseUsed})</span>
                  <span className="metric-sub" style={{ color: 'var(--text-primary)' }}>
                    {s.kind} triangle · A+B+C = 180°
                  </span>
                  {s.ambiguousNote && (
                    <span className="metric-sub" style={{ color: 'var(--accent-amber)' }}>
                      {s.ambiguousNote}
                    </span>
                  )}
                </div>
              </>
            )
          })()}
        </section>
      ) : (
        <div className="panel" style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.88rem' }}>
          {solved.message}
        </div>
      )}
    </main>
  )
}
