import { buildHaasProgram, fmtCoord, fmtFeed, type HaasHeaderMeta } from './haasPost'
import type { SpeedsFeedsOutput } from './speedsFeeds'
import type {
  CncUnits,
  DatumAnchor,
  GcodeProgramResult,
  MachineSettings,
  PartShape,
  ToolpathSegment,
} from './types'

export interface CommonOpParams {
  units: CncUnits
  toolNumber: number
  toolDiam: number
  flutes: number
  chipload: number
  workMaterialName: string
  toolMaterialName: string
  datum: DatumAnchor
  stockX: number
  stockY: number
  sf: SpeedsFeedsOutput
  settings: MachineSettings
}

/**
 * Returns stock center (cx, cy) relative to the selected mill datum anchor:
 * Back = +Y, Front = -Y, Left = -X, Right = +X.
 */
export function centerFromDatum(
  datum: DatumAnchor,
  stockX: number,
  stockY: number,
): { cx: number; cy: number } {
  switch (datum) {
    case 'C':
      return { cx: 0, cy: 0 }
    case 'BL': // Back-Left (Xmin, Ymax) -> center is (+X/2, -Y/2)
      return { cx: stockX / 2, cy: -stockY / 2 }
    case 'BR': // Back-Right (Xmax, Ymax) -> center is (-X/2, -Y/2)
      return { cx: -stockX / 2, cy: -stockY / 2 }
    case 'FL': // Front-Left (Xmin, Ymin) -> center is (+X/2, +Y/2)
      return { cx: stockX / 2, cy: stockY / 2 }
    case 'FR': // Front-Right (Xmax, Ymin) -> center is (-X/2, +Y/2)
      return { cx: -stockX / 2, cy: stockY / 2 }
  }
}

function stockShape(datum: DatumAnchor, stockX: number, stockY: number): PartShape {
  const { cx, cy } = centerFromDatum(datum, stockX, stockY)
  return {
    kind: 'stock_rect',
    xMin: cx - stockX / 2,
    yMin: cy - stockY / 2,
    width: stockX,
    height: stockY,
  }
}

function buildZPasses(totalDepth: number, stepdown: number): number[] {
  const depth = Math.abs(totalDepth)
  if (depth <= 1e-6) return []
  const sd = Math.max(stepdown, 1e-4)
  const n = Math.max(1, Math.ceil(depth / sd - 1e-6))
  const dz = depth / n
  return Array.from({ length: n }, (_, i) => -Number(((i + 1) * dz).toFixed(5)))
}

function getPositionFeed(settings: MachineSettings, units: CncUnits): number {
  const clampedIpm = Math.min(Math.max(1, settings.positioningFeedIpm), Math.max(1, settings.maxFeedIpm))
  return Number((units === 'in' ? clampedIpm : clampedIpm * 25.4).toFixed(2))
}

function collectSfWarnings(sf: SpeedsFeedsOutput, units: CncUnits): string[] {
  const warnings: string[] = []
  if (sf.rpmClamped) {
    warnings.push(`Calculated RPM (${sf.rawRpm}) clamped to machine max (${sf.rpm} RPM).`)
  }
  if (sf.feedClamped) {
    const fUnit = units === 'in' ? 'IPM' : 'mm/min'
    warnings.push(`Calculated feed (${sf.rawFeed} ${fUnit}) clamped to max (${sf.feed} ${fUnit}).`)
  }
  return warnings
}

function getPlanes(settings: MachineSettings, units: CncUnits) {
  const s = units === 'in' ? 1 : 25.4
  return {
    safeZ: settings.safeZIn * s,
    retractZ: settings.retractZIn * s,
  }
}

function makeMeta(
  p: CommonOpParams,
  operationName: string,
  featureSummary: string,
  stepoverNote: string,
  stepdownNote: string,
): HaasHeaderMeta {
  return {
    operationName,
    workMaterialName: p.workMaterialName,
    toolDiam: p.toolDiam,
    flutes: p.flutes,
    toolMaterialName: p.toolMaterialName,
    chipload: p.chipload,
    datum: p.datum,
    stockX: p.stockX,
    stockY: p.stockY,
    featureSummary,
    stepoverNote,
    stepdownNote,
  }
}

/* -------------------------------------------------------------------------- */
/* 1. FACING (Zero G00 Rapids)                                                */
/* -------------------------------------------------------------------------- */
export interface FacingParams extends CommonOpParams {
  totalDepth: number
  stepdown: number
  stepoverPct: number
}

export function generateFacing(p: FacingParams): GcodeProgramResult {
  const warnings = collectSfWarnings(p.sf, p.units)
  const errors: string[] = []
  const lines: string[] = []
  const segs: ToolpathSegment[] = []
  const posFeed = getPositionFeed(p.settings, p.units)
  const fPos = fmtFeed(posFeed, p.units)

  if (p.stockX <= 0 || p.stockY <= 0 || p.totalDepth <= 0 || p.stepdown <= 0 || p.stepoverPct <= 0 || p.stepoverPct > 100) {
    errors.push('Enter positive stock dimensions, depth, stepdown, and stepover (1–100%).')
  }

  const shapes: PartShape[] = p.stockX > 0 && p.stockY > 0 ? [stockShape(p.datum, p.stockX, p.stockY)] : []
  const { safeZ, retractZ } = getPlanes(p.settings, p.units)
  const { cx, cy } = centerFromDatum(p.datum, p.stockX, p.stockY)
  const xMin = cx - p.stockX / 2
  const xMax = cx + p.stockX / 2
  const yMin = cy - p.stockY / 2
  const yMax = cy + p.stockY / 2

  const r = p.toolDiam / 2
  const overhang = r + p.toolDiam * 0.15
  const xStart = xMin - overhang
  const xEnd = xMax + overhang
  const stepY = Math.max(p.toolDiam * (p.stepoverPct / 100), 1e-4)

  const yPasses: number[] = []
  let y = yMax - r * 0.7
  if (p.stockY <= p.toolDiam) {
    yPasses.push(cy)
  } else {
    while (y > yMin + r * 0.3) {
      yPasses.push(y)
      y -= stepY
    }
    yPasses.push(yMin + r * 0.3)
  }

  const zLevels = buildZPasses(p.totalDepth, p.stepdown)
  const fCut = fmtFeed(p.sf.feed, p.units)
  const fPlunge = fmtFeed(p.sf.plungeFeed, p.units)

  let curX = 0
  let curY = 0
  let curZ = safeZ

  if (errors.length === 0) {
    lines.push(`(FACING ${p.stockX} X ${p.stockY} ${p.units.toUpperCase()}, DEPTH ${p.totalDepth})`)
    for (const z of zLevels) {
      lines.push(`(Z PASS ${fmtCoord(z, p.units)})`)
      let leftToRight = true
      const firstX = xStart
      const firstY = yPasses[0]

      lines.push(`G01 X${fmtCoord(firstX, p.units)} Y${fmtCoord(firstY, p.units)} F${fPos}`)
      segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: firstX, y2: firstY, z2: curZ })
      curX = firstX
      curY = firstY

      lines.push(`G01 Z${fmtCoord(retractZ, p.units)} F${fPos}`)
      segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: retractZ })
      curZ = retractZ

      lines.push(`G01 Z${fmtCoord(z, p.units)} F${fPlunge}`)
      segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: z })
      curZ = z

      for (let i = 0; i < yPasses.length; i++) {
        const yPos = yPasses[i]
        if (i > 0) {
          lines.push(`G01 Y${fmtCoord(yPos, p.units)} F${fCut}`)
          segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: curX, y2: yPos, z2: curZ })
          curY = yPos
        }
        const targetX = leftToRight ? xEnd : xStart
        lines.push(`G01 X${fmtCoord(targetX, p.units)} F${fCut}`)
        segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: targetX, y2: curY, z2: curZ })
        curX = targetX
        leftToRight = !leftToRight
      }

      lines.push(`G01 Z${fmtCoord(safeZ, p.units)} F${fPos}`)
      segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: safeZ })
      curZ = safeZ
    }
  }

  return buildHaasProgram({
    opTag: 'FACE',
    titleComment: 'FACING OP',
    units: p.units,
    toolNumber: p.toolNumber,
    rpm: p.sf.rpm,
    feed: p.sf.feed,
    plungeFeed: p.sf.plungeFeed,
    positionFeed: posFeed,
    settings: p.settings,
    meta: makeMeta(
      p,
      'Rectangular Facing',
      `Face ${p.stockX} x ${p.stockY} ${p.units}, Depth ${p.totalDepth} ${p.units}`,
      `Stepover ${p.stepoverPct}%`,
      `Stepdown ${p.stepdown} ${p.units}`,
    ),
    bodyLines: lines,
    segments: segs,
    partShapes: shapes,
    warnings,
    errors,
  })
}

/* -------------------------------------------------------------------------- */
/* 2. BOLT CIRCLE / HOLE PATTERN DRILLING (Expanded G01 — Zero G00 Rapids!)   */
/* -------------------------------------------------------------------------- */
export interface DrillingParams extends CommonOpParams {
  pattern: 'bcd' | 'grid'
  cycle: 'G81' | 'G83'
  centerX: number
  centerY: number
  bcdDiam: number
  holeCount: number
  startAngleDeg: number
  gridCols: number
  gridRows: number
  gridSpaceX: number
  gridSpaceY: number
  depth: number
  peckQ: number
}

export function generateDrilling(p: DrillingParams): GcodeProgramResult {
  const warnings = collectSfWarnings(p.sf, p.units)
  const errors: string[] = []
  const lines: string[] = []
  const segs: ToolpathSegment[] = []
  const posFeed = getPositionFeed(p.settings, p.units)
  const fPos = fmtFeed(posFeed, p.units)

  if (p.stockX <= 0 || p.stockY <= 0) errors.push('Stock X and Y must be positive.')
  if (p.depth <= 0) errors.push('Hole depth must be greater than 0.')
  if (p.cycle === 'G83' && p.peckQ <= 0) errors.push('Peck depth (Q) must be greater than 0 for peck drilling.')

  const shapes: PartShape[] = p.stockX > 0 && p.stockY > 0 ? [stockShape(p.datum, p.stockX, p.stockY)] : []
  const { cx: stockCx, cy: stockCy } = centerFromDatum(p.datum, p.stockX, p.stockY)
  const featCx = stockCx + p.centerX
  const featCy = stockCy + p.centerY

  const holes: { x: number; y: number }[] = []
  if (p.pattern === 'bcd') {
    if (p.bcdDiam <= 0 || p.holeCount < 1) {
      errors.push('Bolt circle diameter and hole count must be positive.')
    } else {
      const r = p.bcdDiam / 2
      shapes.push({ kind: 'feature_circle', cx: featCx, cy: featCy, radius: r })
      const n = Math.round(p.holeCount)
      for (let i = 0; i < n; i++) {
        const ang = ((p.startAngleDeg + (360 * i) / n) * Math.PI) / 180
        holes.push({ x: featCx + r * Math.cos(ang), y: featCy + r * Math.sin(ang) })
      }
    }
  } else {
    const cols = Math.round(p.gridCols)
    const rows = Math.round(p.gridRows)
    if (cols < 1 || rows < 1) {
      errors.push('Grid rows and columns must be at least 1.')
    } else {
      const spanX = (cols - 1) * p.gridSpaceX
      const spanY = (rows - 1) * p.gridSpaceY
      const x0 = featCx - spanX / 2
      const y0 = featCy - spanY / 2
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          holes.push({ x: x0 + c * p.gridSpaceX, y: y0 + r * p.gridSpaceY })
        }
      }
    }
  }

  const { safeZ, retractZ } = getPlanes(p.settings, p.units)
  const fPlunge = fmtFeed(p.sf.plungeFeed, p.units)

  if (errors.length === 0 && holes.length > 0) {
    lines.push(
      `(${p.pattern === 'bcd' ? 'BOLT CIRCLE' : 'HOLE GRID'} ${p.cycle === 'G83' ? 'PECK DRILL' : 'DRILL'} - EXPANDED G01, ${holes.length} HOLES)`,
    )
    let curX = 0
    let curY = 0
    let curZ = safeZ

    for (let i = 0; i < holes.length; i++) {
      const h = holes[i]
      lines.push(`(HOLE ${i + 1} OF ${holes.length})`)
      lines.push(`G01 X${fmtCoord(h.x, p.units)} Y${fmtCoord(h.y, p.units)} F${fPos}`)
      segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: h.x, y2: h.y, z2: curZ })
      curX = h.x
      curY = h.y

      lines.push(`G01 Z${fmtCoord(retractZ, p.units)} F${fPos}`)
      segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: retractZ })
      curZ = retractZ

      if (p.cycle === 'G81') {
        lines.push(`G01 Z${fmtCoord(-p.depth, p.units)} F${fPlunge}`)
        segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: -p.depth })
        curZ = -p.depth
      } else {
        const pecks = buildZPasses(p.depth, p.peckQ)
        for (const pz of pecks) {
          lines.push(`G01 Z${fmtCoord(pz, p.units)} F${fPlunge}`)
          segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: pz })
          lines.push(`G01 Z${fmtCoord(retractZ, p.units)} F${fPos}`)
          segs.push({ type: 'position', x1: curX, y1: curY, z1: pz, x2: curX, y2: curY, z2: retractZ })
          curZ = retractZ
        }
      }

      lines.push(`G01 Z${fmtCoord(safeZ, p.units)} F${fPos}`)
      segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: safeZ })
      curZ = safeZ
    }
  }

  return buildHaasProgram({
    opTag: p.pattern === 'bcd' ? 'BCD' : 'DRILL',
    titleComment: `${p.pattern === 'bcd' ? 'BOLT CIRCLE' : 'GRID'} DRILL`,
    units: p.units,
    toolNumber: p.toolNumber,
    rpm: p.sf.rpm,
    feed: p.sf.feed,
    plungeFeed: p.sf.plungeFeed,
    positionFeed: posFeed,
    settings: p.settings,
    meta: makeMeta(
      p,
      p.pattern === 'bcd' ? `Bolt Circle ${p.cycle === 'G83' ? 'Peck Drill' : 'Drill'}` : `Grid ${p.cycle === 'G83' ? 'Peck Drill' : 'Drill'}`,
      p.pattern === 'bcd'
        ? `${Math.round(p.holeCount)} holes on ${p.bcdDiam} ${p.units} BCD, Depth ${p.depth} ${p.units}`
        : `${Math.round(p.gridCols)}x${Math.round(p.gridRows)} grid, Depth ${p.depth} ${p.units}`,
      'Stepover N/A',
      p.cycle === 'G83' ? `Peck Q ${p.peckQ} ${p.units}` : `Single plunge ${p.depth} ${p.units}`,
    ),
    bodyLines: lines,
    segments: segs,
    partShapes: shapes,
    warnings,
    errors,
  })
}

/* -------------------------------------------------------------------------- */
/* 3. CIRCULAR POCKET / BORE (Zero G00 Rapids)                                */
/* -------------------------------------------------------------------------- */
export interface CircularPocketParams extends CommonOpParams {
  pocketDiam: number
  centerX: number
  centerY: number
  totalDepth: number
  stepdown: number
  stepoverPct: number
  finishStock: number
}

export function generateCircularPocket(p: CircularPocketParams): GcodeProgramResult {
  const warnings = collectSfWarnings(p.sf, p.units)
  const errors: string[] = []
  const lines: string[] = []
  const segs: ToolpathSegment[] = []
  const posFeed = getPositionFeed(p.settings, p.units)
  const fPos = fmtFeed(posFeed, p.units)

  if (p.stockX <= 0 || p.stockY <= 0) errors.push('Stock X and Y must be positive.')
  if (p.pocketDiam <= p.toolDiam) {
    errors.push('Pocket diameter must be strictly larger than endmill diameter.')
  }
  if (p.totalDepth <= 0 || p.stepdown <= 0 || p.stepoverPct <= 0 || p.stepoverPct > 90) {
    errors.push('Enter positive depth, stepdown, and stepover (1–90%).')
  }
  if (p.finishStock < 0) errors.push('Finish stock cannot be negative.')

  const { safeZ, retractZ } = getPlanes(p.settings, p.units)
  const { cx: dx, cy: dy } = centerFromDatum(p.datum, p.stockX, p.stockY)
  const cx = dx + p.centerX
  const cy = dy + p.centerY

  const shapes: PartShape[] = []
  if (p.stockX > 0 && p.stockY > 0) shapes.push(stockShape(p.datum, p.stockX, p.stockY))
  if (p.pocketDiam > 0) shapes.push({ kind: 'feature_circle', cx, cy, radius: p.pocketDiam / 2 })

  const finishRadius = (p.pocketDiam - p.toolDiam) / 2
  const roughMaxRadius = Math.max(0, finishRadius - p.finishStock)
  const stepR = Math.max(p.toolDiam * (p.stepoverPct / 100), 1e-4)
  const zLevels = buildZPasses(p.totalDepth, p.stepdown)

  const fCut = fmtFeed(p.sf.feed, p.units)
  const fPlunge = fmtFeed(p.sf.plungeFeed, p.units)

  if (errors.length === 0) {
    lines.push(`(CIRCULAR POCKET DIA ${p.pocketDiam}, DEPTH ${p.totalDepth})`)
    const rampR = Math.min(roughMaxRadius, p.toolDiam * 0.35)

    let curX = 0
    let curY = 0
    let curZ = safeZ

    const startX = cx + rampR
    lines.push(`G01 X${fmtCoord(startX, p.units)} Y${fmtCoord(cy, p.units)} F${fPos}`)
    segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: startX, y2: cy, z2: curZ })
    curX = startX
    curY = cy

    lines.push(`G01 Z${fmtCoord(retractZ, p.units)} F${fPos}`)
    segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: retractZ })
    curZ = retractZ

    for (const z of zLevels) {
      lines.push(`(Z LEVEL ${fmtCoord(z, p.units)})`)
      if (rampR > 1e-4) {
        lines.push(`G03 X${fmtCoord(cx + rampR, p.units)} Y${fmtCoord(cy, p.units)} Z${fmtCoord(z, p.units)} I${fmtCoord(-rampR, p.units)} J0.0000 F${fPlunge}`)
        segs.push({ type: 'arc_ccw', x1: curX, y1: curY, z1: curZ, x2: cx + rampR, y2: cy, z2: z, cx, cy })
        curX = cx + rampR
        curY = cy
        curZ = z
      } else {
        lines.push(`G01 Z${fmtCoord(z, p.units)} F${fPlunge}`)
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
        const px = cx + rad
        if (Math.abs(px - curX) > 1e-5) {
          lines.push(`G01 X${fmtCoord(px, p.units)} Y${fmtCoord(cy, p.units)} F${fCut}`)
          segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: px, y2: cy, z2: curZ })
          curX = px
          curY = cy
        }
        lines.push(`G03 X${fmtCoord(px, p.units)} Y${fmtCoord(cy, p.units)} I${fmtCoord(-rad, p.units)} J0.0000 F${fCut}`)
        segs.push({ type: 'arc_ccw', x1: px, y1: cy, z1: curZ, x2: px, y2: cy, z2: curZ, cx, cy })
      }

      lines.push(`G01 X${fmtCoord(cx + rampR, p.units)} Y${fmtCoord(cy, p.units)} F${fCut}`)
      segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: cx + rampR, y2: cy, z2: curZ })
      curX = cx + rampR
      curY = cy
    }

    if (p.finishStock > 1e-5 && finishRadius > 1e-5) {
      lines.push('(FINISH WALL PASS)')
      const px = cx + finishRadius
      lines.push(`G01 X${fmtCoord(px, p.units)} Y${fmtCoord(cy, p.units)} F${fCut}`)
      segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: px, y2: cy, z2: curZ })
      lines.push(`G03 X${fmtCoord(px, p.units)} Y${fmtCoord(cy, p.units)} I${fmtCoord(-finishRadius, p.units)} J0.0000 F${fCut}`)
      segs.push({ type: 'arc_ccw', x1: px, y1: cy, z1: curZ, x2: px, y2: cy, z2: curZ, cx, cy })
      lines.push(`G01 X${fmtCoord(cx, p.units)} Y${fmtCoord(cy, p.units)} F${fCut}`)
      segs.push({ type: 'feed', x1: px, y1: cy, z1: curZ, x2: cx, y2: cy, z2: curZ })
      curX = cx
      curY = cy
    }

    lines.push(`G01 Z${fmtCoord(safeZ, p.units)} F${fPos}`)
    segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: safeZ })
  }

  return buildHaasProgram({
    opTag: 'BORE',
    titleComment: 'CIRCULAR POCKET',
    units: p.units,
    toolNumber: p.toolNumber,
    rpm: p.sf.rpm,
    feed: p.sf.feed,
    plungeFeed: p.sf.plungeFeed,
    positionFeed: posFeed,
    settings: p.settings,
    meta: makeMeta(
      p,
      'Circular Pocket / Bore',
      `Bore Dia ${p.pocketDiam} ${p.units}, Depth ${p.totalDepth} ${p.units}, Finish ${p.finishStock} ${p.units}`,
      `Stepover ${p.stepoverPct}%`,
      `Stepdown ${p.stepdown} ${p.units}`,
    ),
    bodyLines: lines,
    segments: segs,
    partShapes: shapes,
    warnings,
    errors,
  })
}

/* -------------------------------------------------------------------------- */
/* 4. O-RING FACE GROOVE (Zero G00 Rapids)                                    */
/* -------------------------------------------------------------------------- */
export interface OringGrooveParams extends CommonOpParams {
  grooveMeanDiam: number
  grooveWidth: number
  grooveDepth: number
  stepdown: number
  centerX: number
  centerY: number
}

export function generateOringGroove(p: OringGrooveParams): GcodeProgramResult {
  const warnings = collectSfWarnings(p.sf, p.units)
  const errors: string[] = []
  const lines: string[] = []
  const segs: ToolpathSegment[] = []
  const posFeed = getPositionFeed(p.settings, p.units)
  const fPos = fmtFeed(posFeed, p.units)

  if (p.stockX <= 0 || p.stockY <= 0) errors.push('Stock X and Y must be positive.')
  if (p.grooveWidth < p.toolDiam - 1e-5) {
    errors.push('Endmill diameter must be ≤ O-ring groove width.')
  }
  if (p.grooveMeanDiam <= p.grooveWidth || p.grooveDepth <= 0 || p.stepdown <= 0) {
    errors.push('Enter positive groove mean diameter (> width), depth, and stepdown.')
  }

  const { safeZ, retractZ } = getPlanes(p.settings, p.units)
  const { cx: dx, cy: dy } = centerFromDatum(p.datum, p.stockX, p.stockY)
  const cx = dx + p.centerX
  const cy = dy + p.centerY

  const shapes: PartShape[] = []
  if (p.stockX > 0 && p.stockY > 0) shapes.push(stockShape(p.datum, p.stockX, p.stockY))
  if (p.grooveMeanDiam > p.grooveWidth) {
    shapes.push({ kind: 'feature_circle', cx, cy, radius: (p.grooveMeanDiam + p.grooveWidth) / 2 })
    shapes.push({ kind: 'feature_circle', cx, cy, radius: (p.grooveMeanDiam - p.grooveWidth) / 2 })
  }

  const meanR = p.grooveMeanDiam / 2
  const halfExtra = Math.max(0, (p.grooveWidth - p.toolDiam) / 2)
  const rInner = meanR - halfExtra
  const rOuter = meanR + halfExtra

  const zLevels = buildZPasses(p.grooveDepth, p.stepdown)
  const fCut = fmtFeed(p.sf.feed, p.units)
  const fPlunge = fmtFeed(p.sf.plungeFeed, p.units)

  if (errors.length === 0) {
    lines.push(`(O-RING GROOVE MEAN DIA ${p.grooveMeanDiam}, W ${p.grooveWidth}, D ${p.grooveDepth})`)
    let curX = 0
    let curY = 0
    let curZ = safeZ

    const startX = cx + meanR
    lines.push(`G01 X${fmtCoord(startX, p.units)} Y${fmtCoord(cy, p.units)} F${fPos}`)
    segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: startX, y2: cy, z2: curZ })
    curX = startX
    curY = cy

    lines.push(`G01 Z${fmtCoord(retractZ, p.units)} F${fPos}`)
    segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: retractZ })
    curZ = retractZ

    for (const z of zLevels) {
      lines.push(`(Z PASS ${fmtCoord(z, p.units)})`)
      lines.push(`G03 X${fmtCoord(cx + meanR, p.units)} Y${fmtCoord(cy, p.units)} Z${fmtCoord(z, p.units)} I${fmtCoord(-meanR, p.units)} J0.0000 F${fPlunge}`)
      segs.push({ type: 'arc_ccw', x1: curX, y1: curY, z1: curZ, x2: cx + meanR, y2: cy, z2: z, cx, cy })
      curX = cx + meanR
      curY = cy
      curZ = z

      lines.push(`G03 X${fmtCoord(cx + meanR, p.units)} Y${fmtCoord(cy, p.units)} I${fmtCoord(-meanR, p.units)} J0.0000 F${fCut}`)
      segs.push({ type: 'arc_ccw', x1: curX, y1: curY, z1: curZ, x2: cx + meanR, y2: cy, z2: curZ, cx, cy })

      if (halfExtra > 1e-4) {
        lines.push(`G01 X${fmtCoord(cx + rOuter, p.units)} Y${fmtCoord(cy, p.units)} F${fCut}`)
        segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: cx + rOuter, y2: cy, z2: curZ })
        lines.push(`G03 X${fmtCoord(cx + rOuter, p.units)} Y${fmtCoord(cy, p.units)} I${fmtCoord(-rOuter, p.units)} J0.0000 F${fCut}`)
        segs.push({ type: 'arc_ccw', x1: cx + rOuter, y1: cy, z1: curZ, x2: cx + rOuter, y2: cy, z2: curZ, cx, cy })

        lines.push(`G01 X${fmtCoord(cx + rInner, p.units)} Y${fmtCoord(cy, p.units)} F${fCut}`)
        segs.push({ type: 'feed', x1: cx + rOuter, y1: cy, z1: curZ, x2: cx + rInner, y2: cy, z2: curZ })
        lines.push(`G02 X${fmtCoord(cx + rInner, p.units)} Y${fmtCoord(cy, p.units)} I${fmtCoord(-rInner, p.units)} J0.0000 F${fCut}`)
        segs.push({ type: 'arc_cw', x1: cx + rInner, y1: cy, z1: curZ, x2: cx + rInner, y2: cy, z2: curZ, cx, cy })

        lines.push(`G01 X${fmtCoord(cx + meanR, p.units)} Y${fmtCoord(cy, p.units)} F${fCut}`)
        segs.push({ type: 'feed', x1: cx + rInner, y1: cy, z1: curZ, x2: cx + meanR, y2: cy, z2: curZ })
        curX = cx + meanR
      }
    }

    lines.push(`G01 Z${fmtCoord(safeZ, p.units)} F${fPos}`)
    segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: safeZ })
  }

  return buildHaasProgram({
    opTag: 'ORING',
    titleComment: 'O-RING FACE GROOVE',
    units: p.units,
    toolNumber: p.toolNumber,
    rpm: p.sf.rpm,
    feed: p.sf.feed,
    plungeFeed: p.sf.plungeFeed,
    positionFeed: posFeed,
    settings: p.settings,
    meta: makeMeta(
      p,
      'O-Ring Face Groove',
      `Mean Dia ${p.grooveMeanDiam}, Width ${p.grooveWidth}, Depth ${p.grooveDepth} ${p.units}`,
      `Radial wall clean +/- ${halfExtra.toFixed(4)} ${p.units}`,
      `Stepdown ${p.stepdown} ${p.units}`,
    ),
    bodyLines: lines,
    segments: segs,
    partShapes: shapes,
    warnings,
    errors,
  })
}

/* -------------------------------------------------------------------------- */
/* 5. RECTANGULAR POCKET / LINEAR SLOT (Zero G00 Rapids)                      */
/* -------------------------------------------------------------------------- */
export interface RectPocketParams extends CommonOpParams {
  pocketX: number
  pocketY: number
  centerX: number
  centerY: number
  totalDepth: number
  stepdown: number
  stepoverPct: number
  finishStock: number
}

export function generateRectPocket(p: RectPocketParams): GcodeProgramResult {
  const warnings = collectSfWarnings(p.sf, p.units)
  const errors: string[] = []
  const lines: string[] = []
  const segs: ToolpathSegment[] = []
  const posFeed = getPositionFeed(p.settings, p.units)
  const fPos = fmtFeed(posFeed, p.units)

  if (p.stockX <= 0 || p.stockY <= 0) errors.push('Stock X and Y must be positive.')
  if (p.pocketX < p.toolDiam - 1e-5 || p.pocketY < p.toolDiam - 1e-5) {
    errors.push('Pocket X and Y must both be ≥ endmill diameter.')
  }
  if (p.totalDepth <= 0 || p.stepdown <= 0 || p.stepoverPct <= 0 || p.stepoverPct > 90) {
    errors.push('Enter positive depth, stepdown, and stepover (1–90%).')
  }

  const { safeZ, retractZ } = getPlanes(p.settings, p.units)
  const { cx: dx, cy: dy } = centerFromDatum(p.datum, p.stockX, p.stockY)
  const cx = dx + p.centerX
  const cy = dy + p.centerY

  const shapes: PartShape[] = []
  if (p.stockX > 0 && p.stockY > 0) shapes.push(stockShape(p.datum, p.stockX, p.stockY))
  if (p.pocketX > 0 && p.pocketY > 0) {
    shapes.push({
      kind: 'feature_rect',
      xMin: cx - p.pocketX / 2,
      yMin: cy - p.pocketY / 2,
      width: p.pocketX,
      height: p.pocketY,
    })
  }

  const maxHalfX = Math.max(0, (p.pocketX - p.toolDiam) / 2)
  const maxHalfY = Math.max(0, (p.pocketY - p.toolDiam) / 2)
  const roughHalfX = Math.max(0, maxHalfX - p.finishStock)
  const roughHalfY = Math.max(0, maxHalfY - p.finishStock)
  const step = Math.max(p.toolDiam * (p.stepoverPct / 100), 1e-4)
  const zLevels = buildZPasses(p.totalDepth, p.stepdown)

  const fCut = fmtFeed(p.sf.feed, p.units)
  const fPlunge = fmtFeed(p.sf.plungeFeed, p.units)

  if (errors.length === 0) {
    lines.push(`(RECT POCKET / SLOT ${p.pocketX} X ${p.pocketY}, DEPTH ${p.totalDepth})`)
    let curX = 0
    let curY = 0
    let curZ = safeZ

    const moveFeed = (tx: number, ty: number, tz = curZ, f = fCut) => {
      const parts = []
      if (Math.abs(tx - curX) > 1e-5) parts.push(`X${fmtCoord(tx, p.units)}`)
      if (Math.abs(ty - curY) > 1e-5) parts.push(`Y${fmtCoord(ty, p.units)}`)
      if (Math.abs(tz - curZ) > 1e-5) parts.push(`Z${fmtCoord(tz, p.units)}`)
      if (parts.length === 0) return
      lines.push(`G01 ${parts.join(' ')} F${f}`)
      segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: tx, y2: ty, z2: tz })
      curX = tx
      curY = ty
      curZ = tz
    }

    lines.push(`G01 X${fmtCoord(cx, p.units)} Y${fmtCoord(cy, p.units)} F${fPos}`)
    segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: cx, y2: cy, z2: curZ })
    curX = cx
    curY = cy

    lines.push(`G01 Z${fmtCoord(retractZ, p.units)} F${fPos}`)
    segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: retractZ })
    curZ = retractZ

    const cutRectLoop = (hx: number, hy: number) => {
      moveFeed(cx + hx, cy - hy)
      moveFeed(cx + hx, cy + hy)
      moveFeed(cx - hx, cy + hy)
      moveFeed(cx - hx, cy - hy)
      moveFeed(cx + hx, cy - hy)
    }

    for (const z of zLevels) {
      lines.push(`(Z PASS ${fmtCoord(z, p.units)})`)
      const rampX = Math.min(roughHalfX, p.toolDiam * 0.5)
      if (rampX > 1e-4) {
        moveFeed(cx - rampX, cy, curZ, fCut)
        moveFeed(cx + rampX, cy, z, fPlunge)
        moveFeed(cx - rampX, cy, z, fCut)
      } else {
        moveFeed(cx, cy, z, fPlunge)
      }

      const maxDim = Math.max(roughHalfX, roughHalfY)
      const rings = Math.max(1, Math.ceil(maxDim / step))
      for (let i = 1; i <= rings; i++) {
        const frac = i / rings
        cutRectLoop(roughHalfX * frac, roughHalfY * frac)
      }
      moveFeed(cx, cy)
    }

    if (p.finishStock > 1e-5) {
      lines.push('(FINISH WALL PASS)')
      cutRectLoop(maxHalfX, maxHalfY)
      moveFeed(cx, cy)
    }

    lines.push(`G01 Z${fmtCoord(safeZ, p.units)} F${fPos}`)
    segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: safeZ })
  }

  return buildHaasProgram({
    opTag: 'POCKET',
    titleComment: 'RECT POCKET / SLOT',
    units: p.units,
    toolNumber: p.toolNumber,
    rpm: p.sf.rpm,
    feed: p.sf.feed,
    plungeFeed: p.sf.plungeFeed,
    positionFeed: posFeed,
    settings: p.settings,
    meta: makeMeta(
      p,
      'Rectangular Pocket / Slot',
      `Pocket ${p.pocketX} x ${p.pocketY} ${p.units}, Depth ${p.totalDepth} ${p.units}, Finish ${p.finishStock} ${p.units}`,
      `Stepover ${p.stepoverPct}%`,
      `Stepdown ${p.stepdown} ${p.units}`,
    ),
    bodyLines: lines,
    segments: segs,
    partShapes: shapes,
    warnings,
    errors,
  })
}

/* -------------------------------------------------------------------------- */
/* 6. CIRCULAR BOSS / OUTSIDE OD PROFILE (Zero G00 Rapids)                    */
/* -------------------------------------------------------------------------- */
export interface CircularBossParams extends CommonOpParams {
  bossDiam: number
  centerX: number
  centerY: number
  totalDepth: number
  stepdown: number
  finishStock: number
}

export function generateCircularBoss(p: CircularBossParams): GcodeProgramResult {
  const warnings = collectSfWarnings(p.sf, p.units)
  const errors: string[] = []
  const lines: string[] = []
  const segs: ToolpathSegment[] = []
  const posFeed = getPositionFeed(p.settings, p.units)
  const fPos = fmtFeed(posFeed, p.units)

  if (p.stockX <= 0 || p.stockY <= 0) errors.push('Stock X and Y must be positive.')
  if (p.bossDiam <= 0 || p.totalDepth <= 0 || p.stepdown <= 0) {
    errors.push('Enter positive boss diameter, depth, and stepdown.')
  }
  if (p.finishStock < 0) errors.push('Finish stock cannot be negative.')

  const { safeZ, retractZ } = getPlanes(p.settings, p.units)
  const { cx: dx, cy: dy } = centerFromDatum(p.datum, p.stockX, p.stockY)
  const cx = dx + p.centerX
  const cy = dy + p.centerY

  const shapes: PartShape[] = []
  if (p.stockX > 0 && p.stockY > 0) shapes.push(stockShape(p.datum, p.stockX, p.stockY))
  if (p.bossDiam > 0) shapes.push({ kind: 'feature_circle', cx, cy, radius: p.bossDiam / 2 })

  const finishR = (p.bossDiam + p.toolDiam) / 2
  const roughR = finishR + p.finishStock
  const leadOut = p.toolDiam * 0.35
  const zLevels = buildZPasses(p.totalDepth, p.stepdown)

  const fCut = fmtFeed(p.sf.feed, p.units)
  const fPlunge = fmtFeed(p.sf.plungeFeed, p.units)

  if (errors.length === 0) {
    lines.push(`(CIRCULAR BOSS OD ${p.bossDiam}, DEPTH ${p.totalDepth})`)
    let curX = 0
    let curY = 0
    let curZ = safeZ

    const approachX = cx + roughR + leadOut
    lines.push(`G01 X${fmtCoord(approachX, p.units)} Y${fmtCoord(cy, p.units)} F${fPos}`)
    segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: approachX, y2: cy, z2: curZ })
    curX = approachX
    curY = cy

    lines.push(`G01 Z${fmtCoord(retractZ, p.units)} F${fPos}`)
    segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: retractZ })
    curZ = retractZ

    for (const z of zLevels) {
      lines.push(`(Z PASS ${fmtCoord(z, p.units)})`)
      lines.push(`G01 Z${fmtCoord(z, p.units)} F${fPlunge}`)
      segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: z })
      curZ = z

      lines.push(`G01 X${fmtCoord(cx + roughR, p.units)} Y${fmtCoord(cy, p.units)} F${fCut}`)
      segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: cx + roughR, y2: cy, z2: curZ })
      lines.push(`G02 X${fmtCoord(cx + roughR, p.units)} Y${fmtCoord(cy, p.units)} I${fmtCoord(-roughR, p.units)} J0.0000 F${fCut}`)
      segs.push({ type: 'arc_cw', x1: cx + roughR, y1: cy, z1: curZ, x2: cx + roughR, y2: cy, z2: curZ, cx, cy })

      lines.push(`G01 X${fmtCoord(approachX, p.units)} Y${fmtCoord(cy, p.units)} F${fCut}`)
      segs.push({ type: 'feed', x1: cx + roughR, y1: cy, z1: curZ, x2: approachX, y2: cy, z2: curZ })
      curX = approachX
    }

    if (p.finishStock > 1e-5) {
      lines.push('(FINISH OD PASS)')
      lines.push(`G01 X${fmtCoord(cx + finishR, p.units)} Y${fmtCoord(cy, p.units)} F${fCut}`)
      segs.push({ type: 'feed', x1: curX, y1: curY, z1: curZ, x2: cx + finishR, y2: cy, z2: curZ })
      lines.push(`G02 X${fmtCoord(cx + finishR, p.units)} Y${fmtCoord(cy, p.units)} I${fmtCoord(-finishR, p.units)} J0.0000 F${fCut}`)
      segs.push({ type: 'arc_cw', x1: cx + finishR, y1: cy, z1: curZ, x2: cx + finishR, y2: cy, z2: curZ, cx, cy })
      lines.push(`G01 X${fmtCoord(approachX, p.units)} Y${fmtCoord(cy, p.units)} F${fCut}`)
      segs.push({ type: 'feed', x1: cx + finishR, y1: cy, z1: curZ, x2: approachX, y2: cy, z2: curZ })
      curX = approachX
    }

    lines.push(`G01 Z${fmtCoord(safeZ, p.units)} F${fPos}`)
    segs.push({ type: 'position', x1: curX, y1: curY, z1: curZ, x2: curX, y2: curY, z2: safeZ })
  }

  return buildHaasProgram({
    opTag: 'BOSS',
    titleComment: 'CIRCULAR BOSS OD',
    units: p.units,
    toolNumber: p.toolNumber,
    rpm: p.sf.rpm,
    feed: p.sf.feed,
    plungeFeed: p.sf.plungeFeed,
    positionFeed: posFeed,
    settings: p.settings,
    meta: makeMeta(
      p,
      'Circular Boss / Outside Profile',
      `Boss OD ${p.bossDiam} ${p.units}, Depth ${p.totalDepth} ${p.units}, Finish ${p.finishStock} ${p.units}`,
      'Profile pass',
      `Stepdown ${p.stepdown} ${p.units}`,
    ),
    bodyLines: lines,
    segments: segs,
    partShapes: shapes,
    warnings,
    errors,
  })
}
