import { centerFromDatum } from './generators'
import {
  computeBounds,
  estimateCycleMinutes,
  fmtCoord,
  fmtFeed,
  fmtToolCode,
  numberGcodeLines,
} from './haasPost'
import {
  computeSpeedsFeeds,
  ENDMILL_MATERIAL_MAP,
  WORK_MATERIAL_MAP,
  type EndmillMaterialId,
  type WorkMaterialId,
} from './speedsFeeds'
import type {
  CncUnits,
  DatumAnchor,
  GcodeProgramResult,
  MachineSettings,
  PartShape,
  ToolpathSegment,
} from './types'
import { DATUM_LABELS } from './types'

export type ComplexStepKind = 'drill' | 'peck' | 'counterbore'

export interface ComplexHoleStepInput {
  id: string
  kind: ComplexStepKind
  toolNumber: number
  toolDiam: number
  flutes: number
  toolMaterialId: EndmillMaterialId
  chipload: number
  depth: number
  peckQ: number
  boreDiam: number
  stepdown: number
  stepoverPct: number
  finishStock: number
}

export interface ComplexHoleInput {
  units: CncUnits
  workMaterialId: WorkMaterialId
  datum: DatumAnchor
  stockX: number
  stockY: number
  holeOffsetX: number
  holeOffsetY: number
  steps: ComplexHoleStepInput[]
  settings: MachineSettings
}

export interface CrossSectionStep {
  stepIndex: number
  toolNumber: number
  kind: ComplexStepKind
  diameter: number
  depth: number
}

export interface ComplexHoleResult extends GcodeProgramResult {
  crossSection: CrossSectionStep[]
  holeCenterX: number
  holeCenterY: number
}

function buildZPasses(totalDepth: number, stepdown: number): number[] {
  const depth = Math.abs(totalDepth)
  if (depth <= 1e-6) return []
  const sd = Math.max(stepdown, 1e-4)
  const n = Math.max(1, Math.ceil(depth / sd - 1e-6))
  const dz = depth / n
  return Array.from({ length: n }, (_, i) => -Number(((i + 1) * dz).toFixed(5)))
}

function sanitize(s: string): string {
  return s.toUpperCase().replace(/[()]/g, '')
}

export function generateComplexHole(input: ComplexHoleInput): ComplexHoleResult {
  const {
    units,
    workMaterialId,
    datum,
    stockX,
    stockY,
    holeOffsetX,
    holeOffsetY,
    steps,
    settings,
  } = input

  const warnings: string[] = []
  const errors: string[] = []
  const segs: ToolpathSegment[] = []
  const partShapes: PartShape[] = []
  const crossSection: CrossSectionStep[] = []

  const unitScale = units === 'in' ? 1 : 25.4
  const uLabel = units.toUpperCase()
  const fUnit = units === 'in' ? 'IPM' : 'MM/MIN'
  const safeZ = settings.safeZIn * unitScale
  const retractZ = settings.retractZIn * unitScale

  const clampedPosIpm = Math.min(Math.max(1, settings.positioningFeedIpm), Math.max(1, settings.maxFeedIpm))
  const posFeed = Number((units === 'in' ? clampedPosIpm : clampedPosIpm * 25.4).toFixed(2))
  const fPos = fmtFeed(posFeed, units)

  if (stockX <= 0 || stockY <= 0) {
    errors.push('Stock X and Y must be positive.')
  }
  if (!steps || steps.length === 0) {
    errors.push('Add at least one hole operation step.')
  }

  const { cx: stockCx, cy: stockCy } = centerFromDatum(
    datum,
    Math.max(stockX, 0),
    Math.max(stockY, 0),
  )
  const hx = stockCx + (Number.isFinite(holeOffsetX) ? holeOffsetX : 0)
  const hy = stockCy + (Number.isFinite(holeOffsetY) ? holeOffsetY : 0)

  if (stockX > 0 && stockY > 0) {
    partShapes.push({
      kind: 'stock_rect',
      xMin: stockCx - stockX / 2,
      yMin: stockCy - stockY / 2,
      width: stockX,
      height: stockY,
    })
  }

  const workMatName = WORK_MATERIAL_MAP[workMaterialId]?.name ?? workMaterialId
  const toolListMap = new Map<number, string>()
  const opSummaryComments: string[] = []
  const bodyLines: string[] = []

  let lastToolNum: number | null = null
  let lastRpm: number | null = null
  let firstRpm = 0
  let firstFeed = 0
  let firstPlunge = 0
  let maxToolDiam = 0.125
  let curX = 0
  let curY = 0
  let curZ = safeZ

  for (let i = 0; i < steps.length; i++) {
    const st = steps[i]
    const idx = i + 1
    const tNum = Math.round(st.toolNumber)
    const toolMatName = ENDMILL_MATERIAL_MAP[st.toolMaterialId]?.name ?? st.toolMaterialId

    if (!Number.isFinite(tNum) || tNum < 1) {
      errors.push(`Step ${idx}: Tool # must be ≥ 1.`)
      continue
    }
    if (!Number.isFinite(st.depth) || st.depth <= 0) {
      errors.push(`Step ${idx}: Depth must be > 0.`)
      continue
    }

    const sf = computeSpeedsFeeds({
      materialId: workMaterialId,
      toolMaterialId: st.toolMaterialId,
      toolDiam: st.toolDiam,
      flutes: st.flutes,
      chipload: st.chipload,
      units,
      settings,
    })
    if (!sf) {
      errors.push(`Step ${idx}: Enter valid Tool Ø, Flutes, and Chipload.`)
      continue
    }

    if (sf.rpmClamped) {
      warnings.push(`Step ${idx} (T${tNum}): RPM (${sf.rawRpm}) clamped to ${sf.rpm} RPM.`)
    }
    if (sf.feedClamped) {
      warnings.push(`Step ${idx} (T${tNum}): Feed (${sf.rawFeed} ${fUnit}) clamped to ${sf.feed} ${fUnit}.`)
    }

    if (st.kind === 'peck' && (!Number.isFinite(st.peckQ) || st.peckQ <= 0)) {
      errors.push(`Step ${idx}: Peck depth Q must be > 0.`)
      continue
    }
    if (st.kind === 'counterbore') {
      if (!Number.isFinite(st.boreDiam) || st.boreDiam <= st.toolDiam) {
        errors.push(`Step ${idx}: Counterbore Ø must be strictly larger than Tool Ø.`)
        continue
      }
      if (!Number.isFinite(st.stepdown) || st.stepdown <= 0 || !Number.isFinite(st.stepoverPct) || st.stepoverPct <= 0 || st.stepoverPct > 90) {
        errors.push(`Step ${idx}: Enter positive stepdown and stepover (1–90%).`)
        continue
      }
      if (!Number.isFinite(st.finishStock) || st.finishStock < 0) {
        errors.push(`Step ${idx}: Finish stock cannot be negative.`)
        continue
      }
    }

    if (firstRpm === 0) {
      firstRpm = sf.rpm
      firstFeed = sf.feed
      firstPlunge = sf.plungeFeed
    }
    maxToolDiam = Math.max(maxToolDiam, st.toolDiam)

    const featureDiam = st.kind === 'counterbore' ? st.boreDiam : st.toolDiam
    partShapes.push({ kind: 'feature_circle', cx: hx, cy: hy, radius: featureDiam / 2 })
    crossSection.push({
      stepIndex: idx,
      toolNumber: tNum,
      kind: st.kind,
      diameter: featureDiam,
      depth: st.depth,
    })

    const tCode = fmtToolCode(tNum)
    const toolDesc = `${st.toolDiam} ${uLabel} ${st.flutes}FL ${sanitize(toolMatName)}`
    const coolantOn = settings.coolant ? ' M08' : ''
    const coolantOff = settings.coolant ? ' M09' : ''

    if (!toolListMap.has(tNum)) {
      toolListMap.set(
        tNum,
        `(T${tCode} | DIA ${st.toolDiam} ${uLabel} | ${st.flutes} FLUTE | ${sanitize(toolMatName)})`,
      )
    }

    const kindLabel =
      st.kind === 'drill' ? 'DRILL' : st.kind === 'peck' ? 'PECK DRILL' : `COUNTERBORE DIA ${st.boreDiam} ${uLabel}`
    const stepDetail =
      st.kind === 'peck'
        ? `PECK Q ${st.peckQ} ${uLabel}`
        : st.kind === 'counterbore'
          ? `STEPOVER ${st.stepoverPct}% | STEPDOWN ${st.stepdown} ${uLabel} | FIN ${st.finishStock}`
          : 'SINGLE PLUNGE'

    opSummaryComments.push(
      `(OP ${idx}: T${tCode} ${kindLabel} | DEPTH ${st.depth} ${uLabel})`,
      `(  RPM ${sf.rpm} | FEED ${fmtFeed(sf.feed, units)} | PLUNGE ${fmtFeed(sf.plungeFeed, units)} | CHIP ${st.chipload} | ${stepDetail})`,
    )

    // Tool change block (known-good Haas VF-1 format, zero G00, no M01)
    if (lastToolNum === null) {
      bodyLines.push(
        `(--- STEP ${idx}: T${tCode} ${kindLabel} ---)`,
        `T${tCode} M06 (${toolDesc})`,
        `${settings.defaultWcs} G90 G94`,
        `S${sf.rpm} M03`,
        `G43 H${tCode} G01 Z${fmtCoord(safeZ, units)} F${fPos}${coolantOn}`,
      )
      lastToolNum = tNum
      lastRpm = sf.rpm
      curZ = safeZ
    } else if (lastToolNum !== tNum) {
      bodyLines.push(
        '',
        `(--- TOOL CHANGE TO STEP ${idx}: T${tCode} ${kindLabel} ---)`,
        `G01 Z${fmtCoord(safeZ, units)} F${fPos}${coolantOff}`,
        `G01 G90 G53 G49 H0 Z0. F${fPos} M05`,
        `T${tCode} M06 (${toolDesc})`,
        `${settings.defaultWcs} G90 G94`,
        `S${sf.rpm} M03`,
        `G43 H${tCode} G01 Z${fmtCoord(safeZ, units)} F${fPos}${coolantOn}`,
      )
      segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: safeZ })
      lastToolNum = tNum
      lastRpm = sf.rpm
      curZ = safeZ
    } else {
      bodyLines.push('', `(--- STEP ${idx}: T${tCode} ${kindLabel} ---)`)
      if (lastRpm !== sf.rpm) {
        bodyLines.push(`S${sf.rpm} M03`)
        lastRpm = sf.rpm
      }
    }

    const fCut = fmtFeed(sf.feed, units)
    const fPlunge = fmtFeed(sf.plungeFeed, units)

    if (st.kind === 'drill' || st.kind === 'peck') {
      bodyLines.push(`G01 X${fmtCoord(hx, units)} Y${fmtCoord(hy, units)} F${fPos}`)
      segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: hx, y2: hy, z2: curZ })
      curX = hx
      curY = hy

      bodyLines.push(`G01 Z${fmtCoord(retractZ, units)} F${fPos}`)
      segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: retractZ })
      curZ = retractZ

      if (st.kind === 'drill') {
        bodyLines.push(`G01 Z${fmtCoord(-st.depth, units)} F${fPlunge}`)
        segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: -st.depth })
        curZ = -st.depth
      } else {
        const pecks = buildZPasses(st.depth, st.peckQ)
        for (const pz of pecks) {
          bodyLines.push(`G01 Z${fmtCoord(pz, units)} F${fPlunge}`)
          segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: pz })
          bodyLines.push(`G01 Z${fmtCoord(retractZ, units)} F${fPos}`)
          segs.push({ type: 'position', x1: curX, y1: curY, z1: pz, x2: curX, y2: curY, z2: retractZ })
          curZ = retractZ
        }
      }

      bodyLines.push(`G01 Z${fmtCoord(safeZ, units)} F${fPos}`)
      segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: safeZ })
      curZ = safeZ
    } else {
      // Counterbore / Helical Bore
      const finishRadius = (st.boreDiam - st.toolDiam) / 2
      const roughMaxRadius = Math.max(0, finishRadius - st.finishStock)
      const stepR = Math.max(st.toolDiam * (st.stepoverPct / 100), 1e-4)
      const zLevels = buildZPasses(st.depth, st.stepdown)
      const rampR = Math.min(roughMaxRadius, st.toolDiam * 0.35)

      const startX = hx + rampR
      bodyLines.push(`G01 X${fmtCoord(startX, units)} Y${fmtCoord(hy, units)} F${fPos}`)
      segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: startX, y2: hy, z2: curZ })
      curX = startX
      curY = hy

      bodyLines.push(`G01 Z${fmtCoord(retractZ, units)} F${fPos}`)
      segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: retractZ })
      curZ = retractZ

      for (const z of zLevels) {
        if (rampR > 1e-4) {
          bodyLines.push(`G03 X${fmtCoord(hx + rampR, units)} Y${fmtCoord(hy, units)} Z${fmtCoord(z, units)} I${fmtCoord(-rampR, units)} J0.0000 F${fPlunge}`)
          segs.push({ type: 'arc_ccw', x1: curX, y1: curY, z1: curZ, x2: hx + rampR, y2: hy, z2: z, cx: hx, cy: hy })
          curX = hx + rampR
          curY = hy
          curZ = z
        } else {
          bodyLines.push(`G01 Z${fmtCoord(z, units)} F${fPlunge}`)
          segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: z })
          curZ = z
        }

        const radii: number[] = []
        let r = rampR > 1e-4 ? rampR : Math.min(stepR, roughMaxRadius)
        while (r < roughMaxRadius - 1e-5) {
          radii.push(r)
          r = Math.min(r + stepR, roughMaxRadius)
        }
        if (roughMaxRadius > 1e-5) radii.push(roughMaxRadius)

        for (const rad of radii) {
          const px = hx + rad
          if (Math.abs(px - curX) > 1e-5) {
            bodyLines.push(`G01 X${fmtCoord(px, units)} Y${fmtCoord(hy, units)} F${fCut}`)
            segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: px, y2: hy, z2: curZ })
            curX = px
            curY = hy
          }
          bodyLines.push(`G03 X${fmtCoord(px, units)} Y${fmtCoord(hy, units)} I${fmtCoord(-rad, units)} J0.0000 F${fCut}`)
          segs.push({ type: 'arc_ccw', x1: px, y1: hy, z1: curZ, x2: px, y2: hy, z2: curZ, cx: hx, cy: hy })
        }

        bodyLines.push(`G01 X${fmtCoord(hx + rampR, units)} Y${fmtCoord(hy, units)} F${fCut}`)
        segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: hx + rampR, y2: hy, z2: curZ })
        curX = hx + rampR
        curY = hy
      }

      if (st.finishStock > 1e-5 && finishRadius > 1e-5) {
        bodyLines.push('(FINISH WALL PASS)')
        const px = hx + finishRadius
        bodyLines.push(`G01 X${fmtCoord(px, units)} Y${fmtCoord(hy, units)} F${fCut}`)
        segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: px, y2: hy, z2: curZ })
        bodyLines.push(`G03 X${fmtCoord(px, units)} Y${fmtCoord(hy, units)} I${fmtCoord(-finishRadius, units)} J0.0000 F${fCut}`)
        segs.push({ type: 'arc_ccw', x1: px, y1: hy, z1: curZ, x2: px, y2: hy, z2: curZ, cx: hx, cy: hy })
        bodyLines.push(`G01 X${fmtCoord(hx, units)} Y${fmtCoord(hy, units)} F${fCut}`)
        segs.push({ type: 'feed', x1: px, y1: hy, z1: curZ, x2: hx, y2: hy, z2: curZ })
        curX = hx
        curY = hy
      }

      bodyLines.push(`G01 Z${fmtCoord(safeZ, units)} F${fPos}`)
      segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: safeZ })
      curZ = safeZ
    }
  }

  // Enforce machine travel limits on generated toolpath segments
  const bounds = computeBounds(segs, partShapes)
  const segBounds = computeBounds(segs, [])
  const maxX = settings.maxTravelXIn * unitScale
  const maxY = settings.maxTravelYIn * unitScale
  const maxZ = settings.maxTravelZIn * unitScale

  if (segBounds.maxX - segBounds.minX > maxX + 1e-4) {
    errors.push(`X travel (${(segBounds.maxX - segBounds.minX).toFixed(2)} ${units}) exceeds limit (${maxX.toFixed(1)} ${units}).`)
  }
  if (segBounds.maxY - segBounds.minY > maxY + 1e-4) {
    errors.push(`Y travel (${(segBounds.maxY - segBounds.minY).toFixed(2)} ${units}) exceeds limit (${maxY.toFixed(1)} ${units}).`)
  }
  if (segBounds.maxZ - segBounds.minZ > maxZ + 1e-4) {
    errors.push(`Z travel (${(segBounds.maxZ - segBounds.minZ).toFixed(2)} ${units}) exceeds limit (${maxZ.toFixed(1)} ${units}).`)
  }

  const progNum = Math.max(1, Math.min(99999, Math.round(settings.programNumber)))
  const oNum = `O${String(progNum).padStart(5, '0')}`
  const unitCode = units === 'in' ? 'G20' : 'G21'
  const coolantOff = settings.coolant ? ' M09' : ''

  const rawLines: string[] = [
    '%',
    `${oNum} (COMPLEX STEPPED HOLE - ${steps.length} OPS)`,
    '(========================================)',
    '(GENERATED BY BENCHCALC - HAAS VF-1 ISO)',
    '(ZERO G00 RAPIDS - ALL CONTROLLED G01 MOVES)',
    '(--- TOOL LIST ---)',
    ...Array.from(toolListMap.values()),
    '(--- DATUM & PART ---)',
    `(WCS: ${settings.defaultWcs} | DATUM: ${sanitize(DATUM_LABELS[datum])} | Z0: TOP OF STOCK)`,
    `(STOCK: ${stockX} X ${stockY} ${uLabel} | MATERIAL: ${sanitize(workMatName)})`,
    `(HOLE CENTER: X${fmtCoord(hx, units)} Y${fmtCoord(hy, units)} ${uLabel} | POS FEED: ${fPos} ${fUnit})`,
    '(--- OPERATION SUMMARY ---)',
    ...opSummaryComments,
    '(========================================)',
    `${unitCode} G17 G40 G80 G90`,
    `G01 G90 G53 G49 H0 Z0. F${fPos} M05`,
    '',
    ...bodyLines,
    '',
    `G01 Z${fmtCoord(safeZ, units)} F${fPos}${coolantOff}`,
    `G01 G90 G53 G49 H0 Z0. F${fPos} M05`,
    `G01 ${settings.defaultWcs} X0. Y0. F${fPos}`,
    'M30',
    '%',
  ]

  const lines = numberGcodeLines(rawLines)

  return {
    code: lines.join('\r\n'),
    filename: `${oNum}_CHOLE.NC`,
    units,
    toolDiam: maxToolDiam,
    segments: segs,
    partShapes,
    bounds,
    warnings,
    errors,
    estimatedMinutes: estimateCycleMinutes(segs, firstFeed || 10, posFeed),
    effectiveRpm: firstRpm,
    effectiveFeed: firstFeed,
    effectivePlunge: firstPlunge,
    effectivePositionFeed: posFeed,
    crossSection,
    holeCenterX: hx,
    holeCenterY: hy,
  }
}
