import { Search, X } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { ALL_DRILL_BITS, type DrillSeries } from '../reference/drillData'
import { ELASTOMER_DATA } from '../reference/elastomerData'
import { FLANGE_FITTING_DATA, type FlangeCategory } from '../reference/flangeData'
import { MATERIALS_DATA, type MaterialCategory } from '../reference/materialsData'
import {
  AS568_ORINGS,
  computeOringGroove,
  type OringMountMethod,
  type OringRow,
} from '../reference/oringData'
import { PIPE_TUBE_DATA, type PipeTubeGroup } from '../reference/pipeTubeData'
import { TAP_BOLT_DATA } from '../reference/tapBoltData'
import { WIRE_AWG_DATA } from '../reference/wireData'
import { useSessionState } from '../state/useSessionState'
import type { RefTabId } from '../tools/registry'
import { copyTextToClipboard } from '../utils/clipboard'
import { CopyButton } from './ClipboardControls'

interface ReferenceTablesViewProps {
  initialTab?: RefTabId
  onNotify: (msg: string) => void
}

const REF_TABS: { id: RefTabId; label: string }[] = [
  { id: 'tap-bolt', label: 'Tap & Bolt' },
  { id: 'orings', label: 'O-Rings' },
  { id: 'pipe-tube', label: 'Pipe & Tube' },
  { id: 'materials', label: 'Materials' },
  { id: 'drills', label: 'Drill Bits' },
  { id: 'elastomers', label: 'Elastomers' },
  { id: 'flanges', label: 'Flanges' },
  { id: 'wire', label: 'Wire AWG' },
]

export function ReferenceTablesView({ initialTab, onNotify }: ReferenceTablesViewProps) {
  const [activeTab, setActiveTab] = useSessionState<RefTabId>('ref:activeTab', initialTab ?? 'tap-bolt')
  const [query, setQuery] = useSessionState('ref:query', '')
  const [unitSys, setUnitSys] = useSessionState<'mm' | 'in'>('ref:unitSys', 'in')

  // Sub-filters per table
  const [tapFilter, setTapFilter] = useSessionState<'all' | 'metric' | 'imperial'>('ref:tapFilter', 'imperial')
  const [drillFilter, setDrillFilter] = useSessionState<'all' | DrillSeries>('ref:drillFilter', 'all')
  const [oringSeries, setOringSeries] = useSessionState<'all' | OringRow['series']>('ref:oringSeries', 'all')
  const [showFullOrings, setShowFullOrings] = useSessionState('ref:showFullOrings', false)
  const [selectedOringDash, setSelectedOringDash] = useSessionState<string>('ref:selectedOring', '-012')
  const [oringMethod, setOringMethod] = useSessionState<OringMountMethod>('ref:oringMethod', 'radial')
  const [pipeGroup, setPipeGroup] = useSessionState<PipeTubeGroup>('ref:pipeGroup', 'swagelok_in')
  const [matCat, setMatCat] = useSessionState<MaterialCategory>('ref:matCat', 'metal')
  const [flangeCat, setFlangeCat] = useSessionState<FlangeCategory>('ref:flangeCat', 'kf')

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab)
      setQuery('')
    }
  }, [initialTab, setActiveTab, setQuery])

  const q = query.trim().toLowerCase()

  const copyVal = (val: string, label?: string) => {
    void copyTextToClipboard(val, onNotify, label ?? val)
  }

  const formatDim = (mm: number, inch: number, mmDec = 2, inDec = 4) =>
    unitSys === 'mm' ? mm.toFixed(mmDec) : inch.toFixed(inDec)

  // Filtered datasets
  const tapRows = useMemo(
    () =>
      TAP_BOLT_DATA.filter((r) => {
        if (tapFilter !== 'all' && r.system !== tapFilter) return false
        if (!q) return true
        return `${r.size} ${r.series} ${r.cutTapDrill}`.toLowerCase().includes(q)
      }),
    [tapFilter, q],
  )

  const drillRows = useMemo(() => {
    const base = ALL_DRILL_BITS.filter((d) => drillFilter === 'all' || d.series === drillFilter)
    if (!q) return base
    const numericTarget = Number(q)
    if (Number.isFinite(numericTarget) && numericTarget > 0) {
      // Sort by closest match in active unit system, show top 20 closest
      return [...base]
        .sort((a, b) => {
          const va = unitSys === 'mm' ? a.mm : a.inch
          const vb = unitSys === 'mm' ? b.mm : b.inch
          return Math.abs(va - numericTarget) - Math.abs(vb - numericTarget)
        })
        .slice(0, 20)
    }
    return base.filter((d) => `${d.label} ${d.mm} ${d.inch}`.toLowerCase().includes(q))
  }, [drillFilter, q, unitSys])

  const oringRows = useMemo(
    () =>
      AS568_ORINGS.filter((r) => {
        if (!showFullOrings && !r.common && !q) return false
        if (oringSeries !== 'all' && r.series !== oringSeries) return false
        if (!q) return true
        return `${r.dash} ${r.dashNum} ${r.idMm} ${r.idIn} ${r.csMm} ${r.csIn} ${r.odMm} ${r.odIn}`
          .toLowerCase()
          .includes(q)
      }),
    [showFullOrings, oringSeries, q],
  )

  const selectedOring = useMemo(
    () => AS568_ORINGS.find((r) => r.dash === selectedOringDash) ?? AS568_ORINGS[11],
    [selectedOringDash],
  )

  const selectedGroove = useMemo(
    () => computeOringGroove(selectedOring, oringMethod),
    [selectedOring, oringMethod],
  )

  const pipeRows = useMemo(
    () =>
      PIPE_TUBE_DATA.filter((r) => {
        if (r.group !== pipeGroup) return false
        if (!q) return true
        return `${r.label} ${r.scheduleOrWall} ${r.idMm} ${r.idIn} ${r.odMm} ${r.odIn}`
          .toLowerCase()
          .includes(q)
      }),
    [pipeGroup, q],
  )

  const matRows = useMemo(
    () =>
      MATERIALS_DATA.filter((r) => {
        if (r.category !== matCat) return false
        if (!q) return true
        return `${r.name} ${r.notes} ${r.maxServiceC} ${r.meltOrSoftenC}`.toLowerCase().includes(q)
      }),
    [matCat, q],
  )

  const elastomerRows = useMemo(
    () =>
      ELASTOMER_DATA.filter((r) => {
        if (!q) return true
        return `${r.name} ${r.code} ${r.notes} ${r.h2Ch4} ${r.solvents}`.toLowerCase().includes(q)
      }),
    [q],
  )

  const flangeRows = useMemo(
    () =>
      FLANGE_FITTING_DATA.filter((r) => {
        if (r.category !== flangeCat) return false
        if (!q) return true
        return `${r.size} ${r.odOrNom} ${r.boreOrPitch} ${r.boltOrHex} ${r.sealOrNotes}`
          .toLowerCase()
          .includes(q)
      }),
    [flangeCat, q],
  )

  const wireRows = useMemo(
    () =>
      WIRE_AWG_DATA.filter((r) => {
        if (!q) return true
        return `awg ${r.awg} ${r.diamMm} ${r.ampPanel75C} ${r.typicalFuse}`.toLowerCase().includes(q)
      }),
    [q],
  )

  const showUnitToggle =
    activeTab === 'tap-bolt' ||
    activeTab === 'orings' ||
    activeTab === 'pipe-tube' ||
    activeTab === 'drills' ||
    activeTab === 'wire'

  return (
    <main className="page-body" style={{ gap: 12 }}>
      {/* Search + Unit Toggle Bar */}
      <div className="ref-toolbar">
        <div className="search-wrap" style={{ flex: 1 }}>
          <Search size={16} className="search-icon" />
          <input
            type="search"
            className="search-input"
            style={{ height: 40, fontSize: '0.88rem' }}
            placeholder={
              activeTab === 'drills'
                ? `Search name or type target (${unitSys}) for nearest…`
                : `Filter ${REF_TABS.find((t) => t.id === activeTab)?.label}…`
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear filter"
              onClick={() => setQuery('')}
            >
              <X size={15} />
            </button>
          )}
        </div>

        {showUnitToggle && (
          <div className="segmented" style={{ flexShrink: 0 }}>
            <button
              type="button"
              className={`seg-btn ${unitSys === 'mm' ? 'active' : ''}`}
              onClick={() => setUnitSys('mm')}
            >
              mm
            </button>
            <button
              type="button"
              className={`seg-btn ${unitSys === 'in' ? 'active' : ''}`}
              onClick={() => setUnitSys('in')}
            >
              in
            </button>
          </div>
        )}
      </div>

      {/* 1. TAP & BOLT CHART */}
      {activeTab === 'tap-bolt' && (
        <>
          <div className="filter-pills">
            {(['all', 'metric', 'imperial'] as const).map((f) => (
              <button
                key={f}
                type="button"
                className={`pill-btn ${tapFilter === f ? 'amber' : ''}`}
                onClick={() => setTapFilter(f)}
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="ref-table-wrap">
            <table className="ref-table compact">
              <thead>
                <tr>
                  <th>Thread</th>
                  <th>Major</th>
                  <th>Minor</th>
                  <th>Tap Drill</th>
                  <th>Clear</th>
                </tr>
              </thead>
              <tbody>
                {tapRows.map((r) => {
                  const maj = unitSys === 'mm' ? r.majorMm.toFixed(2) : (r.majorMm / 25.4).toFixed(3)
                  const min = unitSys === 'mm' ? r.minorMm.toFixed(2) : (r.minorMm / 25.4).toFixed(3)
                  const cutNum = unitSys === 'mm' ? r.cutTapMm.toFixed(2) : (r.cutTapMm / 25.4).toFixed(3)
                  const cl = unitSys === 'mm' ? r.closeClearMm.toFixed(2) : (r.closeClearMm / 25.4).toFixed(3)
                  const fr = unitSys === 'mm' ? r.freeClearMm.toFixed(2) : (r.freeClearMm / 25.4).toFixed(3)
                  return (
                    <tr key={r.size}>
                      <td className="ref-key">
                        <div>{r.size}</div>
                        <span className="ref-sub">{r.series}</span>
                      </td>
                      <td className="ref-num" onClick={() => copyVal(maj, `${maj} ${unitSys}`)}>{maj}</td>
                      <td className="ref-num" onClick={() => copyVal(min, `${min} ${unitSys}`)}>{min}</td>
                      <td className="ref-num accent-amber" onClick={() => copyVal(cutNum, `${r.cutTapDrill} (${cutNum} ${unitSys})`)}>
                        <div>{r.cutTapDrill}</div>
                        <span className="ref-sub">{cutNum}</span>
                      </td>
                      <td className="ref-num" onClick={() => copyVal(cl, `${cl} ${unitSys}`)}>
                        <div>{cl}</div>
                        <span className="ref-sub">{fr}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* 2. AS568 O-RINGS + INTERACTIVE GROOVE CALCULATOR */}
      {activeTab === 'orings' && (
        <>
          <div className="ref-subbar">
            <div className="filter-pills">
              {(['all', '000', '100', '200', '300', '400'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`pill-btn ${oringSeries === s ? 'amber' : ''}`}
                  onClick={() => setOringSeries(s)}
                >
                  {s === 'all' ? 'ALL' : `${s}s`}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={`pill-btn ${showFullOrings ? 'accent' : ''}`}
              onClick={() => setShowFullOrings((v) => !v)}
            >
              {showFullOrings ? `Full AS568 (${AS568_ORINGS.length})` : 'Expand Full List'}
            </button>
          </div>

          <section className="panel form-grid" style={{ gap: 10 }}>
            <div className="metric-tile-head">
              <div>
                <span className="section-label" style={{ color: 'var(--accent-amber)' }}>
                  AS568 {selectedOring.dash} Groove Dimensions
                </span>
                <div className="metric-sub" style={{ marginTop: 2 }}>
                  ID {formatDim(selectedOring.idMm, selectedOring.idIn)} · CS {formatDim(selectedOring.csMm, selectedOring.csIn)} · OD {formatDim(selectedOring.odMm, selectedOring.odIn)} {unitSys}
                </div>
              </div>
            </div>

              <div className="filter-pills">
                {(
                  [
                    { id: 'radial', label: 'Radial' },
                    { id: 'face', label: 'Face' },
                    { id: 'sliding', label: 'Sliding' },
                    { id: 'rotary', label: 'Rotary' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`pill-btn ${oringMethod === m.id ? 'amber' : ''}`}
                    onClick={() => setOringMethod(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="metrics-grid">
                {(() => {
                  const depthMin = formatDim(selectedGroove.glandDepthMinMm, selectedGroove.glandDepthMinIn)
                  const depthMax = formatDim(selectedGroove.glandDepthMaxMm, selectedGroove.glandDepthMaxIn)
                  const widthMin = formatDim(selectedGroove.glandWidthMinMm, selectedGroove.glandWidthMinIn)
                  const widthMax = formatDim(selectedGroove.glandWidthMaxMm, selectedGroove.glandWidthMaxIn)
                  return (
                    <>
                      <div className="metric-tile copyable" onClick={() => copyVal(depthMax, `Depth ${depthMin}–${depthMax} ${unitSys}`)}>
                        <div className="metric-tile-head">
                          <span className="metric-label">Gland Depth ({unitSys})</span>
                          <CopyButton value={depthMax} label={`${depthMax} ${unitSys}`} onNotify={onNotify} />
                        </div>
                        <span className="metric-value" style={{ fontSize: '1.02rem' }}>
                          {depthMin} – {depthMax}
                        </span>
                        <span className="metric-sub">
                          Squeeze: {selectedGroove.squeezeMinPct}–{selectedGroove.squeezeMaxPct}%
                        </span>
                      </div>

                      <div className="metric-tile copyable" onClick={() => copyVal(widthMin, `Width ${widthMin}–${widthMax} ${unitSys}`)}>
                        <div className="metric-tile-head">
                          <span className="metric-label">Gland Width ({unitSys})</span>
                          <CopyButton value={widthMin} label={`${widthMin} ${unitSys}`} onNotify={onNotify} />
                        </div>
                        <span className="metric-value" style={{ fontSize: '1.02rem' }}>
                          {widthMin} – {widthMax}
                        </span>
                        <span className="metric-sub">Fill: ~{selectedGroove.fillPct}% (no backup)</span>
                      </div>

                      <div className="metric-tile wide">
                        <span className="metric-label">{selectedGroove.label}</span>
                        <span className="metric-sub">
                          Finish: {selectedGroove.surfaceFinishRaUm} · Max diam. clearance: {selectedGroove.maxDiametralClearanceMm} mm
                        </span>
                        <span className="metric-sub" style={{ color: 'var(--text-primary)' }}>
                          {selectedGroove.designNote}
                        </span>
                      </div>
                    </>
                  )
                })()}
              </div>
            </section>

          <div className="ref-hint">Tap any O-ring row to view Radial / Face / Sliding / Rotary groove dimensions</div>

          <div className="ref-table-wrap">
            <table className="ref-table">
              <thead>
                <tr>
                  <th>Dash</th>
                  <th>ID ({unitSys})</th>
                  <th>CS ({unitSys})</th>
                  <th>OD ({unitSys})</th>
                </tr>
              </thead>
              <tbody>
                {oringRows.map((r) => {
                  const idVal = formatDim(r.idMm, r.idIn)
                  const csVal = formatDim(r.csMm, r.csIn)
                  const odVal = formatDim(r.odMm, r.odIn)
                  const isSel = r.dash === selectedOringDash
                  return (
                    <tr
                      key={r.dash}
                      className={isSel ? 'selected-row' : ''}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedOringDash(r.dash)}
                    >
                      <td className="ref-key accent-amber">{r.dash}</td>
                      <td className="ref-num" onClick={(e) => { e.stopPropagation(); setSelectedOringDash(r.dash); copyVal(idVal, `${r.dash} ID ${idVal} ${unitSys}`) }}>{idVal}</td>
                      <td className="ref-num" onClick={(e) => { e.stopPropagation(); setSelectedOringDash(r.dash); copyVal(csVal, `${r.dash} CS ${csVal} ${unitSys}`) }}>{csVal}</td>
                      <td className="ref-num" onClick={(e) => { e.stopPropagation(); setSelectedOringDash(r.dash); copyVal(odVal, `${r.dash} OD ${odVal} ${unitSys}`) }}>{odVal}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* 3. PIPE & TUBING DIMENSIONS */}
      {activeTab === 'pipe-tube' && (
        <>
          <div className="filter-pills">
            {(
              [
                { id: 'swagelok_in', label: 'Swagelok (in)' },
                { id: 'swagelok_mm', label: 'Swagelok (mm)' },
                { id: 'asme_pipe', label: 'ASME Pipe (Sch)' },
              ] as const
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                className={`pill-btn ${pipeGroup === g.id ? 'amber' : ''}`}
                onClick={() => setPipeGroup(g.id)}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="ref-table-wrap">
            <table className="ref-table">
              <thead>
                <tr>
                  <th>Size</th>
                  <th>OD ({unitSys})</th>
                  <th>Wall ({unitSys})</th>
                  <th>ID ({unitSys})</th>
                  <th>Area ({unitSys}²)</th>
                </tr>
              </thead>
              <tbody>
                {pipeRows.map((r) => {
                  const od = formatDim(r.odMm, r.odIn)
                  const wall = formatDim(r.wallMm, r.wallIn)
                  const id = formatDim(r.idMm, r.idIn)
                  const area = unitSys === 'mm' ? r.areaMm2.toFixed(1) : r.areaIn2.toFixed(4)
                  return (
                    <tr key={`${r.label}-${r.scheduleOrWall}`}>
                      <td className="ref-key">
                        <div>{r.label}</div>
                        <span className="ref-sub">{r.scheduleOrWall}</span>
                      </td>
                      <td className="ref-num" onClick={() => copyVal(od, `${od} ${unitSys}`)}>{od}</td>
                      <td className="ref-num" onClick={() => copyVal(wall, `${wall} ${unitSys}`)}>{wall}</td>
                      <td className="ref-num accent-amber" onClick={() => copyVal(id, `${id} ${unitSys} ID`)}>{id}</td>
                      <td className="ref-num" onClick={() => copyVal(area, `${area} ${unitSys}²`)}>{area}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* 4. MATERIALS PRACTICAL THERMAL & MECHANICAL */}
      {activeTab === 'materials' && (
        <>
          <div className="filter-pills">
            {(
              [
                { id: 'metal', label: 'Metals' },
                { id: 'plastic', label: 'Plastics' },
                { id: 'ceramic', label: 'Ceramics' },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                className={`pill-btn ${matCat === c.id ? 'amber' : ''}`}
                onClick={() => setMatCat(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="ref-card-list">
            {matRows.map((m) => (
              <div key={m.name} className="panel ref-mat-card">
                <div className="metric-tile-head">
                  <strong style={{ fontSize: '0.94rem' }}>{m.name}</strong>
                  <span
                    className="regime-badge transitional"
                    style={{ cursor: 'pointer' }}
                    onClick={() => copyVal(String(m.maxServiceC), `${m.maxServiceC} °C`)}
                  >
                    Max {m.maxServiceC} °C ({Math.round(m.maxServiceC * 1.8 + 32)} °F)
                  </span>
                </div>
                <div className="ref-mat-grid">
                  <div className="ref-mat-stat" onClick={() => copyVal(m.meltOrSoftenC, m.meltOrSoftenC)}>
                    <span className="metric-label">Melt / Soften (°C)</span>
                    <span className="mono">{m.meltOrSoftenC}</span>
                  </div>
                  <div className="ref-mat-stat" onClick={() => copyVal(String(m.ctePpmK), `${m.ctePpmK} ppm/K`)}>
                    <span className="metric-label">CTE (ppm/K)</span>
                    <span className="mono">{m.ctePpmK}</span>
                  </div>
                  <div className="ref-mat-stat" onClick={() => copyVal(String(m.thermalCondWMK), `${m.thermalCondWMK} W/m·K`)}>
                    <span className="metric-label">k (W/m·K)</span>
                    <span className="mono">{m.thermalCondWMK}</span>
                  </div>
                  <div className="ref-mat-stat" onClick={() => copyVal(m.strengthMpa, `${m.strengthMpa} MPa`)}>
                    <span className="metric-label">Strength (MPa)</span>
                    <span className="mono">{m.strengthMpa}</span>
                  </div>
                </div>
                <div className="ref-sub" style={{ marginTop: 4 }}>{m.notes}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* 5. DRILL BIT SIZES */}
      {activeTab === 'drills' && (
        <>
          <div className="filter-pills">
            {(
              [
                { id: 'all', label: 'ALL' },
                { id: 'fractional', label: 'FRAC' },
                { id: 'number', label: '#1–#80' },
                { id: 'letter', label: 'A–Z' },
                { id: 'metric', label: 'METRIC' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`pill-btn ${drillFilter === f.id ? 'amber' : ''}`}
                onClick={() => setDrillFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="ref-table-wrap">
            <table className="ref-table">
              <thead>
                <tr>
                  <th>Drill</th>
                  <th>mm</th>
                  <th>in</th>
                </tr>
              </thead>
              <tbody>
                {drillRows.map((d) => (
                  <tr key={`${d.series}-${d.label}`}>
                    <td className="ref-key accent-amber">{d.label}</td>
                    <td className="ref-num" onClick={() => copyVal(d.mm.toFixed(3), `${d.mm.toFixed(3)} mm`)}>
                      {d.mm.toFixed(3)}
                    </td>
                    <td className="ref-num" onClick={() => copyVal(d.inch.toFixed(4), `${d.inch.toFixed(4)} in`)}>
                      {d.inch.toFixed(4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* 6. ELASTOMER & SEAL COMPATIBILITY */}
      {activeTab === 'elastomers' && (
        <div className="ref-card-list">
          {elastomerRows.map((e) => (
            <div key={e.code} className="panel ref-mat-card">
              <div className="metric-tile-head">
                <strong style={{ fontSize: '0.94rem' }}>{e.name}</strong>
                <span className="regime-badge laminar">
                  {e.minTempC} to {e.maxTempC} °C
                </span>
              </div>
              <div className="ref-mat-grid">
                <div className="ref-mat-stat">
                  <span className="metric-label">Vacuum</span>
                  <span className="mono">{e.vacuum}</span>
                </div>
                <div className="ref-mat-stat">
                  <span className="metric-label">H₂ / CH₄ / Gas</span>
                  <span className="mono">{e.h2Ch4}</span>
                </div>
                <div className="ref-mat-stat">
                  <span className="metric-label">Oils / Fuels</span>
                  <span className="mono">{e.oils}</span>
                </div>
                <div className="ref-mat-stat">
                  <span className="metric-label">Solvents</span>
                  <span className="mono">{e.solvents}</span>
                </div>
              </div>
              <div className="ref-sub" style={{ marginTop: 4 }}>{e.notes}</div>
            </div>
          ))}
        </div>
      )}

      {/* 7. VACUUM FLANGES & FITTINGS */}
      {activeTab === 'flanges' && (
        <>
          <div className="filter-pills">
            {(
              [
                { id: 'kf', label: 'KF / NW' },
                { id: 'cf', label: 'CF / ConFlat' },
                { id: 'iso', label: 'ISO-K' },
                { id: 'npt', label: 'NPT' },
                { id: 'vcr', label: 'VCR' },
                { id: 'triclamp', label: 'Tri-Clamp' },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                className={`pill-btn ${flangeCat === c.id ? 'amber' : ''}`}
                onClick={() => setFlangeCat(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="ref-card-list">
            {flangeRows.map((f) => (
              <div key={f.size} className="panel ref-mat-card">
                <div className="metric-tile-head">
                  <strong style={{ fontSize: '0.94rem', color: 'var(--accent-amber)' }}>{f.size}</strong>
                  <span className="mono" style={{ fontSize: '0.8rem' }}>{f.odOrNom}</span>
                </div>
                <div className="metric-sub" style={{ color: 'var(--text-primary)' }}>
                  {f.boreOrPitch} · {f.boltOrHex}
                </div>
                <div className="ref-sub">{f.sealOrNotes}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* 8. WIRE GAUGE & AMPACITY */}
      {activeTab === 'wire' && (
        <div className="ref-table-wrap">
          <table className="ref-table">
            <thead>
              <tr>
                <th>AWG</th>
                <th>Ø ({unitSys})</th>
                <th>Ω/kft</th>
                <th>Panel (A)</th>
                <th>Chassis (A)</th>
                <th>Fuse</th>
              </tr>
            </thead>
            <tbody>
              {wireRows.map((w) => {
                const dia = unitSys === 'mm' ? w.diamMm.toFixed(3) : w.diamIn.toFixed(4)
                return (
                  <tr key={w.awg}>
                    <td className="ref-key accent-amber">{w.awg} AWG</td>
                    <td className="ref-num" onClick={() => copyVal(dia, `${dia} ${unitSys}`)}>{dia}</td>
                    <td className="ref-num" onClick={() => copyVal(String(w.ohmPerKft), `${w.ohmPerKft} Ω/kft`)}>
                      {w.ohmPerKft}
                    </td>
                    <td className="ref-num" onClick={() => copyVal(String(w.ampPanel75C), `${w.ampPanel75C} A`)}>
                      {w.ampPanel75C} A
                    </td>
                    <td className="ref-num" onClick={() => copyVal(String(w.ampChassis), `${w.ampChassis} A`)}>
                      {w.ampChassis} A
                    </td>
                    <td className="ref-sub">{w.typicalFuse}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
