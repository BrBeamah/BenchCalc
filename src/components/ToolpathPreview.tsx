import { AlertTriangle, Copy, Download, Share2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { GcodeProgramResult } from '../cnc/types'
import { useSessionState } from '../state/useSessionState'
import { copyTextToClipboard } from '../utils/clipboard'

interface ToolpathPreviewProps {
  program: GcodeProgramResult
  onNotify: (msg: string) => void
}

export function ToolpathPreview({ program, onNotify }: ToolpathPreviewProps) {
  const [showCode, setShowCode] = useState(false)
  const [showSwath, setShowSwath] = useSessionState('cnc:preview:swath', true)
  const hasErrors = program.errors.length > 0

  const svgData = useMemo(() => {
    const { minX, maxX, minY, maxY } = program.bounds
    const padTool = program.toolDiam / 2
    const loX = Math.min(minX - padTool, 0)
    const hiX = Math.max(maxX + padTool, 0)
    const loY = Math.min(minY - padTool, 0)
    const hiY = Math.max(maxY + padTool, 0)

    const spanX = Math.max(hiX - loX, 0.1)
    const spanY = Math.max(hiY - loY, 0.1)
    const w = 300
    const h = 195
    const pad = 20
    const scale = Math.min((w - 2 * pad) / spanX, (h - 2 * pad) / spanY)
    const offX = (w - spanX * scale) / 2
    const offY = (h - spanY * scale) / 2

    const mx = (x: number) => offX + (x - loX) * scale
    const my = (y: number) => h - (offY + (y - loY) * scale)

    return {
      w,
      h,
      scale,
      mx,
      my,
      ox: mx(0),
      oy: my(0),
      swathPx: Math.max(program.toolDiam * scale, 2),
    }
  }, [program.bounds, program.toolDiam])

  const handleDownload = () => {
    if (hasErrors) return
    const blob = new Blob([program.code], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = program.filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    onNotify(`Saved ${program.filename}`)
  }

  const handleShare = async () => {
    if (hasErrors) return
    try {
      const file = new File([program.code], program.filename, { type: 'text/plain' })
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: program.filename,
          text: 'BenchCalc Haas VF-1 G-code',
        })
        onNotify(`Shared ${program.filename}`)
        return
      }
      handleDownload()
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        handleDownload()
      }
    }
  }

  const handleCopy = () => {
    if (hasErrors) return
    void copyTextToClipboard(program.code, onNotify, program.filename)
  }

  const spanX = program.bounds.maxX - program.bounds.minX
  const spanY = program.bounds.maxY - program.bounds.minY

  return (
    <section className="panel form-grid" style={{ gap: 10 }}>
      {program.errors.length > 0 && (
        <div className="cnc-alert error">
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            {program.errors.map((e, i) => (
              <div key={i}>{e}</div>
            ))}
          </div>
        </div>
      )}

      {program.warnings.length > 0 && (
        <div className="cnc-alert warn">
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            {program.warnings.map((w, i) => (
              <div key={i}>{w}</div>
            ))}
          </div>
        </div>
      )}

      <div className="metric-tile-head">
        <div>
          <span className="section-label">2D Toolpath &amp; Part Preview</span>
          <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            {program.filename} · ~{program.estimatedMinutes.toFixed(1)} min
          </div>
        </div>
        <button
          type="button"
          className={`pill-btn ${showSwath ? 'accent' : ''}`}
          onClick={() => setShowSwath((v) => !v)}
        >
          Swath {showSwath ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className="toolpath-svg-wrap">
        <svg viewBox={`0 0 ${svgData.w} ${svgData.h}`} style={{ width: '100%', display: 'block' }}>
          {/* 1. Part & Stock Shapes */}
          {program.partShapes.map((sh, idx) => {
            if (sh.kind === 'stock_rect') {
              const x = svgData.mx(sh.xMin)
              const y = svgData.my(sh.yMin + sh.height)
              return (
                <rect
                  key={`sh-${idx}`}
                  x={x}
                  y={y}
                  width={sh.width * svgData.scale}
                  height={sh.height * svgData.scale}
                  fill="rgba(148, 163, 184, 0.1)"
                  stroke="rgba(148, 163, 184, 0.55)"
                  strokeWidth="1.2"
                />
              )
            }
            if (sh.kind === 'feature_rect') {
              const x = svgData.mx(sh.xMin)
              const y = svgData.my(sh.yMin + sh.height)
              return (
                <rect
                  key={`sh-${idx}`}
                  x={x}
                  y={y}
                  width={sh.width * svgData.scale}
                  height={sh.height * svgData.scale}
                  fill="none"
                  stroke="var(--accent-green)"
                  strokeWidth="1.1"
                  strokeDasharray="3 2"
                  opacity="0.8"
                />
              )
            }
            return (
              <circle
                key={`sh-${idx}`}
                cx={svgData.mx(sh.cx)}
                cy={svgData.my(sh.cy)}
                r={Math.max(sh.radius * svgData.scale, 0.5)}
                fill="none"
                stroke="var(--accent-green)"
                strokeWidth="1.1"
                strokeDasharray="3 2"
                opacity="0.8"
              />
            )
          })}

          {/* 2. Optional Translucent Tool Diameter Swath */}
          {showSwath &&
            program.segments.map((s, idx) => {
              if (s.type === 'position') return null
              if ((s.type === 'arc_cw' || s.type === 'arc_ccw') && s.cx !== undefined && s.cy !== undefined) {
                const r = Math.hypot(s.x1 - s.cx, s.y1 - s.cy) * svgData.scale
                return (
                  <circle
                    key={`sw-${idx}`}
                    cx={svgData.mx(s.cx)}
                    cy={svgData.my(s.cy)}
                    r={Math.max(r, 0.5)}
                    fill="none"
                    stroke="var(--accent-cyan)"
                    strokeWidth={svgData.swathPx}
                    opacity="0.18"
                  />
                )
              }
              const x1 = svgData.mx(s.x1)
              const y1 = svgData.my(s.y1)
              const x2 = svgData.mx(s.x2)
              const y2 = svgData.my(s.y2)
              if (Math.hypot(x2 - x1, y2 - y1) < 0.5) {
                return (
                  <circle
                    key={`sw-${idx}`}
                    cx={x2}
                    cy={y2}
                    r={svgData.swathPx / 2}
                    fill="var(--accent-cyan)"
                    opacity="0.22"
                  />
                )
              }
              return (
                <line
                  key={`sw-${idx}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="var(--accent-cyan)"
                  strokeWidth={svgData.swathPx}
                  strokeLinecap="round"
                  opacity="0.18"
                />
              )
            })}

          {/* 3. Toolpath Centerlines */}
          {program.segments.map((s, idx) => {
            if ((s.type === 'arc_cw' || s.type === 'arc_ccw') && s.cx !== undefined && s.cy !== undefined) {
              const r = Math.hypot(s.x1 - s.cx, s.y1 - s.cy) * svgData.scale
              return (
                <circle
                  key={`tp-${idx}`}
                  cx={svgData.mx(s.cx)}
                  cy={svgData.my(s.cy)}
                  r={Math.max(r, 0.5)}
                  fill="none"
                  stroke="var(--accent-cyan)"
                  strokeWidth="1.35"
                />
              )
            }
            const x1 = svgData.mx(s.x1)
            const y1 = svgData.my(s.y1)
            const x2 = svgData.mx(s.x2)
            const y2 = svgData.my(s.y2)
            if (Math.hypot(x2 - x1, y2 - y1) < 0.5 && s.type === 'feed') {
              return <circle key={`tp-${idx}`} cx={x2} cy={y2} r="2.8" fill="var(--accent-cyan)" />
            }
            return (
              <line
                key={`tp-${idx}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={s.type === 'position' ? 'var(--accent-amber)' : 'var(--accent-cyan)'}
                strokeWidth={s.type === 'position' ? '1' : '1.4'}
                strokeDasharray={s.type === 'position' ? '4 3' : undefined}
                opacity={s.type === 'position' ? 0.6 : 1}
              />
            )
          })}

          {/* 4. Datum X0 Y0 Crosshair (on top) */}
          <line x1={svgData.ox - 8} y1={svgData.oy} x2={svgData.ox + 8} y2={svgData.oy} stroke="var(--accent-amber)" strokeWidth="1.6" />
          <line x1={svgData.ox} y1={svgData.oy - 8} x2={svgData.ox} y2={svgData.oy + 8} stroke="var(--accent-amber)" strokeWidth="1.6" />
          <circle cx={svgData.ox} cy={svgData.oy} r="3.2" fill="none" stroke="var(--accent-amber)" strokeWidth="1.3" />
        </svg>
      </div>

      <div className="metric-sub" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
        <span>
          Span: X {spanX.toFixed(2)} · Y {spanY.toFixed(2)} · Min Z {program.bounds.minZ.toFixed(3)} {program.units}
        </span>
        <span>
          S{program.effectiveRpm} · F{program.effectiveFeed} · Pos F{program.effectivePositionFeed}
        </span>
      </div>

      <div className="cnc-export-row">
        <button
          type="button"
          className="cnc-action-btn primary"
          disabled={hasErrors}
          onClick={handleDownload}
        >
          <Download size={15} />
          <span>Download .NC</span>
        </button>
        <button
          type="button"
          className="cnc-action-btn"
          disabled={hasErrors}
          onClick={() => void handleShare()}
        >
          <Share2 size={15} />
          <span>Share / USB</span>
        </button>
        <button
          type="button"
          className="cnc-action-btn"
          disabled={hasErrors}
          onClick={handleCopy}
        >
          <Copy size={15} />
          <span>Copy</span>
        </button>
      </div>

      <button
        type="button"
        className="pill-btn"
        style={{ width: 'fit-content' }}
        onClick={() => setShowCode((v) => !v)}
      >
        {showCode ? 'Hide G-Code' : `Inspect G-Code (${program.code.split('\n').length} lines)`}
      </button>

      {showCode && <pre className="gcode-pre">{program.code}</pre>}
    </section>
  )
}
