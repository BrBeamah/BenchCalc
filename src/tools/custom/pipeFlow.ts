export interface FluidPreset {
  id: string
  name: string
  densityKgM3: number // kg/m³
  viscosityPaS: number // Pa·s (1 cP = 0.001 Pa·s)
  note: string
}

export const FLUID_PRESETS: FluidPreset[] = [
  {
    id: 'water-20c',
    name: 'Water (20 °C)',
    densityKgM3: 998.2,
    viscosityPaS: 0.001002,
    note: '1.002 cP',
  },
  {
    id: 'air-20c',
    name: 'Air (20 °C, 1 atm)',
    densityKgM3: 1.204,
    viscosityPaS: 1.813e-5,
    note: '0.0181 cP',
  },
  {
    id: 'iso46-oil',
    name: 'Hydraulic Oil (ISO VG 46, 40 °C)',
    densityKgM3: 870,
    viscosityPaS: 0.04,
    note: '40 cP',
  },
  {
    id: 'ethanol-20c',
    name: 'Ethanol (20 °C)',
    densityKgM3: 789,
    viscosityPaS: 0.00119,
    note: '1.19 cP',
  },
  {
    id: 'custom',
    name: 'Custom Fluid',
    densityKgM3: 1000,
    viscosityPaS: 0.001,
    note: 'user defined',
  },
]

export type PipeFlowUnit = 'L_min' | 'GPM' | 'm3_hr' | 'mL_min' | 'CFM'
export type PipeDiameterUnit = 'mm' | 'in'

const FLOW_TO_M3_S: Record<PipeFlowUnit, number> = {
  L_min: 1e-3 / 60,
  GPM: 0.003785411784 / 60,
  m3_hr: 1 / 3600,
  mL_min: 1e-6 / 60,
  CFM: 0.028316846592 / 60,
}

const DIAM_TO_M: Record<PipeDiameterUnit, number> = {
  mm: 1e-3,
  in: 0.0254,
}

export interface PipeFlowInput {
  flowValue: number
  flowUnit: PipeFlowUnit
  diameterValue: number
  diameterUnit: PipeDiameterUnit
  densityKgM3: number
  viscosityPaS: number
}

export type FlowRegime = 'Laminar' | 'Transitional' | 'Turbulent'

export interface PipeFlowOutput {
  areaM2: number
  areaMm2: number
  areaIn2: number
  velocityMS: number
  velocityFtS: number
  massFlowKgHr: number
  massFlowLbHr: number
  reynolds: number
  regime: FlowRegime
  dynamicPressurePa: number
  dynamicPressurePsi: number
}

export function computePipeFlow(input: PipeFlowInput): PipeFlowOutput | null {
  const { flowValue, flowUnit, diameterValue, diameterUnit, densityKgM3, viscosityPaS } = input
  if (
    !Number.isFinite(flowValue) ||
    !Number.isFinite(diameterValue) ||
    !Number.isFinite(densityKgM3) ||
    !Number.isFinite(viscosityPaS) ||
    flowValue < 0 ||
    diameterValue <= 0 ||
    densityKgM3 <= 0 ||
    viscosityPaS <= 0
  ) {
    return null
  }

  const qM3S = flowValue * FLOW_TO_M3_S[flowUnit]
  const dM = diameterValue * DIAM_TO_M[diameterUnit]
  const areaM2 = (Math.PI * dM * dM) / 4
  const velocityMS = qM3S / areaM2
  const velocityFtS = velocityMS / 0.3048
  const massFlowKgS = qM3S * densityKgM3
  const massFlowKgHr = massFlowKgS * 3600
  const massFlowLbHr = massFlowKgHr / 0.45359237
  const reynolds = (densityKgM3 * velocityMS * dM) / viscosityPaS

  let regime: FlowRegime = 'Turbulent'
  if (reynolds < 2300) regime = 'Laminar'
  else if (reynolds <= 4000) regime = 'Transitional'

  const dynamicPressurePa = 0.5 * densityKgM3 * velocityMS * velocityMS
  const dynamicPressurePsi = dynamicPressurePa / 6894.757293168361

  return {
    areaM2,
    areaMm2: areaM2 * 1e6,
    areaIn2: areaM2 / (0.0254 * 0.0254),
    velocityMS,
    velocityFtS,
    massFlowKgHr,
    massFlowLbHr,
    reynolds,
    regime,
    dynamicPressurePa,
    dynamicPressurePsi,
  }
}
