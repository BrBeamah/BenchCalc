export interface ThreadSpec {
  id: string
  label: string
  system: 'metric' | 'imperial'
  series: string
  majorMm: number
  pitchMm: number // for imperial, 25.4 / TPI
  tpi?: number
  tapDrillLabel: string
  tapDrillMm: number
  closeClearanceMm: number
  freeClearanceMm: number
}

export const THREAD_SPECS: ThreadSpec[] = [
  // Metric Coarse (ISO)
  { id: 'M2', label: 'M2 × 0.4', system: 'metric', series: 'Metric Coarse', majorMm: 2.0, pitchMm: 0.4, tapDrillLabel: '1.60 mm', tapDrillMm: 1.6, closeClearanceMm: 2.2, freeClearanceMm: 2.4 },
  { id: 'M2.5', label: 'M2.5 × 0.45', system: 'metric', series: 'Metric Coarse', majorMm: 2.5, pitchMm: 0.45, tapDrillLabel: '2.05 mm', tapDrillMm: 2.05, closeClearanceMm: 2.7, freeClearanceMm: 2.9 },
  { id: 'M3', label: 'M3 × 0.5', system: 'metric', series: 'Metric Coarse', majorMm: 3.0, pitchMm: 0.5, tapDrillLabel: '2.50 mm', tapDrillMm: 2.5, closeClearanceMm: 3.2, freeClearanceMm: 3.4 },
  { id: 'M4', label: 'M4 × 0.7', system: 'metric', series: 'Metric Coarse', majorMm: 4.0, pitchMm: 0.7, tapDrillLabel: '3.30 mm', tapDrillMm: 3.3, closeClearanceMm: 4.3, freeClearanceMm: 4.5 },
  { id: 'M5', label: 'M5 × 0.8', system: 'metric', series: 'Metric Coarse', majorMm: 5.0, pitchMm: 0.8, tapDrillLabel: '4.20 mm', tapDrillMm: 4.2, closeClearanceMm: 5.3, freeClearanceMm: 5.5 },
  { id: 'M6', label: 'M6 × 1.0', system: 'metric', series: 'Metric Coarse', majorMm: 6.0, pitchMm: 1.0, tapDrillLabel: '5.00 mm', tapDrillMm: 5.0, closeClearanceMm: 6.4, freeClearanceMm: 6.6 },
  { id: 'M8', label: 'M8 × 1.25', system: 'metric', series: 'Metric Coarse', majorMm: 8.0, pitchMm: 1.25, tapDrillLabel: '6.80 mm', tapDrillMm: 6.8, closeClearanceMm: 8.4, freeClearanceMm: 9.0 },
  { id: 'M10', label: 'M10 × 1.5', system: 'metric', series: 'Metric Coarse', majorMm: 10.0, pitchMm: 1.5, tapDrillLabel: '8.50 mm', tapDrillMm: 8.5, closeClearanceMm: 10.5, freeClearanceMm: 11.0 },
  { id: 'M12', label: 'M12 × 1.75', system: 'metric', series: 'Metric Coarse', majorMm: 12.0, pitchMm: 1.75, tapDrillLabel: '10.20 mm', tapDrillMm: 10.2, closeClearanceMm: 13.0, freeClearanceMm: 13.5 },
  { id: 'M16', label: 'M16 × 2.0', system: 'metric', series: 'Metric Coarse', majorMm: 16.0, pitchMm: 2.0, tapDrillLabel: '14.00 mm', tapDrillMm: 14.0, closeClearanceMm: 17.0, freeClearanceMm: 17.5 },

  // Imperial UNC / UNF
  { id: '2-56', label: '#2-56 UNC', system: 'imperial', series: 'UNC', majorMm: 2.184, pitchMm: 25.4 / 56, tpi: 56, tapDrillLabel: '#50 (0.0700")', tapDrillMm: 1.778, closeClearanceMm: 2.261, freeClearanceMm: 2.438 },
  { id: '4-40', label: '#4-40 UNC', system: 'imperial', series: 'UNC', majorMm: 2.845, pitchMm: 25.4 / 40, tpi: 40, tapDrillLabel: '#43 (0.0890")', tapDrillMm: 2.261, closeClearanceMm: 2.946, freeClearanceMm: 3.264 },
  { id: '6-32', label: '#6-32 UNC', system: 'imperial', series: 'UNC', majorMm: 3.505, pitchMm: 25.4 / 32, tpi: 32, tapDrillLabel: '#36 (0.1065")', tapDrillMm: 2.705, closeClearanceMm: 3.658, freeClearanceMm: 3.800 },
  { id: '8-32', label: '#8-32 UNC', system: 'imperial', series: 'UNC', majorMm: 4.166, pitchMm: 25.4 / 32, tpi: 32, tapDrillLabel: '#29 (0.1360")', tapDrillMm: 3.454, closeClearanceMm: 4.305, freeClearanceMm: 4.496 },
  { id: '10-24', label: '#10-24 UNC', system: 'imperial', series: 'UNC', majorMm: 4.826, pitchMm: 25.4 / 24, tpi: 24, tapDrillLabel: '#25 (0.1495")', tapDrillMm: 3.797, closeClearanceMm: 4.978, freeClearanceMm: 5.105 },
  { id: '10-32', label: '#10-32 UNF', system: 'imperial', series: 'UNF', majorMm: 4.826, pitchMm: 25.4 / 32, tpi: 32, tapDrillLabel: '#21 (0.1590")', tapDrillMm: 4.039, closeClearanceMm: 4.978, freeClearanceMm: 5.105 },
  { id: '1/4-20', label: '1/4"-20 UNC', system: 'imperial', series: 'UNC', majorMm: 6.35, pitchMm: 25.4 / 20, tpi: 20, tapDrillLabel: '#7 (0.2010")', tapDrillMm: 5.105, closeClearanceMm: 6.528, freeClearanceMm: 6.756 },
  { id: '1/4-28', label: '1/4"-28 UNF', system: 'imperial', series: 'UNF', majorMm: 6.35, pitchMm: 25.4 / 28, tpi: 28, tapDrillLabel: '#3 (0.2130")', tapDrillMm: 5.41, closeClearanceMm: 6.528, freeClearanceMm: 6.756 },
  { id: '5/16-18', label: '5/16"-18 UNC', system: 'imperial', series: 'UNC', majorMm: 7.938, pitchMm: 25.4 / 18, tpi: 18, tapDrillLabel: 'F (0.2570")', tapDrillMm: 6.528, closeClearanceMm: 8.204, freeClearanceMm: 8.433 },
  { id: '3/8-16', label: '3/8"-16 UNC', system: 'imperial', series: 'UNC', majorMm: 9.525, pitchMm: 25.4 / 16, tpi: 16, tapDrillLabel: '5/16" (0.3125")', tapDrillMm: 7.938, closeClearanceMm: 9.804, freeClearanceMm: 10.084 },
  { id: '1/2-13', label: '1/2"-13 UNC', system: 'imperial', series: 'UNC', majorMm: 12.7, pitchMm: 25.4 / 13, tpi: 13, tapDrillLabel: '27/64" (0.4219")', tapDrillMm: 10.716, closeClearanceMm: 13.096, freeClearanceMm: 13.494 },
]

/**
 * Standard 75% cut-tap drill formula:
 * D_tap = D_major - 0.9743 * pitch  (for 75% thread engagement on 60° ISO/UN threads)
 * Form-tap drill formula:
 * D_form = D_major - 0.5096 * pitch (approx 75% engagement)
 */
export function computeCustomTapDrill(majorMm: number, pitchMm: number, engagementPct = 75) {
  if (!Number.isFinite(majorMm) || !Number.isFinite(pitchMm) || majorMm <= 0 || pitchMm <= 0 || pitchMm >= majorMm) {
    return null
  }
  const pct = Math.min(Math.max(engagementPct, 50), 85) / 100
  const cutTapMm = majorMm - 1.299038 * pct * pitchMm
  const formTapMm = majorMm - 0.6795 * pct * pitchMm
  if (cutTapMm <= 0 || formTapMm <= 0) return null
  return {
    cutTapMm,
    cutTapIn: cutTapMm / 25.4,
    formTapMm,
    formTapIn: formTapMm / 25.4,
  }
}
