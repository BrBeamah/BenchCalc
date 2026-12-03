import type {
  CncUnits,
  DatumAnchor,
  GcodeProgramResult,
  MachineSettings,
  PartShape,
  ToolpathBounds,
  ToolpathSegment,
} from './types'
import { DATUM_LABELS } from './types'

export function fmtCoord(val: number, units: CncUnits): string {
  const decimals = units === 'in' ? 4 : 3
  return (Math.abs(val) < 1e-9 ? 0 : val).toFixed(decimals)
}

export function fmtFeed(val: number, units: CncUnits): string {
  return val.toFixed(units === 'in' ? 1 : 0)
}

export function fmtToolCode(n: number): string {
  const clamped = Math.max(1, Math.round(n))
  return String(clamped).padStart(2, '0')
}

/** Adds N5, N10, N15... line numbers to executable blocks (matching Haas VF-1 post style) */
export function numberGcodeLines(rawLines: string[]): string[] {
  let n = 5
  return rawLines.map((line) => {
    const t = line.trim()
    if (!t || t === '%' || t.startsWith('O') || t.startsWith('(')) {
      return line
    }
    const numbered = `N${n} ${t}`
    n += 5
    return numbered
  })
}

export function computeBounds(segments: ToolpathSegment[], partShapes: PartShape[]): ToolpathBounds {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity

  for (const s of segments) {
    minX = Math.min(minX, s.x1, s.x2)
    maxX = Math.max(maxX, s.x1, s.x2)
    minY = Math.min(minY, s.y1, s.y2)
    maxY = Math.max(maxY, s.y1, s.y2)
    minZ = Math.min(minZ, s.z1, s.z2)
    maxZ = Math.max(maxZ, s.z1, s.z2)
    if ((s.type === 'arc_cw' || s.type === 'arc_ccw') && s.cx !== undefined && s.cy !== undefined) {
      const r = Math.hypot(s.x1 - s.cx, s.y1 - s.cy)
      minX = Math.min(minX, s.cx - r)
      maxX = Math.max(maxX, s.cx + r)
      minY = Math.min(minY, s.cy - r)
      maxY = Math.max(maxY, s.cy + r)
    }
  }

  for (const sh of partShapes) {
    if (sh.kind === 'stock_rect' || sh.kind === 'feature_rect') {
      minX = Math.min(minX, sh.xMin, sh.xMin + sh.width)
      maxX = Math.max(maxX, sh.xMin, sh.xMin + sh.width)
      minY = Math.min(minY, sh.yMin, sh.yMin + sh.height)
      maxY = Math.max(maxY, sh.yMin, sh.yMin + sh.height)
    } else if (sh.kind === 'feature_circle') {
      minX = Math.min(minX, sh.cx - sh.radius)
      maxX = Math.max(maxX, sh.cx + sh.radius)
      minY = Math.min(minY, sh.cy - sh.radius)
      maxY = Math.max(maxY, sh.cy + sh.radius)
    }
  }

  if (!Number.isFinite(minX)) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 }
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    minZ: Number.isFinite(minZ) ? minZ : 0,
    maxZ: Number.isFinite(maxZ) ? maxZ : 0,
  }
}

export function estimateCycleMinutes(
  segments: ToolpathSegment[],
  feedRate: number,
  posFeedRate: number,
): number {
  let totalMin = 0
  for (const s of segments) {
    let dist = 0
    if ((s.type === 'arc_cw' || s.type === 'arc_ccw') && s.cx !== undefined && s.cy !== undefined) {
      const r = Math.hypot(s.x1 - s.cx, s.y1 - s.cy)
      const samePt = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) < 1e-5
      if (samePt) {
        dist = Math.hypot(2 * Math.PI * r, s.z2 - s.z1)
      } else {
        const a1 = Math.atan2(s.y1 - s.cy, s.x1 - s.cx)
        const a2 = Math.atan2(s.y2 - s.cy, s.x2 - s.cx)
        let da = s.type === 'arc_ccw' ? a2 - a1 : a1 - a2
        if (da <= 0) da += 2 * Math.PI
        dist = Math.hypot(r * da, s.z2 - s.z1)
      }
    } else {
      dist = Math.hypot(s.x2 - s.x1, s.y2 - s.y1, s.z2 - s.z1)
    }
    const rate = s.type === 'position' ? Math.max(posFeedRate, 0.1) : Math.max(feedRate, 0.1)
    totalMin += dist / rate
  }
  return totalMin
}

export interface HaasHeaderMeta {
  operationName: string
  workMaterialName: string
  toolDiam: number
  flutes: number
  toolMaterialName: string
  chipload: number
  datum: DatumAnchor
  stockX: number
  stockY: number
  featureSummary: string
  stepoverNote: string
  stepdownNote: string
}

export interface HaasPostParams {
  opTag: string
  titleComment: string
  units: CncUnits
  toolNumber: number
  rpm: number
  feed: number
  plungeFeed: number
  positionFeed: number
  settings: MachineSettings
  meta: HaasHeaderMeta
  bodyLines: string[]
  segments: ToolpathSegment[]
  partShapes: PartShape[]
  warnings: string[]
  errors: string[]
}

/**
 * Haas VF-1 ISO G-code post-processor calibrated to the user's known-good VF-1 program:
 * - N5/N10/N15... sequence numbering
 * - G20/G21 G17 G40 G80 G90 safe start
 * - G01 G90 G53 G49 H0 Z0. F<pos> M05 home retract (ZERO G00 rapids)
 * - T01 M06 (<tool>), G54 G90 G94, S<rpm> M03, G43 H01 G01 Z<safeZ> F<pos> M08
 * - End: G01 Z<safeZ> F<pos> M09, G01 G90 G53 G49 H0 Z0. F<pos> M05, G01 G54 X0. Y0. F<pos>, M30, %
 */
export function buildHaasProgram(params: HaasPostParams): GcodeProgramResult {
  const {
    opTag,
    titleComment,
    units,
    toolNumber,
    rpm,
    feed,
    plungeFeed,
    positionFeed,
    settings,
    meta,
    bodyLines,
    segments,
    partShapes,
    warnings,
    errors,
  } = params

  const bounds = computeBounds(segments, partShapes)
  const unitScale = units === 'in' ? 1 : 25.4
  const maxX = settings.maxTravelXIn * unitScale
  const maxY = settings.maxTravelYIn * unitScale
  const maxZ = settings.maxTravelZIn * unitScale

  const segBounds = computeBounds(segments, [])
  const spanX = segBounds.maxX - segBounds.minX
  const spanY = segBounds.maxY - segBounds.minY
  const spanZ = segBounds.maxZ - segBounds.minZ

  if (spanX > maxX + 1e-4) {
    errors.push(`X travel (${spanX.toFixed(2)} ${units}) exceeds machine limit (${maxX.toFixed(1)} ${units}).`)
  }
  if (spanY > maxY + 1e-4) {
    errors.push(`Y travel (${spanY.toFixed(2)} ${units}) exceeds machine limit (${maxY.toFixed(1)} ${units}).`)
  }
  if (spanZ > maxZ + 1e-4) {
    errors.push(`Z travel (${spanZ.toFixed(2)} ${units}) exceeds machine limit (${maxZ.toFixed(1)} ${units}).`)
  }

  const progNum = Math.max(1, Math.min(99999, Math.round(settings.programNumber)))
  const oNum = `O${String(progNum).padStart(5, '0')}`
  const unitCode = units === 'in' ? 'G20' : 'G21'
  const uLabel = units.toUpperCase()
  const fUnit = units === 'in' ? 'IPM' : 'MM/MIN'
  const safeZ = settings.safeZIn * unitScale
  const tCode = fmtToolCode(toolNumber)
  const fPos = fmtFeed(positionFeed, units)
  const coolantOn = settings.coolant ? ' M08' : ''
  const coolantOff = settings.coolant ? ' M09' : ''

  const sanitize = (s: string) => s.toUpperCase().replace(/[()]/g, '')
  const toolDesc = `${meta.toolDiam} ${uLabel} ${meta.flutes}FL ${sanitize(meta.toolMaterialName)}`

  const headerComments: string[] = [
    '(========================================)',
    '(GENERATED BY BENCHCALC - HAAS VF-1 ISO)',
    '(ZERO G00 RAPIDS - ALL CONTROLLED G01 MOVES)',
    '(--- TOOL LIST ---)',
    `(T${tCode} | DIA ${meta.toolDiam} ${uLabel} | ${meta.flutes} FLUTE | ${sanitize(meta.toolMaterialName)})`,
    '(--- DATUM & PART ---)',
    `(WCS: ${settings.defaultWcs} | DATUM: ${sanitize(DATUM_LABELS[meta.datum])} | Z0: TOP OF STOCK)`,
    `(STOCK: ${meta.stockX} X ${meta.stockY} ${uLabel} | MATERIAL: ${sanitize(meta.workMaterialName)})`,
    `(FEATURE: ${sanitize(meta.featureSummary)})`,
    '(--- OPERATION SUMMARY ---)',
    `(OP 1: ${sanitize(meta.operationName)})`,
    `(RPM: ${Math.round(rpm)} | FEED: ${fmtFeed(feed, units)} ${fUnit} | PLUNGE: ${fmtFeed(plungeFeed, units)} ${fUnit} | POS: ${fPos} ${fUnit})`,
    `(CHIPLOAD: ${meta.chipload} ${uLabel}/TOOTH | ${sanitize(meta.stepoverNote)} | ${sanitize(meta.stepdownNote)})`,
    '(========================================)',
  ]

  const rawLines: string[] = [
    '%',
    `${oNum} (${sanitize(titleComment)})`,
    ...headerComments,
    `${unitCode} G17 G40 G80 G90`,
    `G01 G90 G53 G49 H0 Z0. F${fPos} M05`,
    `T${tCode} M06 (${toolDesc})`,
    `${settings.defaultWcs} G90 G94`,
    `S${Math.round(rpm)} M03`,
    `G43 H${tCode} G01 Z${fmtCoord(safeZ, units)} F${fPos}${coolantOn}`,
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
    filename: `${oNum}_${opTag}.NC`,
    units,
    toolDiam: meta.toolDiam,
    segments,
    partShapes,
    bounds,
    warnings,
    errors,
    estimatedMinutes: estimateCycleMinutes(segments, feed, positionFeed),
    effectiveRpm: rpm,
    effectiveFeed: feed,
    effectivePlunge: plungeFeed,
    effectivePositionFeed: positionFeed,
  }
}
