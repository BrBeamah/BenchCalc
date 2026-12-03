import {
  GAS_MAP,
  gasViscosityPaS,
  wilkeMixtureViscosity,
  type GasDiameterUnit,
  type GasId,
  type GasMassFlowUnit,
  type GasPressureUnit,
  type GasTemperatureUnit,
} from './gasFlow'

export type ConvectionRegime = 'Forced' | 'Mixed' | 'Natural'
export type ThermalDirection = 'Heated Wall' | 'Cooled Wall' | 'Isothermal'

/** Isobaric specific heat Cp (J/(kg·K)) for each supported gas species */
export const GAS_CP_J_KG_K: Record<GasId, number> = {
  hydrogen: 14304,
  argon: 520.3,
  methane: 2226,
  nitrogen: 1040,
  air: 1005,
}

const R_UNIVERSAL = 8.314462618 // J/(mol·K)
const P_ATM_PA = 101325 // Pa (1 atm)
const T_STD_K = 273.15 // K (0 °C STP for SLPM / SCCM)
const G_ACCEL = 9.80665 // m/s²
const PA_PER_PSI = 6894.757293168361
const PA_PER_INH2O = 249.08891 // Pa (4 °C)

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

export interface RichardsonStreamInput {
  gasId: GasId
  flowValue: number
  flowUnit: GasMassFlowUnit
  tempValue: number
  tempUnit: GasTemperatureUnit
}

export interface RichardsonInput {
  streams: RichardsonStreamInput[]
  gaugePressureValue: number
  gaugePressureUnit: GasPressureUnit
  wallTempValue: number
  wallTempUnit: GasTemperatureUnit
  diameterValue: number
  diameterUnit: GasDiameterUnit
  useCustomLength?: boolean
  customLengthValue?: number
  customLengthUnit?: GasDiameterUnit
}

export interface RichardsonComponentSummary {
  gasId: GasId
  formula: string
  moleFraction: number
  massFraction: number
  massFlowKgS: number
}

export interface RichardsonTarget01 {
  /** Flow scale multiplier k = sqrt(Ri / 0.1) at fixed temperatures */
  flowScaleFactor: number
  /** Total standard flow rate (SLPM) needed at same temperatures for Ri = 0.1 */
  requiredSlpm: number
  /** Total actual flow rate (LPM) needed at same temperatures for Ri = 0.1 */
  requiredActualLpm: number
  /** Total mass flow rate (g/min) needed at same temperatures for Ri = 0.1 */
  requiredMassFlowGMin: number
  /** Bulk velocity (m/s) needed at same temperatures for Ri = 0.1 */
  requiredVelocityMS: number
  /** Avg inlet temperature T_mix (K) needed at same flow rates for Ri = 0.1 (null if unreachable on branch) */
  requiredTMixK: number | null
  requiredTMixC: number | null
  requiredTMixF: number | null
  tempNote: string
}

export interface RichardsonOutput {
  richardson: number
  grashof: number
  reynolds: number
  regime: ConvectionRegime
  thermalDirection: ThermalDirection
  tMixK: number
  tMixC: number
  tMixF: number
  tWallK: number
  tWallC: number
  tWallF: number
  tFilmK: number
  tFilmC: number
  tFilmF: number
  deltaTK: number
  betaPerK: number
  velocityMS: number
  velocityFtS: number
  characteristicLengthM: number
  characteristicLengthMm: number
  densityMixKgM3: number
  densityFilmKgM3: number
  densityWallKgM3: number
  viscosityFilmPaS: number
  kinematicViscosityFilmM2S: number
  cpMixJKgK: number
  molarMassKgMol: number
  massFlowKgS: number
  massFlowGMin: number
  totalSlpm: number
  actualFlowLpm: number
  components: RichardsonComponentSummary[]
  targetRi01: RichardsonTarget01
}

function toKelvin(value: number, unit: GasTemperatureUnit): number {
  if (unit === 'C') return value + 273.15
  if (unit === 'F') return ((value - 32) * 5) / 9 + 273.15
  return value
}

function kelvinToC(k: number): number {
  return k - 273.15
}

function kelvinToF(k: number): number {
  return ((k - 273.15) * 9) / 5 + 32
}

function streamToMassFlowKgS(gasId: GasId, value: number, unit: GasMassFlowUnit): number {
  const gas = GAS_MAP[gasId]
  const stdDensityKgM3 = (P_ATM_PA * gas.molarMassKgMol) / (R_UNIVERSAL * T_STD_K)
  switch (unit) {
    case 'SLPM':
      return ((value * 1e-3) / 60) * stdDensityKgM3
    case 'SCCM':
      return ((value * 1e-6) / 60) * stdDensityKgM3
    case 'g_min':
      return (value * 1e-3) / 60
    case 'g_s':
      return value * 1e-3
    case 'kg_hr':
      return value / 3600
    case 'lb_hr':
      return (value * 0.45359237) / 3600
  }
}

/**
 * Computes the mixed-convection Richardson number (Ri = Gr / Re²) for an adiabatic
 * blend of constituent gas streams of varying species, flow rates, and temperatures
 * flowing through a circular tube/reactor against a wall/reference temperature T_wall.
 */
export function computeRichardson(input: RichardsonInput): RichardsonOutput | null {
  const {
    streams,
    gaugePressureValue,
    gaugePressureUnit,
    wallTempValue,
    wallTempUnit,
    diameterValue,
    diameterUnit,
    useCustomLength = false,
    customLengthValue,
    customLengthUnit = 'mm',
  } = input

  if (!streams || streams.length === 0) return null

  if (
    !Number.isFinite(gaugePressureValue) ||
    !Number.isFinite(wallTempValue) ||
    !Number.isFinite(diameterValue) ||
    diameterValue <= 0
  ) {
    return null
  }

  const pAbsPa = P_ATM_PA + gaugePressureValue * PRESSURE_TO_PA[gaugePressureUnit]
  const tWallK = toKelvin(wallTempValue, wallTempUnit)
  const diameterM = diameterValue * DIAM_TO_M[diameterUnit]

  if (pAbsPa <= 0 || tWallK <= 0 || diameterM <= 0) return null

  let charLengthM = diameterM
  if (useCustomLength) {
    if (customLengthValue === undefined || !Number.isFinite(customLengthValue) || customLengthValue <= 0) {
      return null
    }
    charLengthM = customLengthValue * DIAM_TO_M[customLengthUnit]
    if (charLengthM <= 0) return null
  }

  // Aggregate streams for adiabatic mixing:
  // T_mix = sum(m_dot_i * Cp_i * T_i) / sum(m_dot_i * Cp_i)
  const speciesTotals = new Map<GasId, { massKgS: number; molS: number }>()
  let totalMassKgS = 0
  let totalMolS = 0
  let totalHeatCapRateWK = 0
  let totalEnthalpyRateW = 0

  for (const s of streams) {
    const gas = GAS_MAP[s.gasId]
    if (!gas) return null
    if (!Number.isFinite(s.flowValue) || s.flowValue < 0) return null
    if (!Number.isFinite(s.tempValue)) return null

    const tStreamK = toKelvin(s.tempValue, s.tempUnit)
    if (tStreamK <= 0) return null

    const massKgS = streamToMassFlowKgS(s.gasId, s.flowValue, s.flowUnit)
    const molS = massKgS / gas.molarMassKgMol
    const cp = GAS_CP_J_KG_K[s.gasId]
    const heatCapRate = massKgS * cp

    totalMassKgS += massKgS
    totalMolS += molS
    totalHeatCapRateWK += heatCapRate
    totalEnthalpyRateW += heatCapRate * tStreamK

    const prev = speciesTotals.get(s.gasId) ?? { massKgS: 0, molS: 0 }
    speciesTotals.set(s.gasId, {
      massKgS: prev.massKgS + massKgS,
      molS: prev.molS + molS,
    })
  }

  if (totalMassKgS <= 0 || totalMolS <= 0 || totalHeatCapRateWK <= 0) return null

  const tMixK = totalEnthalpyRateW / totalHeatCapRateWK
  if (tMixK <= 0) return null

  const molarMassKgMol = totalMassKgS / totalMolS
  const cpMixJKgK = totalHeatCapRateWK / totalMassKgS

  const components: RichardsonComponentSummary[] = []
  const wilkeInputs: { moleFraction: number; molarMassKgMol: number; viscosityPaS: number }[] = []

  const tFilmK = 0.5 * (tMixK + tWallK)

  for (const [gasId, totals] of speciesTotals.entries()) {
    if (totals.molS <= 0) continue
    const gas = GAS_MAP[gasId]
    const moleFraction = totals.molS / totalMolS
    const massFraction = totals.massKgS / totalMassKgS
    components.push({
      gasId,
      formula: gas.formula,
      moleFraction,
      massFraction,
      massFlowKgS: totals.massKgS,
    })
    wilkeInputs.push({
      moleFraction,
      molarMassKgMol: gas.molarMassKgMol,
      viscosityPaS: gasViscosityPaS(gas, tFilmK),
    })
  }
  components.sort((a, b) => b.moleFraction - a.moleFraction)

  // Densities (ideal gas)
  const densityMixKgM3 = (pAbsPa * molarMassKgMol) / (R_UNIVERSAL * tMixK)
  const densityFilmKgM3 = (pAbsPa * molarMassKgMol) / (R_UNIVERSAL * tFilmK)
  const densityWallKgM3 = (pAbsPa * molarMassKgMol) / (R_UNIVERSAL * tWallK)

  // Film dynamic and kinematic viscosity via Wilke's mixing rule
  const viscosityFilmPaS = wilkeMixtureViscosity(wilkeInputs)
  const kinematicViscosityFilmM2S = viscosityFilmPaS / densityFilmKgM3

  // Bulk volumetric flow & velocity at mixed gas conditions (P_abs, T_mix)
  const areaM2 = (Math.PI * diameterM * diameterM) / 4
  const actualFlowM3S = totalMassKgS / densityMixKgM3
  const velocityMS = actualFlowM3S / areaM2
  const velocityFtS = velocityMS / 0.3048

  if (velocityMS <= 0 || kinematicViscosityFilmM2S <= 0) return null

  const stdFlowM3S = (totalMolS * R_UNIVERSAL * T_STD_K) / P_ATM_PA
  const totalSlpm = stdFlowM3S * 60 * 1e3
  const actualFlowLpm = actualFlowM3S * 60 * 1e3

  // Mixed convection dimensionless groups
  const deltaTK = tWallK - tMixK
  const absDeltaTK = Math.abs(deltaTK)
  const betaPerK = 1 / tFilmK

  const reynolds = (velocityMS * charLengthM) / kinematicViscosityFilmM2S
  const grashof =
    (G_ACCEL * betaPerK * absDeltaTK * Math.pow(charLengthM, 3)) /
    (kinematicViscosityFilmM2S * kinematicViscosityFilmM2S)
  const richardson = grashof / (reynolds * reynolds)

  let regime: ConvectionRegime = 'Mixed'
  if (richardson < 0.1) regime = 'Forced'
  else if (richardson > 10) regime = 'Natural'

  let thermalDirection: ThermalDirection = 'Isothermal'
  if (deltaTK > 1e-6) thermalDirection = 'Heated Wall'
  else if (deltaTK < -1e-6) thermalDirection = 'Cooled Wall'

  // Target calculations for Ri = 0.1 (Forced / Mixed convection boundary)
  const RI_TARGET = 0.1
  const flowScaleFactor = Math.sqrt(richardson / RI_TARGET)
  const requiredSlpm = totalSlpm * flowScaleFactor
  const requiredActualLpm = actualFlowLpm * flowScaleFactor
  const requiredMassFlowGMin = totalMassKgS * 60 * 1e3 * flowScaleFactor
  const requiredVelocityMS = velocityMS * flowScaleFactor

  // Solve for avg inlet temperature T_mix (K) at fixed molar/mass flow rates so Ri(T) = 0.1
  // Since U(T) = cU * T and beta(T) = 2 / (T + tWallK):
  // Ri(T) = (2 * g * L / cU^2) * |tWallK - T| / (T^2 * (T + tWallK))
  const cU = velocityMS / tMixK
  const riOfT = (tK: number): number =>
    ((2 * G_ACCEL * charLengthM) / (cU * cU)) * (Math.abs(tWallK - tK) / (tK * tK * (tK + tWallK)))

  let requiredTMixK: number | null = null
  let tempNote = ''

  if (thermalDirection !== 'Cooled Wall') {
    // Heated wall (T_mix < T_wall) or Isothermal: Ri(T) is strictly decreasing on (0, T_wall]
    let lo = 1e-3
    while (riOfT(lo) < RI_TARGET && lo > 1e-9) lo *= 0.1
    let hi = tWallK
    for (let i = 0; i < 70; i++) {
      const mid = 0.5 * (lo + hi)
      if (riOfT(mid) > RI_TARGET) lo = mid
      else hi = mid
    }
    requiredTMixK = 0.5 * (lo + hi)
    if (richardson > RI_TARGET) {
      tempNote = 'Preheat avg inlet gas to reach Ri = 0.1'
    } else if (richardson < RI_TARGET) {
      tempNote = 'Already Ri < 0.1 (min inlet temp before mixed)'
    } else {
      tempNote = 'At Ri = 0.1 threshold'
    }
  } else {
    // Cooled wall (T_mix > T_wall): Ri(T) peaks at T_peak = phi * T_wall (phi = (1+sqrt(5))/2)
    const tPeak = ((1 + Math.sqrt(5)) / 2) * tWallK
    const riPeak = riOfT(tPeak)
    if (riPeak < RI_TARGET) {
      requiredTMixK = null
      tempNote = 'Always Ri < 0.1 for any T_mix > T_wall at this flow'
    } else {
      // Solve closest root on [tWallK, tPeak] where Ri rises from 0 to riPeak
      let lo = tWallK
      let hi = tPeak
      for (let i = 0; i < 70; i++) {
        const mid = 0.5 * (lo + hi)
        if (riOfT(mid) < RI_TARGET) lo = mid
        else hi = mid
      }
      requiredTMixK = 0.5 * (lo + hi)
      if (richardson > RI_TARGET) {
        tempNote = 'Cool avg inlet gas toward T_wall to reach Ri = 0.1'
      } else {
        tempNote = 'Already Ri < 0.1 (max inlet temp before mixed)'
      }
    }
  }

  return {
    richardson,
    grashof,
    reynolds,
    regime,
    thermalDirection,
    tMixK,
    tMixC: kelvinToC(tMixK),
    tMixF: kelvinToF(tMixK),
    tWallK,
    tWallC: kelvinToC(tWallK),
    tWallF: kelvinToF(tWallK),
    tFilmK,
    tFilmC: kelvinToC(tFilmK),
    tFilmF: kelvinToF(tFilmK),
    deltaTK,
    betaPerK,
    velocityMS,
    velocityFtS,
    characteristicLengthM: charLengthM,
    characteristicLengthMm: charLengthM * 1e3,
    densityMixKgM3,
    densityFilmKgM3,
    densityWallKgM3,
    viscosityFilmPaS,
    kinematicViscosityFilmM2S,
    cpMixJKgK,
    molarMassKgMol,
    massFlowKgS: totalMassKgS,
    massFlowGMin: totalMassKgS * 60 * 1e3,
    totalSlpm,
    actualFlowLpm,
    components,
    targetRi01: {
      flowScaleFactor,
      requiredSlpm,
      requiredActualLpm,
      requiredMassFlowGMin,
      requiredVelocityMS,
      requiredTMixK,
      requiredTMixC: requiredTMixK !== null ? kelvinToC(requiredTMixK) : null,
      requiredTMixF: requiredTMixK !== null ? kelvinToF(requiredTMixK) : null,
      tempNote,
    },
  }
}
