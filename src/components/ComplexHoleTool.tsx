import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import {
  generateComplexHole,
  type ComplexStepKind,
  type CrossSectionStep,
} from '../cnc/complexHole'
import {
  computeSpeedsFeeds,
  ENDMILL_MATERIALS,
  suggestedChipload,
  WORK_MATERIALS,
  type EndmillMaterialId,
  type WorkMaterialId,
} from '../cnc/speedsFeeds'
import type { CncUnits, DatumAnchor, MachineSettings } from '../cnc/types'
import { evaluateExpression } from '../math/evaluator'
import { useSessionState } from '../state/useSessionState'
import { PasteButton } from './ClipboardControls'
import { DatumPicker } from './DatumPicker'
import { ToolpathPreview } from './ToolpathPreview'

interface ComplexHoleToolProps {
  settings: MachineSettings
  onNotify: (msg: string) => void
}

interface StepRowState {
  id: string
  kind: ComplexStepKind
  toolNumRaw: string
  toolDiamRaw: string
  flutesRaw: string
  toolMatId: EndmillMaterialId
  chiploadRaw: string
  depthRaw: string
  peckQRaw: string
  boreDiamRaw: string
  stepdownRaw: string
  stepoverRaw: string
  finishRaw: string
}

const DEFAULT_STEPS: StepRowState[] = [
  {
    id: 'step-1',
    kind: 'peck',
    toolNumRaw: '1',
    toolDiamRaw: '0.125',
    flutesRaw: '2',
    toolMatId: 'carbide_tialn',
    chiploadRaw: '0.0015',
    depthRaw: '0.75',
    peckQRaw: '0.1',
    boreDiamRaw: '0.25',
    stepdownRaw: '0.05',
    stepoverRaw: '45',
    finishRaw: '0.01',
  },
  {
    id: 'step-2',
    kind: 'peck',
    toolNumRaw: '2',
    toolDiamRaw: '0.25',
    flutesRaw: '2',
    toolMatId: 'carbide_tialn',
    chiploadRaw: '0.002',
    depthRaw: '0.45',
    peckQRaw: '0.1',
    boreDiamRaw: '0.5',
    stepdownRaw: '0.05',
    stepoverRaw: '45',
    finishRaw: '0.01',
  },
  {
    id: 'step-3',
    kind: 'counterbore',
    toolNumRaw: '3',
    toolDiamRaw: '0.25',
    flutesRaw: '3',
    toolMatId: 'carbide_zrn',
    chiploadRaw: '0.002',
    depthRaw: '0.2',
    peckQRaw: '0.1',
    boreDiamRaw: '0.5',
    stepdownRaw: '0.05',
    stepoverRaw: '45',
    finishRaw: '0.01',
  },
]

function evalNum(raw: string): number {
  const r = evaluateExpression(raw)
  return r.ok ? r.value : NaN
}

function CrossSectionSvg({ steps, units }: { steps: CrossSectionStep[]; units: CncUnits }) {
  if (steps.length === 0) return null
  const maxD = Math.max(...steps.map((s) => s.diameter), 0.1)
  const maxZ = Math.max(...steps.map((s) => s.depth), 0.1)

  const w = 300
  const h = 148
  const topY = 24
  const padX = 48
  const padBot = 20
  const availW = w - 2 * padX
  const availH = h - topY - padBot

  const stockW = maxD * 1.45
  const stockH = maxZ * 1.25
  const scale = Math.min(availW / stockW, availH / stockH)
  const cx = w / 2
  const stockPxW = stockW * scale
  const stockPxH = stockH * scale

  // Sort widest to narrowest so deeper narrower holes remain visible inside wider counterbores
  const sorted = [...steps].sort((a, b) => b.depth - a.depth)

  return (
    <section className="panel form-grid" style={{ gap: 8 }}>
      <div className="metric-tile-head">
        <span className="section-label">Side Cross-Section (Z-Profile)</span>
        <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
          Max Ø {maxD.toFixed(3)} · Max Z −{maxZ.toFixed(3)} {units}
        </span>
      </div>
      <div className="toolpath-svg-wrap">
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', display: 'block' }}>
          {/* Stock material block */}
          <rect
            x={cx - stockPxW / 2}
            y={topY}
            width={stockPxW}
            height={stockPxH}
            fill="rgba(148, 163, 184, 0.14)"
            stroke="rgba(148, 163, 184, 0.5)"
            strokeWidth="1.2"
          />
          {/* Z0 top-of-stock reference line */}
          <line x1={12} y1={topY} x2={w - 12} y2={topY} stroke="var(--accent-amber)" strokeWidth="1" strokeDasharray="3 3" />
          <text x={14} y={topY - 6} fill="var(--accent-amber)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fontWeight="700">
            Z0
          </text>

          {/* Centerline */}
          <line x1={cx} y1={topY - 8} x2={cx} y2={topY + stockPxH + 6} stroke="var(--text-muted)" strokeWidth="0.9" strokeDasharray="4 3" opacity="0.55" />

          {/* Carved hole cavities */}
          {sorted.map((st) => {
            const rw = st.diameter * scale
            const rh = st.depth * scale
            return (
              <g key={st.stepIndex}>
                <rect
                  x={cx - rw / 2}
                  y={topY}
                  width={rw}
                  height={rh}
                  fill="var(--bg-input)"
                  stroke="var(--accent-cyan)"
                  strokeWidth="1.4"
                />
                <text
                  x={cx + rw / 2 + 5}
                  y={topY + rh}
                  fill="var(--text-secondary)"
                  fontSize="9"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  T{st.toolNumber}: Ø{st.diameter.toFixed(3)} × {st.depth.toFixed(3)}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </section>
  )
}

export function ComplexHoleTool({ settings, onNotify }: ComplexHoleToolProps) {
  const [units, setUnits] = useSessionState<CncUnits>('cnc:chole:units', settings.defaultUnits)
  const [materialId, setMaterialId] = useSessionState<WorkMaterialId>('cnc:chole:mat', 'al6061')
  const [datum, setDatum] = useSessionState<DatumAnchor>('cnc:chole:datum', 'BL')
  const [stockXRaw, setStockXRaw] = useSessionState('cnc:chole:stockX', '4.0')
  const [stockYRaw, setStockYRaw] = useSessionState('cnc:chole:stockY', '3.0')
  const [offsetXRaw, setOffsetXRaw] = useSessionState('cnc:chole:offX', '0')
  const [offsetYRaw, setOffsetYRaw] = useSessionState('cnc:chole:offY', '0')
  const [steps, setSteps] = useSessionState<StepRowState[]>('cnc:chole:steps', DEFAULT_STEPS)

  const updateStep = (id: string, patch: Partial<StepRowState>) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  const moveStep = (index: number, dir: -1 | 1) => {
    setSteps((prev) => {
      const target = index + dir
      if (target < 0 || target >= prev.length) return prev
      const copy = [...prev]
      const [item] = copy.splice(index, 1)
      copy.splice(target, 0, item)
      return copy
    })
  }

  const removeStep = (id: string) => {
    setSteps((prev) => (prev.length > 1 ? prev.filter((s) => s.id !== id) : prev))
  }

  const addStep = () => {
    setSteps((prev) => {
      const nextTool = prev.length + 1
      return [
        ...prev,
        {
          id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          kind: 'counterbore',
          toolNumRaw: String(nextTool),
          toolDiamRaw: '0.25',
          flutesRaw: '3',
          toolMatId: 'carbide_zrn',
          chiploadRaw: String(suggestedChipload(materialId, 0.25, units)),
          depthRaw: '0.15',
          peckQRaw: '0.1',
          boreDiamRaw: '0.5',
          stepdownRaw: '0.05',
          stepoverRaw: '45',
          finishRaw: '0.01',
        },
      ]
    })
  }

  const program = useMemo(() => {
    const parsedSteps = steps.map((s) => ({
      id: s.id,
      kind: s.kind,
      toolNumber: evalNum(s.toolNumRaw),
      toolDiam: evalNum(s.toolDiamRaw),
      flutes: evalNum(s.flutesRaw),
      toolMaterialId: s.toolMatId,
      chipload: evalNum(s.chiploadRaw),
      depth: evalNum(s.depthRaw),
      peckQ: evalNum(s.peckQRaw),
      boreDiam: evalNum(s.boreDiamRaw),
      stepdown: evalNum(s.stepdownRaw),
      stepoverPct: evalNum(s.stepoverRaw),
      finishStock: evalNum(s.finishRaw),
    }))

    return generateComplexHole({
      units,
      workMaterialId: materialId,
      datum,
      stockX: evalNum(stockXRaw),
      stockY: evalNum(stockYRaw),
      holeOffsetX: evalNum(offsetXRaw || '0'),
      holeOffsetY: evalNum(offsetYRaw || '0'),
      steps: parsedSteps,
      settings,
    })
  }, [units, materialId, datum, stockXRaw, stockYRaw, offsetXRaw, offsetYRaw, steps, settings])

  const fUnit = units === 'in' ? 'IPM' : 'mm/min'

  return (
    <main className="page-body">
      {/* Shared Part, Datum & Material */}
      <section className="panel form-grid">
        <div className="metric-tile-head">
          <span className="section-label">Part Setup &amp; Hole Location</span>
          <div className="segmented">
            {(['in', 'mm'] as CncUnits[]).map((u) => (
              <button
                key={u}
                type="button"
                className={`seg-btn ${units === u ? 'active' : ''}`}
                onClick={() => setUnits(u)}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="ch-mat">Work Material</label>
          <select
            id="ch-mat"
            className="field-select"
            value={materialId}
            onChange={(e) => setMaterialId(e.target.value as WorkMaterialId)}
          >
            {WORK_MATERIALS.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>

        <DatumPicker value={datum} onChange={setDatum} />

        <div className="cnc-grid-2">
          <div className="field-group">
            <label className="field-label" htmlFor="ch-sx">Stock X ({units})</label>
            <div className="input-with-paste">
              <input id="ch-sx" type="text" className="field-input" value={stockXRaw} onChange={(e) => setStockXRaw(e.target.value)} />
              <PasteButton onPaste={setStockXRaw} onNotify={onNotify} />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="ch-sy">Stock Y ({units})</label>
            <div className="input-with-paste">
              <input id="ch-sy" type="text" className="field-input" value={stockYRaw} onChange={(e) => setStockYRaw(e.target.value)} />
              <PasteButton onPaste={setStockYRaw} onNotify={onNotify} />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="ch-ox">Hole Offset X</label>
            <input id="ch-ox" type="text" className="field-input" value={offsetXRaw} onChange={(e) => setOffsetXRaw(e.target.value)} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="ch-oy">Hole Offset Y</label>
            <input id="ch-oy" type="text" className="field-input" value={offsetYRaw} onChange={(e) => setOffsetYRaw(e.target.value)} />
          </div>
        </div>
      </section>

      {/* Multi-Step Operation Stack */}
      <section className="panel form-grid">
        <div className="metric-tile-head">
          <span className="section-label">Hole Steps ({steps.length})</span>
          <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            runs top → bottom
          </span>
        </div>

        <div className="gas-stream-list">
          {steps.map((s, idx) => {
            const td = evalNum(s.toolDiamRaw)
            const sf = computeSpeedsFeeds({
              materialId,
              toolMaterialId: s.toolMatId,
              toolDiam: td,
              flutes: evalNum(s.flutesRaw),
              chipload: evalNum(s.chiploadRaw),
              units,
              settings,
            })

            return (
              <div key={s.id} className="gas-stream-card">
                <div className="metric-tile-head">
                  <span className="section-label" style={{ color: 'var(--accent-amber)' }}>
                    Step {idx + 1} · T{s.toolNumRaw || '?'}
                  </span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      className="pill-btn"
                      disabled={idx === 0}
                      aria-label="Move step up"
                      onClick={() => moveStep(idx, -1)}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="pill-btn"
                      disabled={idx === steps.length - 1}
                      aria-label="Move step down"
                      onClick={() => moveStep(idx, 1)}
                    >
                      <ArrowDown size={13} />
                    </button>
                    {steps.length > 1 && (
                      <button
                        type="button"
                        className="pill-btn"
                        style={{ color: 'var(--accent-red)' }}
                        aria-label="Remove step"
                        onClick={() => removeStep(s.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="filter-pills">
                  {(
                    [
                      { id: 'drill', label: 'Drill' },
                      { id: 'peck', label: 'Peck Drill' },
                      { id: 'counterbore', label: 'Counterbore' },
                    ] as const
                  ).map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      className={`pill-btn ${s.kind === k.id ? 'amber' : ''}`}
                      onClick={() => updateStep(s.id, { kind: k.id })}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>

                <div className="cnc-grid-3">
                  <div className="field-group">
                    <label className="field-label">T#</label>
                    <input type="text" className="field-input" value={s.toolNumRaw} onChange={(e) => updateStep(s.id, { toolNumRaw: e.target.value })} />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Tool Ø</label>
                    <input type="text" className="field-input" value={s.toolDiamRaw} onChange={(e) => updateStep(s.id, { toolDiamRaw: e.target.value })} />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Flutes</label>
                    <input type="text" className="field-input" value={s.flutesRaw} onChange={(e) => updateStep(s.id, { flutesRaw: e.target.value })} />
                  </div>
                </div>

                <div className="cnc-grid-2">
                  <div className="field-group">
                    <label className="field-label">Cutter Material</label>
                    <select
                      className="field-select"
                      value={s.toolMatId}
                      onChange={(e) => updateStep(s.id, { toolMatId: e.target.value as EndmillMaterialId })}
                    >
                      {ENDMILL_MATERIALS.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field-group">
                    <label className="field-label">
                      <span>Chipload</span>
                      <button
                        type="button"
                        className="inline-link-btn"
                        onClick={() => {
                          if (Number.isFinite(td) && td > 0) {
                            updateStep(s.id, { chiploadRaw: String(suggestedChipload(materialId, td, units)) })
                          }
                        }}
                      >
                        auto
                      </button>
                    </label>
                    <input type="text" className="field-input" value={s.chiploadRaw} onChange={(e) => updateStep(s.id, { chiploadRaw: e.target.value })} />
                  </div>
                </div>

                {s.kind === 'drill' && (
                  <div className="field-group">
                    <label className="field-label">Depth ({units})</label>
                    <input type="text" className="field-input" value={s.depthRaw} onChange={(e) => updateStep(s.id, { depthRaw: e.target.value })} />
                  </div>
                )}

                {s.kind === 'peck' && (
                  <div className="cnc-grid-2">
                    <div className="field-group">
                      <label className="field-label">Depth ({units})</label>
                      <input type="text" className="field-input" value={s.depthRaw} onChange={(e) => updateStep(s.id, { depthRaw: e.target.value })} />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Peck Q ({units})</label>
                      <input type="text" className="field-input" value={s.peckQRaw} onChange={(e) => updateStep(s.id, { peckQRaw: e.target.value })} />
                    </div>
                  </div>
                )}

                {s.kind === 'counterbore' && (
                  <>
                    <div className="cnc-grid-2">
                      <div className="field-group">
                        <label className="field-label">Bore Ø ({units})</label>
                        <input type="text" className="field-input" value={s.boreDiamRaw} onChange={(e) => updateStep(s.id, { boreDiamRaw: e.target.value })} />
                      </div>
                      <div className="field-group">
                        <label className="field-label">Depth ({units})</label>
                        <input type="text" className="field-input" value={s.depthRaw} onChange={(e) => updateStep(s.id, { depthRaw: e.target.value })} />
                      </div>
                    </div>
                    <div className="cnc-grid-3">
                      <div className="field-group">
                        <label className="field-label">Stepdown</label>
                        <input type="text" className="field-input" value={s.stepdownRaw} onChange={(e) => updateStep(s.id, { stepdownRaw: e.target.value })} />
                      </div>
                      <div className="field-group">
                        <label className="field-label">Stepover %</label>
                        <input type="text" className="field-input" value={s.stepoverRaw} onChange={(e) => updateStep(s.id, { stepoverRaw: e.target.value })} />
                      </div>
                      <div className="field-group">
                        <label className="field-label">Finish</label>
                        <input type="text" className="field-input" value={s.finishRaw} onChange={(e) => updateStep(s.id, { finishRaw: e.target.value })} />
                      </div>
                    </div>
                  </>
                )}

                {sf && (
                  <div className="cnc-sf-strip">
                    <span><strong>{sf.rpm}</strong> RPM</span>
                    <span><strong>{sf.feed}</strong> {fUnit}</span>
                    <span>Plunge <strong>{sf.plungeFeed}</strong></span>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <button type="button" className="add-gas-btn" onClick={addStep}>
          <Plus size={15} />
          <span>Add Hole Step / Tool</span>
        </button>
      </section>

      {/* Side Cross-Section Z-Profile Preview */}
      <CrossSectionSvg steps={program.crossSection} units={units} />

      {/* 2D Top-Down Preview & Export */}
      <ToolpathPreview program={program} onNotify={onNotify} />
    </main>
  )
}
