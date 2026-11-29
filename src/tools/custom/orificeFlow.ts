import { GAS_MAP, type GasDiameterUnit, type GasId, type GasPressureUnit, type GasTemperatureUnit } from './gasFlow'

const R_UNIVERSAL = 8.314462618 // J/(mol·K)
const P_ATM_PA = 101325
const T_STD_K = 273.15 // STP 0 °C, 1 atm for SLPM
const PA_PER_PSI = 6894.757293168361
const PA_PER_INH2O = 249.08891
const M_AIR = 0.0289647 // kg/mol
// 1 SCFM (60 °F, 14.696 psia) -> SLPM (0 °C, 1 atm)
const SCFM_TO_SLPM = 28.316846592 * (273.15 / 288.705556)

const PRESSURE_TO_PA: Record<GasPressureUnit, number> = {
  psig: PA_PER_PSI,
  barg: 1e5,
  kPag: 1e3,
  MPag: 1e6,
  inH2Og: PA_PER_INH2O,
}

const DIAM_TO_M: Record<GasDiameterUnit, number> = {
  mm: 1e-3,
  in: 0.0254,
}

function toKelvin(value: number, unit: GasTemperatureUnit): number {
  if (unit === 'C') return value + 273.15
  if (unit === 'F') return ((value - 32) * 5) / 9 + 273.15
  return value
}

export type OrificeMode = 'orifice' | 'cv'

export interface OrificeFlowInput {
  mode: OrificeMode
  gasId: GasId
  upstreamPressureValue: number
  upstreamPressureUnit: GasPressureUnit
  downstreamPressureValue: number
  downstreamPressureUnit: GasPressureUnit
  temperatureValue: number
  temperatureUnit: GasTemperatureUnit
  /** Used when mode === 'orifice' */
  orificeDiameterValue: number
  orificeDiameterUnit: GasDiameterUnit
  dischargeCoeff: number
  /** Used when mode === 'cv' */
  cvValue: number
}

export interface OrificeFlowOutput {
  slpm: number
  scfm: number
  massFlowGMin: number
  massFlowKgHr: number
  isChoked: boolean
  pressureRatio: number
  criticalRatio: number
  deltaPPsi: number
  deltaPKPa: number
  equivalentCv: number
}

export function computeOrificeFlow(input: OrificeFlowInput): OrificeFlowOutput | null {
  const gas = GAS_MAP[input.gasId]
  if (!gas) return null

  const {
    mode,
    upstreamPressureValue,
    upstreamPressureUnit,
    downstreamPressureValue,
    downstreamPressureUnit,
    temperatureValue,
    temperatureUnit,
    orificeDiameterValue,
    orificeDiameterUnit,
    dischargeCoeff,
    cvValue,
  } = input

  if (
    !Number.isFinite(upstreamPressureValue) ||
    !Number.isFinite(downstreamPressureValue) ||
    !Number.isFinite(temperatureValue)
  ) {
    return null
  }

  const tK = toKelvin(temperatureValue, temperatureUnit)
  if (tK <= 0) return null

  const p1AbsPa = upstreamPressureValue * PRESSURE_TO_PA[upstreamPressureUnit] + P_ATM_PA
  const p2AbsPa = downstreamPressureValue * PRESSURE_TO_PA[downstreamPressureUnit] + P_ATM_PA
  if (p1AbsPa <= 0 || p2AbsPa <= 0 || p1AbsPa < p2AbsPa) return null

  const deltaPPa = p1AbsPa - p2AbsPa
  const pressureRatio = p2AbsPa / p1AbsPa
  const g = gas.gamma
  const criticalRatio =
    mode === 'orifice' ? Math.pow(2 / (g + 1), g / (g - 1)) : 0.5
  const isChoked = pressureRatio <= criticalRatio

  const stdDensity = (P_ATM_PA * gas.molarMassKgMol) / (R_UNIVERSAL * T_STD_K)
  const gg = gas.molarMassKgMol / M_AIR
  const tR = tK * 1.8
  const p1Psia = p1AbsPa / PA_PER_PSI
  const deltaPPsi = deltaPPa / PA_PER_PSI

  let massFlowKgS = 0
  let slpm = 0
  let scfm = 0
  let equivalentCv = 0

  if (mode === 'orifice') {
    if (
      !Number.isFinite(orificeDiameterValue) ||
      !Number.isFinite(dischargeCoeff) ||
      orificeDiameterValue <= 0 ||
      dischargeCoeff <= 0
    ) {
      return null
    }
    const dM = orificeDiameterValue * DIAM_TO_M[orificeDiameterUnit]
    const areaM2 = (Math.PI * dM * dM) / 4

    if (deltaPPa === 0) {
      massFlowKgS = 0
    } else if (isChoked) {
      const factor = Math.sqrt(
        ((g * gas.molarMassKgMol) / (R_UNIVERSAL * tK)) *
          Math.pow(2 / (g + 1), (g + 1) / (g - 1)),
      )
      massFlowKgS = dischargeCoeff * areaM2 * p1AbsPa * factor
    } else {
      const r = pressureRatio
      const term = Math.pow(r, 2 / g) - Math.pow(r, (g + 1) / g)
      const factor = Math.sqrt(((2 * gas.molarMassKgMol) / (R_UNIVERSAL * tK)) * (g / (g - 1)) * term)
      massFlowKgS = dischargeCoeff * areaM2 * p1AbsPa * factor
    }

    slpm = (massFlowKgS / stdDensity) * 1000 * 60
    scfm = slpm / SCFM_TO_SLPM
    // Back-calculate equivalent Swagelok Cv at same conditions
    const cvDenom = isChoked
      ? (0.47140452 * 22.67 * p1Psia) / Math.sqrt(gg * tR)
      : deltaPPsi > 0
        ? 22.67 * p1Psia * (1 - (2 * deltaPPsi) / (3 * p1Psia)) * Math.sqrt(deltaPPsi / (p1Psia * gg * tR))
        : 0
    equivalentCv = cvDenom > 0 ? scfm / cvDenom : 0
  } else {
    if (!Number.isFinite(cvValue) || cvValue <= 0) return null
    if (deltaPPsi === 0) {
      scfm = 0
    } else if (isChoked) {
      // Swagelok MS-06-84 choked gas Cv equation
      scfm = (0.47140452 * 22.67 * cvValue * p1Psia) / Math.sqrt(gg * tR)
    } else {
      scfm =
        22.67 *
        cvValue *
        p1Psia *
        (1 - (2 * deltaPPsi) / (3 * p1Psia)) *
        Math.sqrt(deltaPPsi / (p1Psia * gg * tR))
    }
    slpm = scfm * SCFM_TO_SLPM
    massFlowKgS = ((slpm * 1e-3) / 60) * stdDensity
    equivalentCv = cvValue
  }

  return {
    slpm,
    scfm,
    massFlowGMin: massFlowKgS * 1000 * 60,
    massFlowKgHr: massFlowKgS * 3600,
    isChoked,
    pressureRatio,
    criticalRatio,
    deltaPPsi,
    deltaPKPa: deltaPPa / 1000,
    equivalentCv,
  }
}
