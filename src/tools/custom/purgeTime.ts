import type { GasPressureUnit, GasTemperatureUnit } from './gasFlow'

export type PurgeVolumeUnit = 'L' | 'mL' | 'ft3' | 'in3' | 'gal'
export type PurgeFlowUnit = 'SLPM' | 'SCCM' | 'L_min' | 'SCFM'
export type TargetResidualUnit = 'pct' | 'ppm'

const P_ATM_PA = 101325
const T_STD_K = 273.15
const PA_PER_PSI = 6894.757293168361
const PA_PER_INH2O = 249.08891

const VOL_TO_L: Record<PurgeVolumeUnit, number> = {
  L: 1,
  mL: 1e-3,
  ft3: 28.316846592,
  in3: 0.016387064,
  gal: 3.785411784,
}

const PRESSURE_TO_PA: Record<GasPressureUnit, number> = {
  psig: PA_PER_PSI,
  barg: 1e5,
  kPag: 1e3,
  MPag: 1e6,
  inH2Og: PA_PER_INH2O,
}

function toKelvin(value: number, unit: GasTemperatureUnit): number {
  if (unit === 'C') return value + 273.15
  if (unit === 'F') return ((value - 32) * 5) / 9 + 273.15
  return value
}

export interface PurgeTimeInput {
  volumeValue: number
  volumeUnit: PurgeVolumeUnit
  flowValue: number
  flowUnit: PurgeFlowUnit
  gaugePressureValue: number
  gaugePressureUnit: GasPressureUnit
  temperatureValue: number
  temperatureUnit: GasTemperatureUnit
  targetResidualValue: number
  targetResidualUnit: TargetResidualUnit
}

export interface PurgeTimeOutput {
  residenceTimeMin: number
  residenceTimeSec: number
  volumeExchanges: number
  purgeTimeMin: number
  purgeTimeHr: number
  purgeTimeSec: number
  totalGasStdL: number
  totalGasStdFt3: number
  actualFlowLpm: number
}

export function computePurgeTime(input: PurgeTimeInput): PurgeTimeOutput | null {
  const {
    volumeValue,
    volumeUnit,
    flowValue,
    flowUnit,
    gaugePressureValue,
    gaugePressureUnit,
    temperatureValue,
    temperatureUnit,
    targetResidualValue,
    targetResidualUnit,
  } = input

  if (
    !Number.isFinite(volumeValue) ||
    !Number.isFinite(flowValue) ||
    !Number.isFinite(gaugePressureValue) ||
    !Number.isFinite(temperatureValue) ||
    !Number.isFinite(targetResidualValue) ||
    volumeValue <= 0 ||
    flowValue <= 0
  ) {
    return null
  }

  const tK = toKelvin(temperatureValue, temperatureUnit)
  if (tK <= 0) return null

  const pAbsPa = gaugePressureValue * PRESSURE_TO_PA[gaugePressureUnit] + P_ATM_PA
  if (pAbsPa <= 0) return null

  // Target residual fraction C/C0 must be strictly in (0, 1)
  const residualFraction =
    targetResidualUnit === 'pct' ? targetResidualValue / 100 : targetResidualValue / 1e6
  if (residualFraction <= 0 || residualFraction >= 1) return null

  const volumeL = volumeValue * VOL_TO_L[volumeUnit]

  // Convert flow to both STP (SLPM at 0 °C, 1 atm) and actual chamber L/min
  let slpm: number
  let actualFlowLpm: number
  const actualPerStd = (P_ATM_PA / pAbsPa) * (tK / T_STD_K)

  switch (flowUnit) {
    case 'SLPM':
      slpm = flowValue
      actualFlowLpm = slpm * actualPerStd
      break
    case 'SCCM':
      slpm = flowValue / 1000
      actualFlowLpm = slpm * actualPerStd
      break
    case 'SCFM':
      slpm = flowValue * 28.316846592 * (273.15 / 288.705556)
      actualFlowLpm = slpm * actualPerStd
      break
    case 'L_min':
      actualFlowLpm = flowValue
      slpm = actualFlowLpm / actualPerStd
      break
  }

  // Perfect-mixing CSTR dilution: C(t)/C0 = exp(-t / tau) => t = -tau * ln(C/C0)
  const residenceTimeMin = volumeL / actualFlowLpm
  const volumeExchanges = -Math.log(residualFraction)
  const purgeTimeMin = residenceTimeMin * volumeExchanges
  const totalGasStdL = slpm * purgeTimeMin

  return {
    residenceTimeMin,
    residenceTimeSec: residenceTimeMin * 60,
    volumeExchanges,
    purgeTimeMin,
    purgeTimeHr: purgeTimeMin / 60,
    purgeTimeSec: purgeTimeMin * 60,
    totalGasStdL,
    totalGasStdFt3: totalGasStdL / 28.316846592,
    actualFlowLpm,
  }
}
