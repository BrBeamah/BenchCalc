import type { GasTemperatureUnit } from './gasFlow'

export type ThermalMediumId =
  | 'hydrogen'
  | 'argon'
  | 'methane'
  | 'nitrogen'
  | 'air'
  | 'water'
  | 'glycol50'
  | 'custom'

export interface ThermalMediumPreset {
  id: ThermalMediumId
  name: string
  phase: 'gas' | 'liquid'
  cpJKgK: number // J/(kg·K) near ambient/process
  molarMassKgMol?: number // for gases (SLPM/SCCM conversion)
  densityKgM3?: number // for liquids (L/min, GPM conversion)
}

export const THERMAL_MEDIA: ThermalMediumPreset[] = [
  { id: 'nitrogen', name: 'Nitrogen (N₂)', phase: 'gas', cpJKgK: 1040, molarMassKgMol: 0.0280134 },
  { id: 'hydrogen', name: 'Hydrogen (H₂)', phase: 'gas', cpJKgK: 14304, molarMassKgMol: 0.00201588 },
  { id: 'argon', name: 'Argon (Ar)', phase: 'gas', cpJKgK: 520.3, molarMassKgMol: 0.039948 },
  { id: 'methane', name: 'Methane (CH₄)', phase: 'gas', cpJKgK: 2226, molarMassKgMol: 0.0160425 },
  { id: 'air', name: 'Air (Dry)', phase: 'gas', cpJKgK: 1005, molarMassKgMol: 0.0289647 },
  { id: 'water', name: 'Water (Liquid)', phase: 'liquid', cpJKgK: 4184, densityKgM3: 998.2 },
  { id: 'glycol50', name: '50/50 Water-Glycol', phase: 'liquid', cpJKgK: 3350, densityKgM3: 1065 },
  { id: 'custom', name: 'Custom Fluid (Mass Flow)', phase: 'liquid', cpJKgK: 1000, densityKgM3: 1000 },
]

export const THERMAL_MEDIA_MAP: Record<ThermalMediumId, ThermalMediumPreset> = Object.fromEntries(
  THERMAL_MEDIA.map((m) => [m.id, m]),
) as Record<ThermalMediumId, ThermalMediumPreset>

export type ThermalFlowUnit = 'SLPM' | 'SCCM' | 'L_min' | 'GPM' | 'g_min' | 'kg_hr' | 'lb_hr'

const R_UNIVERSAL = 8.314462618
const P_ATM_PA = 101325
const T_STD_K = 273.15
const US_GAL_M3 = 0.003785411784
const W_PER_BTU_HR = 1055.05585262 / 3600

export interface ThermalPowerInput {
  mediumId: ThermalMediumId
  flowValue: number
  flowUnit: ThermalFlowUnit
  tempInValue: number
  tempOutValue: number
  tempUnit: GasTemperatureUnit
  efficiencyPct: number
  customCpJKgK?: number
}

export interface ThermalPowerOutput {
  powerW: number
  powerKW: number
  powerBtuHr: number
  requiredInputW: number
  requiredInputKW: number
  deltaTC: number
  deltaTF: number
  massFlowKgS: number
  massFlowGMin: number
  massFlowKgHr: number
  cpUsedJKgK: number
  mode: 'Heating' | 'Cooling' | 'Neutral'
}

function toKelvin(value: number, unit: GasTemperatureUnit): number {
  if (unit === 'C') return value + 273.15
  if (unit === 'F') return ((value - 32) * 5) / 9 + 273.15
  return value
}

export function computeThermalPower(input: ThermalPowerInput): ThermalPowerOutput | null {
  const medium = THERMAL_MEDIA_MAP[input.mediumId]
  if (!medium) return null

  const { flowValue, flowUnit, tempInValue, tempOutValue, tempUnit, efficiencyPct, customCpJKgK } = input
  if (
    !Number.isFinite(flowValue) ||
    !Number.isFinite(tempInValue) ||
    !Number.isFinite(tempOutValue) ||
    !Number.isFinite(efficiencyPct) ||
    flowValue < 0 ||
    efficiencyPct <= 0
  ) {
    return null
  }

  const cpUsedJKgK = input.mediumId === 'custom' ? (customCpJKgK ?? 0) : medium.cpJKgK
  if (!Number.isFinite(cpUsedJKgK) || cpUsedJKgK <= 0) return null

  const tInK = toKelvin(tempInValue, tempUnit)
  const tOutK = toKelvin(tempOutValue, tempUnit)
  if (tInK <= 0 || tOutK <= 0) return null

  let massFlowKgS: number
  switch (flowUnit) {
    case 'SLPM': {
      const m = medium.molarMassKgMol ?? 0.0289647
      const rhoStd = (P_ATM_PA * m) / (R_UNIVERSAL * T_STD_K)
      massFlowKgS = ((flowValue * 1e-3) / 60) * rhoStd
      break
    }
    case 'SCCM': {
      const m = medium.molarMassKgMol ?? 0.0289647
      const rhoStd = (P_ATM_PA * m) / (R_UNIVERSAL * T_STD_K)
      massFlowKgS = ((flowValue * 1e-6) / 60) * rhoStd
      break
    }
    case 'L_min': {
      const rho = medium.densityKgM3 ?? 1000
      massFlowKgS = ((flowValue * 1e-3) / 60) * rho
      break
    }
    case 'GPM': {
      const rho = medium.densityKgM3 ?? 1000
      massFlowKgS = ((flowValue * US_GAL_M3) / 60) * rho
      break
    }
    case 'g_min':
      massFlowKgS = (flowValue * 1e-3) / 60
      break
    case 'kg_hr':
      massFlowKgS = flowValue / 3600
      break
    case 'lb_hr':
      massFlowKgS = (flowValue * 0.45359237) / 3600
      break
  }

  const deltaTC = tOutK - tInK
  const deltaTF = deltaTC * 1.8
  const powerW = Math.abs(massFlowKgS * cpUsedJKgK * deltaTC)
  const requiredInputW = powerW / (efficiencyPct / 100)

  let mode: 'Heating' | 'Cooling' | 'Neutral' = 'Neutral'
  if (deltaTC > 1e-9) mode = 'Heating'
  else if (deltaTC < -1e-9) mode = 'Cooling'

  return {
    powerW,
    powerKW: powerW / 1000,
    powerBtuHr: powerW / W_PER_BTU_HR,
    requiredInputW,
    requiredInputKW: requiredInputW / 1000,
    deltaTC,
    deltaTF,
    massFlowKgS,
    massFlowGMin: massFlowKgS * 1000 * 60,
    massFlowKgHr: massFlowKgS * 3600,
    cpUsedJKgK,
    mode,
  }
}
