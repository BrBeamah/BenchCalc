import type { GasTemperatureUnit } from './gasFlow'

export type ExpansionMaterialId =
  | 'ss316'
  | 'ss304'
  | 'al6061'
  | 'copper'
  | 'inconel625'
  | 'ti6al4v'
  | 'steel1018'
  | 'quartz'
  | 'alumina'
  | 'ptfe'
  | 'custom'

export interface ExpansionMaterialPreset {
  id: ExpansionMaterialId
  name: string
  /** Linear CTE α in µm/(m·K) = ppm/°C */
  ctePpmK: number
}

export const EXPANSION_MATERIALS: ExpansionMaterialPreset[] = [
  { id: 'ss316', name: '316 Stainless Steel', ctePpmK: 16.0 },
  { id: 'ss304', name: '304 Stainless Steel', ctePpmK: 17.2 },
  { id: 'al6061', name: 'Aluminum 6061-T6', ctePpmK: 23.6 },
  { id: 'copper', name: 'Copper (C110)', ctePpmK: 16.5 },
  { id: 'inconel625', name: 'Inconel 625', ctePpmK: 12.8 },
  { id: 'ti6al4v', name: 'Titanium (Ti-6Al-4V)', ctePpmK: 8.6 },
  { id: 'steel1018', name: 'Carbon Steel (1018)', ctePpmK: 11.7 },
  { id: 'quartz', name: 'Fused Quartz', ctePpmK: 0.55 },
  { id: 'alumina', name: 'Alumina (99.8% Al₂O₃)', ctePpmK: 8.1 },
  { id: 'ptfe', name: 'PTFE (Teflon)', ctePpmK: 120.0 },
  { id: 'custom', name: 'Custom CTE', ctePpmK: 12.0 },
]

export const EXPANSION_MATERIAL_MAP: Record<ExpansionMaterialId, ExpansionMaterialPreset> =
  Object.fromEntries(EXPANSION_MATERIALS.map((m) => [m.id, m])) as Record<
    ExpansionMaterialId,
    ExpansionMaterialPreset
  >

export type ExpansionLengthUnit = 'mm' | 'in' | 'm' | 'ft'

const LENGTH_TO_MM: Record<ExpansionLengthUnit, number> = {
  mm: 1,
  in: 25.4,
  m: 1000,
  ft: 304.8,
}

function toKelvin(value: number, unit: GasTemperatureUnit): number {
  if (unit === 'C') return value + 273.15
  if (unit === 'F') return ((value - 32) * 5) / 9 + 273.15
  return value
}

export interface ThermalExpansionInput {
  materialId: ExpansionMaterialId
  customCtePpmK?: number
  lengthValue: number
  lengthUnit: ExpansionLengthUnit
  tempInitialValue: number
  tempFinalValue: number
  tempUnit: GasTemperatureUnit
}

export interface ThermalExpansionOutput {
  ctePpmK: number
  deltaTK: number
  deltaTF: number
  deltaLMm: number
  deltaLUm: number
  deltaLIn: number
  deltaLThou: number
  finalLengthMm: number
  finalLengthIn: number
  strainPct: number
  strainPpm: number
}

export function computeThermalExpansion(
  input: ThermalExpansionInput,
): ThermalExpansionOutput | null {
  const mat = EXPANSION_MATERIAL_MAP[input.materialId]
  if (!mat) return null

  const { lengthValue, lengthUnit, tempInitialValue, tempFinalValue, tempUnit, customCtePpmK } =
    input

  if (
    !Number.isFinite(lengthValue) ||
    !Number.isFinite(tempInitialValue) ||
    !Number.isFinite(tempFinalValue) ||
    lengthValue <= 0
  ) {
    return null
  }

  const ctePpmK = input.materialId === 'custom' ? (customCtePpmK ?? 0) : mat.ctePpmK
  if (!Number.isFinite(ctePpmK) || ctePpmK < 0) return null

  const t1K = toKelvin(tempInitialValue, tempUnit)
  const t2K = toKelvin(tempFinalValue, tempUnit)
  if (t1K <= 0 || t2K <= 0) return null

  const deltaTK = t2K - t1K
  const lengthMm = lengthValue * LENGTH_TO_MM[lengthUnit]
  const strain = ctePpmK * 1e-6 * deltaTK
  const deltaLMm = lengthMm * strain
  const finalLengthMm = lengthMm + deltaLMm

  return {
    ctePpmK,
    deltaTK,
    deltaTF: deltaTK * 1.8,
    deltaLMm,
    deltaLUm: deltaLMm * 1000,
    deltaLIn: deltaLMm / 25.4,
    deltaLThou: (deltaLMm / 25.4) * 1000,
    finalLengthMm,
    finalLengthIn: finalLengthMm / 25.4,
    strainPct: strain * 100,
    strainPpm: strain * 1e6,
  }
}
