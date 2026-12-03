import type { FlowRegime } from './pipeFlow'

export type GasId = 'hydrogen' | 'argon' | 'methane' | 'nitrogen' | 'air'

export interface GasPreset {
  id: GasId
  name: string
  formula: string
  molarMassKgMol: number // kg/mol
  /** Reference dynamic viscosity at T0 (Pa·s) for Sutherland's law */
  mu0PaS: number
  /** Reference temperature T0 (K) for Sutherland's law */
  t0K: number
  /** Sutherland's constant S (K) */
  sutherlandK: number
  /** Ratio of specific heats Cp/Cv (approx. near ambient) */
  gamma: number
}

export const GAS_PRESETS: GasPreset[] = [
  {
    id: 'hydrogen',
    name: 'Hydrogen (H₂)',
    formula: 'H₂',
    molarMassKgMol: 0.00201588,
    mu0PaS: 8.76e-6,
    t0K: 293.15,
    sutherlandK: 72,
    gamma: 1.405,
  },
  {
    id: 'argon',
    name: 'Argon (Ar)',
    formula: 'Ar',
    molarMassKgMol: 0.039948,
    mu0PaS: 2.228e-5,
    t0K: 293.15,
    sutherlandK: 144,
    gamma: 1.667,
  },
  {
    id: 'methane',
    name: 'Methane (CH₄)',
    formula: 'CH₄',
    molarMassKgMol: 0.0160425,
    mu0PaS: 1.095e-5,
    t0K: 293.15,
    sutherlandK: 169,
    gamma: 1.304,
  },
  {
    id: 'nitrogen',
    name: 'Nitrogen (N₂)',
    formula: 'N₂',
    molarMassKgMol: 0.0280134,
    mu0PaS: 1.758e-5,
    t0K: 293.15,
    sutherlandK: 111,
    gamma: 1.4,
  },
  {
    id: 'air',
    name: 'Air (Dry)',
    formula: 'Air',
    molarMassKgMol: 0.0289647,
    mu0PaS: 1.813e-5,
    t0K: 293.15,
    sutherlandK: 110.4,
    gamma: 1.4,
  },
]

export const GAS_MAP: Record<GasId, GasPreset> = Object.fromEntries(
  GAS_PRESETS.map((g) => [g.id, g]),
) as Record<GasId, GasPreset>

export type GasPressureUnit = 'psig' | 'barg' | 'kPag' | 'MPag' | 'inH2Og'
export type GasMassFlowUnit = 'SLPM' | 'SCCM' | 'g_min' | 'g_s' | 'kg_hr' | 'lb_hr'
export type GasTemperatureUnit = 'C' | 'F' | 'K'
export type GasDiameterUnit = 'mm' | 'in'
export type GasLengthUnit = 'm' | 'ft' | 'in' | 'mm'

const R_UNIVERSAL = 8.314462618 // J/(mol·K)
const P_ATM_PA = 101325 // Pa (1 atm)
const T_STD_K = 273.15 // K (0 °C STP for SLPM / SCCM)
const PA_PER_PSI = 6894.757293168361
const PA_PER_INH2O = 249.08891 // Pa (4 °C)
const DEFAULT_ROUGHNESS_MM = 0.0015 // Drawn stainless steel tubing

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

const LENGTH_TO_M: Record<GasLengthUnit, number> = {
  m: 1,
  ft: 0.3048,
  in: 0.0254,
  mm: 1e-3,
}

export interface GasStreamInput {
  gasId: GasId
  massFlowValue: number
  massFlowUnit: GasMassFlowUnit
}

export interface GasFlowInput {
  streams: GasStreamInput[]
  gaugePressureValue: number
  gaugePressureUnit: GasPressureUnit
  temperatureValue: number
  temperatureUnit: GasTemperatureUnit
  diameterValue: number
  diameterUnit: GasDiameterUnit
  lengthValue: number
  lengthUnit: GasLengthUnit
  roughnessMm?: number
}

export interface GasComponentFraction {
  gasId: GasId
  formula: string
  moleFraction: number
  massFraction: number
  massFlowKgS: number
}

export interface GasFlowOutput {
  backpressurePa: number
  backpressureKPa: number
  backpressurePsi: number
  backpressureBar: number
  inletGaugePressurePa: number
  inletGaugePressureKPa: number
  inletGaugePressurePsi: number
  velocityMS: number
  velocityFtS: number
  mach: number
  reynolds: number
  regime: FlowRegime
  frictionFactor: number
  molarMassKgMol: number
  densityKgM3: number
  viscosityPaS: number
  massFlowKgS: number
  massFlowGMin: number
  massFlowKgHr: number
  totalSlpm: number
  actualFlowLpm: number
  components: GasComponentFraction[]
}

function toKelvin(value: number, unit: GasTemperatureUnit): number {
  if (unit === 'C') return value + 273.15
  if (unit === 'F') return ((value - 32) * 5) / 9 + 273.15
  return value
}

/** Dynamic viscosity via Sutherland's law (Pa·s) */
export function gasViscosityPaS(gas: GasPreset, temperatureK: number): number {
  return (
    gas.mu0PaS *
    Math.pow(temperatureK / gas.t0K, 1.5) *
    ((gas.t0K + gas.sutherlandK) / (temperatureK + gas.sutherlandK))
  )
}

/** Wilke's mixing rule for multicomponent ideal gas dynamic viscosity (Pa·s) */
export function wilkeMixtureViscosity(
  components: { moleFraction: number; molarMassKgMol: number; viscosityPaS: number }[],
): number {
  if (components.length === 1) return components[0].viscosityPaS
  let muMix = 0
  for (let i = 0; i < components.length; i++) {
    const ci = components[i]
    if (ci.moleFraction <= 0) continue
    let denom = 0
    for (let j = 0; j < components.length; j++) {
      const cj = components[j]
      if (cj.moleFraction <= 0) continue
      if (i === j) {
        denom += cj.moleFraction
      } else {
        const muRatio = Math.sqrt(ci.viscosityPaS / cj.viscosityPaS)
        const mRatioQuarter = Math.pow(cj.molarMassKgMol / ci.molarMassKgMol, 0.25)
        const num = Math.pow(1 + muRatio * mRatioQuarter, 2)
        const den = Math.sqrt(8 * (1 + ci.molarMassKgMol / cj.molarMassKgMol))
        denom += cj.moleFraction * (num / den)
      }
    }
    muMix += (ci.moleFraction * ci.viscosityPaS) / denom
  }
  return muMix
}

/** Darcy friction factor: 64/Re for laminar, Haaland explicit correlation for turbulent/transitional */
function darcyFrictionFactor(reynolds: number, relativeRoughness: number): number {
  if (reynolds <= 0) return 0
  if (reynolds < 2300) {
    return 64 / reynolds
  }
  const term = Math.pow(relativeRoughness / 3.7, 1.11) + 6.9 / reynolds
  const invSqrtF = -1.8 * Math.log10(term)
  return 1 / (invSqrtF * invSqrtF)
}

function streamToMassFlowKgS(gas: GasPreset, value: number, unit: GasMassFlowUnit): number {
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

export function computeGasFlow(input: GasFlowInput): GasFlowOutput | null {
  const {
    streams,
    gaugePressureValue,
    gaugePressureUnit,
    temperatureValue,
    temperatureUnit,
    diameterValue,
    diameterUnit,
    lengthValue,
    lengthUnit,
    roughnessMm = DEFAULT_ROUGHNESS_MM,
  } = input

  if (!streams || streams.length === 0) return null

  if (
    !Number.isFinite(gaugePressureValue) ||
    !Number.isFinite(temperatureValue) ||
    !Number.isFinite(diameterValue) ||
    !Number.isFinite(lengthValue) ||
    !Number.isFinite(roughnessMm) ||
    diameterValue <= 0 ||
    lengthValue < 0 ||
    roughnessMm < 0
  ) {
    return null
  }

  const temperatureK = toKelvin(temperatureValue, temperatureUnit)
  if (temperatureK <= 0) return null

  const gaugePressurePa = gaugePressureValue * PRESSURE_TO_PA[gaugePressureUnit]
  const absPressurePa = gaugePressurePa + P_ATM_PA
  if (absPressurePa <= 0) return null

  // Aggregate duplicate gases so mole fractions and Wilke mixing are exact
  const byGas = new Map<GasId, { gas: GasPreset; massFlowKgS: number; molarFlowMolS: number }>()
  for (const s of streams) {
    const gas = GAS_MAP[s.gasId]
    if (!gas || !Number.isFinite(s.massFlowValue) || s.massFlowValue < 0) {
      return null
    }
    const mDot = streamToMassFlowKgS(gas, s.massFlowValue, s.massFlowUnit)
    const nDot = mDot / gas.molarMassKgMol
    const prev = byGas.get(s.gasId)
    if (prev) {
      prev.massFlowKgS += mDot
      prev.molarFlowMolS += nDot
    } else {
      byGas.set(s.gasId, { gas, massFlowKgS: mDot, molarFlowMolS: nDot })
    }
  }

  let totalMassFlowKgS = 0
  let totalMolarFlowMolS = 0
  for (const entry of byGas.values()) {
    totalMassFlowKgS += entry.massFlowKgS
    totalMolarFlowMolS += entry.molarFlowMolS
  }

  const firstGas = GAS_MAP[streams[0].gasId]
  const components: GasComponentFraction[] = []
  let molarMassKgMol: number
  let viscosityPaS: number
  let gammaMix: number

  if (totalMolarFlowMolS > 0) {
    const wilkeInputs: { moleFraction: number; molarMassKgMol: number; viscosityPaS: number }[] = []
    let cpOverR = 0
    for (const entry of byGas.values()) {
      const y = entry.molarFlowMolS / totalMolarFlowMolS
      const w = totalMassFlowKgS > 0 ? entry.massFlowKgS / totalMassFlowKgS : 0
      components.push({
        gasId: entry.gas.id,
        formula: entry.gas.formula,
        moleFraction: y,
        massFraction: w,
        massFlowKgS: entry.massFlowKgS,
      })
      wilkeInputs.push({
        moleFraction: y,
        molarMassKgMol: entry.gas.molarMassKgMol,
        viscosityPaS: gasViscosityPaS(entry.gas, temperatureK),
      })
      cpOverR += y * (entry.gas.gamma / (entry.gas.gamma - 1))
    }
    molarMassKgMol = totalMassFlowKgS / totalMolarFlowMolS
    viscosityPaS = wilkeMixtureViscosity(wilkeInputs)
    gammaMix = cpOverR / (cpOverR - 1)
  } else {
    components.push({
      gasId: firstGas.id,
      formula: firstGas.formula,
      moleFraction: 1,
      massFraction: 1,
      massFlowKgS: 0,
    })
    molarMassKgMol = firstGas.molarMassKgMol
    viscosityPaS = gasViscosityPaS(firstGas, temperatureK)
    gammaMix = firstGas.gamma
  }

  // Operating mixture density (ideal gas law)
  const densityKgM3 = (absPressurePa * molarMassKgMol) / (R_UNIVERSAL * temperatureK)

  const dM = diameterValue * DIAM_TO_M[diameterUnit]
  const lM = lengthValue * LENGTH_TO_M[lengthUnit]
  const areaM2 = (Math.PI * dM * dM) / 4

  const actualFlowM3S = totalMassFlowKgS / densityKgM3
  const velocityMS = actualFlowM3S / areaM2
  const velocityFtS = velocityMS / 0.3048

  const speedOfSoundMS = Math.sqrt((gammaMix * R_UNIVERSAL * temperatureK) / molarMassKgMol)
  const mach = velocityMS / speedOfSoundMS

  const reynolds = (densityKgM3 * velocityMS * dM) / viscosityPaS

  let regime: FlowRegime = 'Turbulent'
  if (reynolds < 2300) regime = 'Laminar'
  else if (reynolds <= 4000) regime = 'Transitional'

  const relativeRoughness = (roughnessMm * 1e-3) / dM
  const frictionFactor = darcyFrictionFactor(reynolds, relativeRoughness)

  // Isothermal compressible Darcy-Weisbach pipe flow:
  // P1^2 - P2^2 = f * (L / D) * (m_dot / A)^2 * (R * T / M_mix)
  const massFlux = totalMassFlowKgS / areaM2
  const p2Sq = absPressurePa * absPressurePa
  const deltaPSqTerm =
    frictionFactor * (lM / dM) * massFlux * massFlux * ((R_UNIVERSAL * temperatureK) / molarMassKgMol)
  const inletAbsPressurePa = Math.sqrt(p2Sq + deltaPSqTerm)
  const backpressurePa = inletAbsPressurePa - absPressurePa
  const inletGaugePressurePa = inletAbsPressurePa - P_ATM_PA

  // Total equivalent SLPM at STP (0 °C, 1 atm)
  const totalSlpm = ((totalMolarFlowMolS * R_UNIVERSAL * T_STD_K) / P_ATM_PA) * 1000 * 60

  return {
    backpressurePa,
    backpressureKPa: backpressurePa / 1000,
    backpressurePsi: backpressurePa / PA_PER_PSI,
    backpressureBar: backpressurePa / 1e5,
    inletGaugePressurePa,
    inletGaugePressureKPa: inletGaugePressurePa / 1000,
    inletGaugePressurePsi: inletGaugePressurePa / PA_PER_PSI,
    velocityMS,
    velocityFtS,
    mach,
    reynolds,
    regime,
    frictionFactor,
    molarMassKgMol,
    densityKgM3,
    viscosityPaS,
    massFlowKgS: totalMassFlowKgS,
    massFlowGMin: totalMassFlowKgS * 1000 * 60,
    massFlowKgHr: totalMassFlowKgS * 3600,
    totalSlpm,
    actualFlowLpm: actualFlowM3S * 1000 * 60,
    components,
  }
}
