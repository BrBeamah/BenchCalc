export type CncUnits = 'in' | 'mm'
/** Mill-oriented datum anchors: Back (+Y) / Front (-Y), Left (-X) / Right (+X), or Center */
export type DatumAnchor = 'BL' | 'BR' | 'FL' | 'FR' | 'C'
export type WcsCode = 'G54' | 'G55' | 'G56' | 'G57' | 'G58' | 'G59'

export const DATUM_LABELS: Record<DatumAnchor, string> = {
  BL: 'Back-Left Corner',
  BR: 'Back-Right Corner',
  FL: 'Front-Left Corner',
  FR: 'Front-Right Corner',
  C: 'Part Center',
}

export type CncOpId =
  | 'cnc-facing'
  | 'cnc-drilling'
  | 'cnc-circle-pocket'
  | 'cnc-oring-groove'
  | 'cnc-rect-pocket'
  | 'cnc-boss'

export interface MachineSettings {
  maxRpm: number
  maxFeedIpm: number
  /** Controlled G01 non-cutting traverse feedrate (zero G00 rapids) */
  positioningFeedIpm: number
  maxTravelXIn: number
  maxTravelYIn: number
  maxTravelZIn: number
  defaultWcs: WcsCode
  safeZIn: number
  retractZIn: number
  coolant: boolean
  defaultUnits: CncUnits
  programNumber: number
}

export const DEFAULT_HAAS_VF1_SETTINGS: MachineSettings = {
  maxRpm: 10000,
  maxFeedIpm: 150,
  positioningFeedIpm: 50,
  maxTravelXIn: 20,
  maxTravelYIn: 16,
  maxTravelZIn: 20,
  defaultWcs: 'G54',
  safeZIn: 1.0,
  retractZIn: 0.1,
  coolant: true,
  defaultUnits: 'in',
  programNumber: 1001,
}

export interface ToolpathSegment {
  type: 'position' | 'feed' | 'arc_cw' | 'arc_ccw'
  x1: number
  y1: number
  z1: number
  x2: number
  y2: number
  z2: number
  /** Arc center for arc_cw / arc_ccw */
  cx?: number
  cy?: number
}

export type PartShape =
  | { kind: 'stock_rect'; xMin: number; yMin: number; width: number; height: number }
  | { kind: 'feature_rect'; xMin: number; yMin: number; width: number; height: number }
  | { kind: 'feature_circle'; cx: number; cy: number; radius: number }

export interface ToolpathBounds {
  minX: number
  maxX: number
  minY: number
  maxY: number
  minZ: number
  maxZ: number
}

export interface GcodeProgramResult {
  code: string
  filename: string
  units: CncUnits
  toolDiam: number
  segments: ToolpathSegment[]
  partShapes: PartShape[]
  bounds: ToolpathBounds
  warnings: string[]
  errors: string[]
  estimatedMinutes: number
  effectiveRpm: number
  effectiveFeed: number
  effectivePlunge: number
  effectivePositionFeed: number
}
