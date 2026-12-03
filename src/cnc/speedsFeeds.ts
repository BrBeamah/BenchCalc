import type { CncUnits, MachineSettings } from './types'

export type WorkMaterialId =
  | 'al6061'
  | 'ss304'
  | 'steel1018'
  | 'brass360'
  | 'delrin'
  | 'peek'
  | 'ptfe'
  | 'titanium'

export type EndmillMaterialId = 'carbide_uncoated' | 'carbide_tialn' | 'carbide_zrn' | 'hss'

export interface WorkMaterialPreset {
  id: WorkMaterialId
  name: string
  /** Base surface speed (SFM) for uncoated carbide */
  baseSfm: number
  /** Suggested chipload (in/tooth) for a 0.25" endmill (scales gently with diameter) */
  refChiploadIn: number
}

export const WORK_MATERIALS: WorkMaterialPreset[] = [
  { id: 'al6061', name: 'Aluminum 6061-T6', baseSfm: 600, refChiploadIn: 0.002 },
  { id: 'ss304', name: '304 / 316 Stainless', baseSfm: 140, refChiploadIn: 0.001 },
  { id: 'steel1018', name: 'Mild Steel (1018)', baseSfm: 300, refChiploadIn: 0.0015 },
  { id: 'brass360', name: 'Brass (C360)', baseSfm: 500, refChiploadIn: 0.0022 },
  { id: 'delrin', name: 'Delrin (Acetal)', baseSfm: 700, refChiploadIn: 0.003 },
  { id: 'peek', name: 'PEEK / Ultem', baseSfm: 400, refChiploadIn: 0.002 },
  { id: 'ptfe', name: 'PTFE (Teflon)', baseSfm: 650, refChiploadIn: 0.0035 },
  { id: 'titanium', name: 'Titanium (Ti-6Al-4V)', baseSfm: 120, refChiploadIn: 0.0008 },
]

export const WORK_MATERIAL_MAP: Record<WorkMaterialId, WorkMaterialPreset> = Object.fromEntries(
  WORK_MATERIALS.map((m) => [m.id, m]),
) as Record<WorkMaterialId, WorkMaterialPreset>

export interface EndmillMaterialPreset {
  id: EndmillMaterialId
  name: string
  sfmMultiplier: number
}

export const ENDMILL_MATERIALS: EndmillMaterialPreset[] = [
  { id: 'carbide_tialn', name: 'Carbide (TiAlN / AlTiN)', sfmMultiplier: 1.25 },
  { id: 'carbide_zrn', name: 'Carbide (ZrN — Aluminum)', sfmMultiplier: 1.3 },
  { id: 'carbide_uncoated', name: 'Carbide (Uncoated)', sfmMultiplier: 1.0 },
  { id: 'hss', name: 'HSS / Cobalt', sfmMultiplier: 0.35 },
]

export const ENDMILL_MATERIAL_MAP: Record<EndmillMaterialId, EndmillMaterialPreset> =
  Object.fromEntries(ENDMILL_MATERIALS.map((m) => [m.id, m])) as Record<
    EndmillMaterialId,
    EndmillMaterialPreset
  >

export interface SpeedsFeedsInput {
  materialId: WorkMaterialId
  toolMaterialId: EndmillMaterialId
  toolDiam: number // in active units
  flutes: number
  chipload: number // per tooth in active units
  units: CncUnits
  settings: MachineSettings
}

export interface SpeedsFeedsOutput {
  sfm: number
  rawRpm: number
  rpm: number
  rpmClamped: boolean
  /** Feedrate in active units (IPM if 'in', mm/min if 'mm') */
  rawFeed: number
  feed: number
  feedClamped: boolean
  plungeFeed: number
}

export function suggestedChipload(
  materialId: WorkMaterialId,
  toolDiam: number,
  units: CncUnits,
): number {
  const mat = WORK_MATERIAL_MAP[materialId] ?? WORK_MATERIALS[0]
  const diamIn = units === 'in' ? toolDiam : toolDiam / 25.4
  // Scale chipload smoothly by sqrt(D / 0.25") clamped between 0.4x and 2.2x
  const scale = Math.max(0.4, Math.min(2.2, Math.sqrt(Math.max(diamIn, 0.03) / 0.25)))
  const chipIn = mat.refChiploadIn * scale
  return units === 'in' ? Number(chipIn.toFixed(4)) : Number((chipIn * 25.4).toFixed(3))
}

export function computeSpeedsFeeds(input: SpeedsFeedsInput): SpeedsFeedsOutput | null {
  const { materialId, toolMaterialId, toolDiam, flutes, chipload, units, settings } = input
  const mat = WORK_MATERIAL_MAP[materialId]
  const toolMat = ENDMILL_MATERIAL_MAP[toolMaterialId]
  if (!mat || !toolMat) return null
  if (
    !Number.isFinite(toolDiam) ||
    !Number.isFinite(flutes) ||
    !Number.isFinite(chipload) ||
    toolDiam <= 0 ||
    flutes <= 0 ||
    chipload <= 0
  ) {
    return null
  }

  const diamIn = units === 'in' ? toolDiam : toolDiam / 25.4
  const chiploadIn = units === 'in' ? chipload : chipload / 25.4

  const sfm = mat.baseSfm * toolMat.sfmMultiplier
  const rawRpm = (sfm * 12) / (Math.PI * diamIn)
  const maxRpm = Math.max(100, settings.maxRpm)
  const rpmClamped = rawRpm > maxRpm
  const rpm = Math.round(Math.min(rawRpm, maxRpm))

  const rawFeedIpm = rpm * flutes * chiploadIn
  const maxFeedIpm = Math.max(1, settings.maxFeedIpm)
  const feedClamped = rawFeedIpm > maxFeedIpm
  const clampedFeedIpm = Math.min(rawFeedIpm, maxFeedIpm)
  const plungeIpm = Math.min(clampedFeedIpm * 0.35, maxFeedIpm)

  const mult = units === 'in' ? 1 : 25.4
  return {
    sfm: Math.round(sfm),
    rawRpm: Math.round(rawRpm),
    rpm,
    rpmClamped,
    rawFeed: Number((rawFeedIpm * mult).toFixed(2)),
    feed: Number((clampedFeedIpm * mult).toFixed(2)),
    feedClamped,
    plungeFeed: Number((plungeIpm * mult).toFixed(2)),
  }
}
