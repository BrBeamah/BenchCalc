import { useMemo } from 'react'
import {
  generateCircularBoss,
  generateCircularPocket,
  generateDrilling,
  generateFacing,
  generateOringGroove,
  generateRectPocket,
} from '../cnc/generators'
import {
  computeSpeedsFeeds,
  ENDMILL_MATERIAL_MAP,
  ENDMILL_MATERIALS,
  suggestedChipload,
  WORK_MATERIAL_MAP,
  WORK_MATERIALS,
  type EndmillMaterialId,
  type WorkMaterialId,
} from '../cnc/speedsFeeds'
import type { CncOpId, CncUnits, DatumAnchor, MachineSettings } from '../cnc/types'
import { evaluateExpression } from '../math/evaluator'
import { AS568_ORINGS, computeOringGroove } from '../reference/oringData'
import { useSessionState } from '../state/useSessionState'
import { PasteButton } from './ClipboardControls'
import { DatumPicker } from './DatumPicker'
import { ToolpathPreview } from './ToolpathPreview'

interface CncOperationViewProps {
  opId: CncOpId
  settings: MachineSettings
  onNotify: (msg: string) => void
}

function evalNum(raw: string): number {
  const res = evaluateExpression(raw)
  return res.ok ? res.value : NaN
}

export function CncOperationView({ opId, settings, onNotify }: CncOperationViewProps) {
  // Shared tooling, stock billet & speeds/feeds state
  const [units, setUnits] = useSessionState<CncUnits>('cnc:units', settings.defaultUnits)
  const [materialId, setMaterialId] = useSessionState<WorkMaterialId>('cnc:materialId', 'al6061')
  const [toolMatId, setToolMatId] = useSessionState<EndmillMaterialId>('cnc:toolMatId', 'carbide_zrn')
  const [toolNumRaw, setToolNumRaw] = useSessionState('cnc:toolNum', '1')
  const [toolDiamRaw, setToolDiamRaw] = useSessionState('cnc:toolDiam', '0.25')
  const [flutesRaw, setFlutesRaw] = useSessionState('cnc:flutes', '3')
  const [chiploadRaw, setChiploadRaw] = useSessionState('cnc:chipload', '0.002')
  const [datum, setDatum] = useSessionState<DatumAnchor>(`cnc:${opId}:datum`, 'BL')

  // Stock billet dimensions (shared across all ops so Back-Left / Front-Left datum maps to actual part!)
  const [stockXRaw, setStockXRaw] = useSessionState(`cnc:${opId}:stockX`, '4.0')
  const [stockYRaw, setStockYRaw] = useSessionState(`cnc:${opId}:stockY`, '3.0')

  // Facing inputs
  const [faceDepth, setFaceDepth] = useSessionState('cnc:face:depth', '0.05')
  const [faceStepdown, setFaceStepdown] = useSessionState('cnc:face:sd', '0.025')
  const [faceStepover, setFaceStepover] = useSessionState('cnc:face:so', '65')

  // Drilling inputs
  const [drillPattern, setDrillPattern] = useSessionState<'bcd' | 'grid'>('cnc:drill:pat', 'bcd')
  const [drillCycle, setDrillCycle] = useSessionState<'G81' | 'G83'>('cnc:drill:cyc', 'G83')
  const [drillCx, setDrillCx] = useSessionState('cnc:drill:cx', '0')
  const [drillCy, setDrillCy] = useSessionState('cnc:drill:cy', '0')
  const [drillBcd, setDrillBcd] = useSessionState('cnc:drill:bcd', '2.0')
  const [drillCount, setDrillCount] = useSessionState('cnc:drill:count', '6')
  const [drillStartAng, setDrillStartAng] = useSessionState('cnc:drill:ang', '0')
  const [drillCols, setDrillCols] = useSessionState('cnc:drill:cols', '3')
  const [drillRows, setDrillRows] = useSessionState('cnc:drill:rows', '2')
  const [drillSpaceX, setDrillSpaceX] = useSessionState('cnc:drill:sx', '1.0')
  const [drillSpaceY, setDrillSpaceY] = useSessionState('cnc:drill:sy', '1.0')
  const [drillDepth, setDrillDepth] = useSessionState('cnc:drill:depth', '0.5')
  const [drillPeckQ, setDrillPeckQ] = useSessionState('cnc:drill:q', '0.1')

  // Circular Pocket / Bore inputs
  const [cpDiam, setCpDiam] = useSessionState('cnc:cp:diam', '1.0')
  const [cpCx, setCpCx] = useSessionState('cnc:cp:cx', '0')
  const [cpCy, setCpCy] = useSessionState('cnc:cp:cy', '0')
  const [cpDepth, setCpDepth] = useSessionState('cnc:cp:depth', '0.25')
  const [cpStepdown, setCpStepdown] = useSessionState('cnc:cp:sd', '0.05')
  const [cpStepover, setCpStepover] = useSessionState('cnc:cp:so', '45')
  const [cpFinish, setCpFinish] = useSessionState('cnc:cp:fin', '0.01')

  // O-Ring Face Groove inputs
  const [ogOringDash, setOgOringDash] = useSessionState('cnc:og:dash', '-120')
  const [ogMeanDiam, setOgMeanDiam] = useSessionState('cnc:og:mean', '1.10')
  const [ogWidth, setOgWidth] = useSessionState('cnc:og:width', '0.145')
  const [ogDepth, setOgDepth] = useSessionState('cnc:og:depth', '0.078')
  const [ogStepdown, setOgStepdown] = useSessionState('cnc:og:sd', '0.025')
  const [ogCx, setOgCx] = useSessionState('cnc:og:cx', '0')
  const [ogCy, setOgCy] = useSessionState('cnc:og:cy', '0')

  // Rectangular Pocket / Slot inputs
  const [rpX, setRpX] = useSessionState('cnc:rp:x', '2.0')
  const [rpY, setRpY] = useSessionState('cnc:rp:y', '1.0')
  const [rpCx, setRpCx] = useSessionState('cnc:rp:cx', '0')
  const [rpCy, setRpCy] = useSessionState('cnc:rp:cy', '0')
  const [rpDepth, setRpDepth] = useSessionState('cnc:rp:depth', '0.2')
  const [rpStepdown, setRpStepdown] = useSessionState('cnc:rp:sd', '0.05')
  const [rpStepover, setRpStepover] = useSessionState('cnc:rp:so', '45')
  const [rpFinish, setRpFinish] = useSessionState('cnc:rp:fin', '0.01')

  // Circular Boss / OD Profile inputs
  const [bossDiam, setBossDiam] = useSessionState('cnc:boss:diam', '1.5')
  const [bossCx, setBossCx] = useSessionState('cnc:boss:cx', '0')
  const [bossCy, setBossCy] = useSessionState('cnc:boss:cy', '0')
  const [bossDepth, setBossDepth] = useSessionState('cnc:boss:depth', '0.25')
  const [bossStepdown, setBossStepdown] = useSessionState('cnc:boss:sd', '0.05')
  const [bossFinish, setBossFinish] = useSessionState('cnc:boss:fin', '0.01')

  const toolDiam = evalNum(toolDiamRaw)
  const flutes = evalNum(flutesRaw)
  const chipload = evalNum(chiploadRaw)
  const toolNumber = evalNum(toolNumRaw)
  const stockX = evalNum(stockXRaw)
  const stockY = evalNum(stockYRaw)

  const sf = useMemo(
    () =>
      computeSpeedsFeeds({
        materialId,
        toolMaterialId: toolMatId,
        toolDiam,
        flutes,
        chipload,
        units,
        settings,
      }),
    [materialId, toolMatId, toolDiam, flutes, chipload, units, settings],
  )

  const applySuggestedChipload = (nextMat = materialId, nextDiam = toolDiam, nextUnits = units) => {
    if (Number.isFinite(nextDiam) && nextDiam > 0) {
      setChiploadRaw(String(suggestedChipload(nextMat, nextDiam, nextUnits)))
    }
  }

  const applyAs568Preset = (dash: string) => {
    setOgOringDash(dash)
    const found = AS568_ORINGS.find((o) => o.dash === dash)
    if (!found) return
    const groove = computeOringGroove(found, 'face')
    if (units === 'in') {
      const meanIn = found.idIn + found.csIn
      setOgMeanDiam(meanIn.toFixed(4))
      setOgWidth(((groove.glandWidthMinIn + groove.glandWidthMaxIn) / 2).toFixed(4))
      setOgDepth(((groove.glandDepthMinIn + groove.glandDepthMaxIn) / 2).toFixed(4))
    } else {
      const meanMm = found.idMm + found.csMm
      setOgMeanDiam(meanMm.toFixed(2))
      setOgWidth(((groove.glandWidthMinMm + groove.glandWidthMaxMm) / 2).toFixed(2))
      setOgDepth(((groove.glandDepthMinMm + groove.glandDepthMaxMm) / 2).toFixed(2))
    }
    onNotify(`Loaded AS568 ${dash} face groove`)
  }

  const program = useMemo(() => {
    if (!sf || !Number.isFinite(toolNumber) || toolNumber < 1) return null
    const common = {
      units,
      toolNumber,
      toolDiam,
      flutes,
      chipload,
      workMaterialName: WORK_MATERIAL_MAP[materialId]?.name ?? materialId,
      toolMaterialName: ENDMILL_MATERIAL_MAP[toolMatId]?.name ?? toolMatId,
      datum,
      stockX,
      stockY,
      sf,
      settings,
    }
    switch (opId) {
      case 'cnc-facing':
        return generateFacing({
          ...common,
          totalDepth: evalNum(faceDepth),
          stepdown: evalNum(faceStepdown),
          stepoverPct: evalNum(faceStepover),
        })
      case 'cnc-drilling':
        return generateDrilling({
          ...common,
          pattern: drillPattern,
          cycle: drillCycle,
          centerX: evalNum(drillCx),
          centerY: evalNum(drillCy),
          bcdDiam: evalNum(drillBcd),
          holeCount: evalNum(drillCount),
          startAngleDeg: evalNum(drillStartAng),
          gridCols: evalNum(drillCols),
          gridRows: evalNum(drillRows),
          gridSpaceX: evalNum(drillSpaceX),
          gridSpaceY: evalNum(drillSpaceY),
          depth: evalNum(drillDepth),
          peckQ: evalNum(drillPeckQ),
        })
      case 'cnc-circle-pocket':
        return generateCircularPocket({
          ...common,
          pocketDiam: evalNum(cpDiam),
          centerX: evalNum(cpCx),
          centerY: evalNum(cpCy),
          totalDepth: evalNum(cpDepth),
          stepdown: evalNum(cpStepdown),
          stepoverPct: evalNum(cpStepover),
          finishStock: evalNum(cpFinish),
        })
      case 'cnc-oring-groove':
        return generateOringGroove({
          ...common,
          grooveMeanDiam: evalNum(ogMeanDiam),
          grooveWidth: evalNum(ogWidth),
          grooveDepth: evalNum(ogDepth),
          stepdown: evalNum(ogStepdown),
          centerX: evalNum(ogCx),
          centerY: evalNum(ogCy),
        })
      case 'cnc-rect-pocket':
        return generateRectPocket({
          ...common,
          pocketX: evalNum(rpX),
          pocketY: evalNum(rpY),
          centerX: evalNum(rpCx),
          centerY: evalNum(rpCy),
          totalDepth: evalNum(rpDepth),
          stepdown: evalNum(rpStepdown),
          stepoverPct: evalNum(rpStepover),
          finishStock: evalNum(rpFinish),
        })
      case 'cnc-boss':
        return generateCircularBoss({
          ...common,
          bossDiam: evalNum(bossDiam),
          centerX: evalNum(bossCx),
          centerY: evalNum(bossCy),
          totalDepth: evalNum(bossDepth),
          stepdown: evalNum(bossStepdown),
          finishStock: evalNum(bossFinish),
        })
    }
  }, [
    opId, sf, toolNumber, units, toolDiam, flutes, chipload, materialId, toolMatId,
    datum, stockX, stockY, settings,
    faceDepth, faceStepdown, faceStepover,
    drillPattern, drillCycle, drillCx, drillCy, drillBcd, drillCount, drillStartAng,
    drillCols, drillRows, drillSpaceX, drillSpaceY, drillDepth, drillPeckQ,
    cpDiam, cpCx, cpCy, cpDepth, cpStepdown, cpStepover, cpFinish,
    ogMeanDiam, ogWidth, ogDepth, ogStepdown, ogCx, ogCy,
    rpX, rpY, rpCx, rpCy, rpDepth, rpStepdown, rpStepover, rpFinish,
    bossDiam, bossCx, bossCy, bossDepth, bossStepdown, bossFinish,
  ])

  const fUnit = units === 'in' ? 'IPM' : 'mm/min'

  return (
    <main className="page-body">
      {/* Shared Tooling & Auto Speeds / Feeds */}
      <section className="panel form-grid">
        <div className="metric-tile-head">
          <span className="section-label">Material, Endmill &amp; Speeds/Feeds</span>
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

        <div className="cnc-grid-2">
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-mat">Work Material</label>
            <select
              id="cnc-mat"
              className="field-select"
              value={materialId}
              onChange={(e) => {
                const next = e.target.value as WorkMaterialId
                setMaterialId(next)
                applySuggestedChipload(next, toolDiam, units)
              }}
            >
              {WORK_MATERIALS.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-tool-mat">Endmill Material</label>
            <select
              id="cnc-tool-mat"
              className="field-select"
              value={toolMatId}
              onChange={(e) => setToolMatId(e.target.value as EndmillMaterialId)}
            >
              {ENDMILL_MATERIALS.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="cnc-grid-2">
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-tdiam">Tool Ø ({units})</label>
            <div className="input-with-paste">
              <input
                id="cnc-tdiam"
                type="text"
                className="field-input"
                value={toolDiamRaw}
                onChange={(e) => setToolDiamRaw(e.target.value)}
              />
              <PasteButton onPaste={setToolDiamRaw} onNotify={onNotify} ariaLabel="Paste tool diameter" />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-chip">
              <span>Chipload</span>
              <button
                type="button"
                className="inline-link-btn"
                onClick={() => applySuggestedChipload()}
              >
                auto
              </button>
            </label>
            <input
              id="cnc-chip"
              type="text"
              className="field-input"
              value={chiploadRaw}
              onChange={(e) => setChiploadRaw(e.target.value)}
            />
          </div>
        </div>

        <div className="cnc-grid-2">
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-flutes">Flutes (Cutters)</label>
            <input
              id="cnc-flutes"
              type="text"
              className="field-input"
              value={flutesRaw}
              onChange={(e) => setFlutesRaw(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-tnum">Tool # (T#)</label>
            <input
              id="cnc-tnum"
              type="text"
              className="field-input"
              value={toolNumRaw}
              onChange={(e) => setToolNumRaw(e.target.value)}
            />
          </div>
        </div>

        {sf && (
          <div className="cnc-sf-strip">
            <span>
              <strong>{sf.rpm}</strong> RPM{sf.rpmClamped ? ' (max)' : ''}
            </span>
            <span>
              <strong>{sf.feed}</strong> {fUnit}{sf.feedClamped ? ' (max)' : ''}
            </span>
            <span>
              Plunge <strong>{sf.plungeFeed}</strong>
            </span>
            <span>{sf.sfm} SFM</span>
          </div>
        )}
      </section>

      {/* Interactive Datum Picker, Stock Billet & Operation Parameters */}
      <section className="panel form-grid">
        <DatumPicker value={datum} onChange={setDatum} />

        <div className="cnc-grid-2">
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-stock-x">Stock X ({units})</label>
            <div className="input-with-paste">
              <input id="cnc-stock-x" type="text" className="field-input" value={stockXRaw} onChange={(e) => setStockXRaw(e.target.value)} />
              <PasteButton onPaste={setStockXRaw} onNotify={onNotify} ariaLabel="Paste stock X" />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="cnc-stock-y">Stock Y ({units})</label>
            <div className="input-with-paste">
              <input id="cnc-stock-y" type="text" className="field-input" value={stockYRaw} onChange={(e) => setStockYRaw(e.target.value)} />
              <PasteButton onPaste={setStockYRaw} onNotify={onNotify} ariaLabel="Paste stock Y" />
            </div>
          </div>
        </div>

        {/* 1. FACING */}
        {opId === 'cnc-facing' && (
          <div className="cnc-grid-3">
            <div className="field-group">
              <label className="field-label" htmlFor="f-d">Depth</label>
              <input id="f-d" type="text" className="field-input" value={faceDepth} onChange={(e) => setFaceDepth(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="f-sd">Stepdown</label>
              <input id="f-sd" type="text" className="field-input" value={faceStepdown} onChange={(e) => setFaceStepdown(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="f-so">Stepover %</label>
              <input id="f-so" type="text" className="field-input" value={faceStepover} onChange={(e) => setFaceStepover(e.target.value)} />
            </div>
          </div>
        )}

        {/* 2. DRILLING (Expanded G01 — Zero Rapids) */}
        {opId === 'cnc-drilling' && (
          <>
            <div className="ref-subbar">
              <div className="filter-pills">
                <button type="button" className={`pill-btn ${drillPattern === 'bcd' ? 'amber' : ''}`} onClick={() => setDrillPattern('bcd')}>
                  Bolt Circle
                </button>
                <button type="button" className={`pill-btn ${drillPattern === 'grid' ? 'amber' : ''}`} onClick={() => setDrillPattern('grid')}>
                  X/Y Grid
                </button>
              </div>
              <div className="filter-pills">
                <button type="button" className={`pill-btn ${drillCycle === 'G81' ? 'accent' : ''}`} onClick={() => setDrillCycle('G81')}>
                  Single Plunge
                </button>
                <button type="button" className={`pill-btn ${drillCycle === 'G83' ? 'accent' : ''}`} onClick={() => setDrillCycle('G83')}>
                  Peck Drill
                </button>
              </div>
            </div>

            {drillPattern === 'bcd' ? (
              <div className="cnc-grid-3">
                <div className="field-group">
                  <label className="field-label" htmlFor="d-bcd">BCD ({units})</label>
                  <input id="d-bcd" type="text" className="field-input" value={drillBcd} onChange={(e) => setDrillBcd(e.target.value)} />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="d-cnt">Holes</label>
                  <input id="d-cnt" type="text" className="field-input" value={drillCount} onChange={(e) => setDrillCount(e.target.value)} />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="d-ang">Start °</label>
                  <input id="d-ang" type="text" className="field-input" value={drillStartAng} onChange={(e) => setDrillStartAng(e.target.value)} />
                </div>
              </div>
            ) : (
              <div className="cnc-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="d-cols">Cols</label>
                  <input id="d-cols" type="text" className="field-input" value={drillCols} onChange={(e) => setDrillCols(e.target.value)} />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="d-rows">Rows</label>
                  <input id="d-rows" type="text" className="field-input" value={drillRows} onChange={(e) => setDrillRows(e.target.value)} />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="d-sx">Spacing ΔX</label>
                  <input id="d-sx" type="text" className="field-input" value={drillSpaceX} onChange={(e) => setDrillSpaceX(e.target.value)} />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="d-sy">Spacing ΔY</label>
                  <input id="d-sy" type="text" className="field-input" value={drillSpaceY} onChange={(e) => setDrillSpaceY(e.target.value)} />
                </div>
              </div>
            )}

            <div className="cnc-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="d-cx">Center Offset X</label>
                <input id="d-cx" type="text" className="field-input" value={drillCx} onChange={(e) => setDrillCx(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="d-cy">Center Offset Y</label>
                <input id="d-cy" type="text" className="field-input" value={drillCy} onChange={(e) => setDrillCy(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="d-dep">Depth ({units})</label>
                <input id="d-dep" type="text" className="field-input" value={drillDepth} onChange={(e) => setDrillDepth(e.target.value)} />
              </div>
              {drillCycle === 'G83' && (
                <div className="field-group">
                  <label className="field-label" htmlFor="d-q">Peck Q ({units})</label>
                  <input id="d-q" type="text" className="field-input" value={drillPeckQ} onChange={(e) => setDrillPeckQ(e.target.value)} />
                </div>
              )}
            </div>
          </>
        )}

        {/* 3. CIRCULAR POCKET / BORE */}
        {opId === 'cnc-circle-pocket' && (
          <>
            <div className="cnc-grid-3">
              <div className="field-group">
                <label className="field-label" htmlFor="cp-d">Bore Ø</label>
                <input id="cp-d" type="text" className="field-input" value={cpDiam} onChange={(e) => setCpDiam(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="cp-cx">Offset X</label>
                <input id="cp-cx" type="text" className="field-input" value={cpCx} onChange={(e) => setCpCx(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="cp-cy">Offset Y</label>
                <input id="cp-cy" type="text" className="field-input" value={cpCy} onChange={(e) => setCpCy(e.target.value)} />
              </div>
            </div>
            <div className="cnc-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="cp-dep">Depth ({units})</label>
                <input id="cp-dep" type="text" className="field-input" value={cpDepth} onChange={(e) => setCpDepth(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="cp-sd">Stepdown</label>
                <input id="cp-sd" type="text" className="field-input" value={cpStepdown} onChange={(e) => setCpStepdown(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="cp-so">Stepover %</label>
                <input id="cp-so" type="text" className="field-input" value={cpStepover} onChange={(e) => setCpStepover(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="cp-fin">Finish Stock</label>
                <input id="cp-fin" type="text" className="field-input" value={cpFinish} onChange={(e) => setCpFinish(e.target.value)} />
              </div>
            </div>
          </>
        )}

        {/* 4. O-RING FACE GROOVE */}
        {opId === 'cnc-oring-groove' && (
          <>
            <div className="field-group">
              <label className="field-label" htmlFor="og-preset">
                <span>Quick-Fill from AS568 O-Ring (Face Seal)</span>
              </label>
              <select
                id="og-preset"
                className="field-select mono"
                value={ogOringDash}
                onChange={(e) => applyAs568Preset(e.target.value)}
              >
                {AS568_ORINGS.filter((o) => o.common).map((o) => (
                  <option key={o.dash} value={o.dash}>
                    AS568 {o.dash} (ID {o.idIn}" × CS {o.csIn}")
                  </option>
                ))}
              </select>
            </div>
            <div className="cnc-grid-3">
              <div className="field-group">
                <label className="field-label" htmlFor="og-m">Mean Ø</label>
                <input id="og-m" type="text" className="field-input" value={ogMeanDiam} onChange={(e) => setOgMeanDiam(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="og-w">Width</label>
                <input id="og-w" type="text" className="field-input" value={ogWidth} onChange={(e) => setOgWidth(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="og-d">Depth</label>
                <input id="og-d" type="text" className="field-input" value={ogDepth} onChange={(e) => setOgDepth(e.target.value)} />
              </div>
            </div>
            <div className="cnc-grid-3">
              <div className="field-group">
                <label className="field-label" htmlFor="og-sd">Stepdown</label>
                <input id="og-sd" type="text" className="field-input" value={ogStepdown} onChange={(e) => setOgStepdown(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="og-cx">Offset X</label>
                <input id="og-cx" type="text" className="field-input" value={ogCx} onChange={(e) => setOgCx(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="og-cy">Offset Y</label>
                <input id="og-cy" type="text" className="field-input" value={ogCy} onChange={(e) => setOgCy(e.target.value)} />
              </div>
            </div>
          </>
        )}

        {/* 5. RECTANGULAR POCKET / LINEAR SLOT */}
        {opId === 'cnc-rect-pocket' && (
          <>
            <div className="cnc-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="rp-x">Pocket X ({units})</label>
                <input id="rp-x" type="text" className="field-input" value={rpX} onChange={(e) => setRpX(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="rp-y">Pocket Y ({units})</label>
                <input id="rp-y" type="text" className="field-input" value={rpY} onChange={(e) => setRpY(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="rp-cx">Offset X</label>
                <input id="rp-cx" type="text" className="field-input" value={rpCx} onChange={(e) => setRpCx(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="rp-cy">Offset Y</label>
                <input id="rp-cy" type="text" className="field-input" value={rpCy} onChange={(e) => setRpCy(e.target.value)} />
              </div>
            </div>
            <div className="cnc-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="rp-d">Depth ({units})</label>
                <input id="rp-d" type="text" className="field-input" value={rpDepth} onChange={(e) => setRpDepth(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="rp-sd">Stepdown</label>
                <input id="rp-sd" type="text" className="field-input" value={rpStepdown} onChange={(e) => setRpStepdown(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="rp-so">Stepover %</label>
                <input id="rp-so" type="text" className="field-input" value={rpStepover} onChange={(e) => setRpStepover(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="rp-fin">Finish Stock</label>
                <input id="rp-fin" type="text" className="field-input" value={rpFinish} onChange={(e) => setRpFinish(e.target.value)} />
              </div>
            </div>
          </>
        )}

        {/* 6. CIRCULAR BOSS / OD PROFILE */}
        {opId === 'cnc-boss' && (
          <>
            <div className="cnc-grid-3">
              <div className="field-group">
                <label className="field-label" htmlFor="bs-d">Boss OD</label>
                <input id="bs-d" type="text" className="field-input" value={bossDiam} onChange={(e) => setBossDiam(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="bs-cx">Offset X</label>
                <input id="bs-cx" type="text" className="field-input" value={bossCx} onChange={(e) => setBossCx(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="bs-cy">Offset Y</label>
                <input id="bs-cy" type="text" className="field-input" value={bossCy} onChange={(e) => setBossCy(e.target.value)} />
              </div>
            </div>
            <div className="cnc-grid-3">
              <div className="field-group">
                <label className="field-label" htmlFor="bs-dep">Depth</label>
                <input id="bs-dep" type="text" className="field-input" value={bossDepth} onChange={(e) => setBossDepth(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="bs-sd">Stepdown</label>
                <input id="bs-sd" type="text" className="field-input" value={bossStepdown} onChange={(e) => setBossStepdown(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="bs-fin">Finish</label>
                <input id="bs-fin" type="text" className="field-input" value={bossFinish} onChange={(e) => setBossFinish(e.target.value)} />
              </div>
            </div>
          </>
        )}
      </section>

      {program ? (
        <ToolpathPreview program={program} onNotify={onNotify} />
      ) : (
        <div className="panel" style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.88rem' }}>
          Enter positive Tool Ø, Flutes, Chipload, and Tool # to generate Haas VF-1 G-code.
        </div>
      )}
    </main>
  )
}
