export type OhmsPhaseMode = 'dc_1ph' | '3ph'
export type OhmsPairMode = 'V_R' | 'V_I' | 'V_P' | 'I_R' | 'P_R' | 'P_I'
export type AwgSize = '10' | '12' | '14' | '16' | '18' | '20' | '22'

/** Copper wire resistance in Ω per 1000 ft (NEC Ch. 9 Table 8, 25 °C) */
export const AWG_OHM_PER_KFT: Record<AwgSize, number> = {
  '10': 1.018,
  '12': 1.619,
  '14': 2.575,
  '16': 4.094,
  '18': 6.51,
  '20': 10.35,
  '22': 16.46,
}

export interface OhmsLawInput {
  phase: OhmsPhaseMode
  pair: OhmsPairMode
  aValue: number
  bValue: number
  /** One-way wire run length (optional, 0 disables voltage drop) */
  wireLengthValue: number
  wireLengthUnit: 'ft' | 'm'
  awg: AwgSize
}

export interface OhmsLawOutput {
  voltageV: number
  currentA: number
  resistanceOhm: number
  powerW: number
  powerKW: number
  voltageDropV: number
  voltageDropPct: number
}

export function computeOhmsLaw(input: OhmsLawInput): OhmsLawOutput | null {
  const { phase, pair, aValue, bValue, wireLengthValue, wireLengthUnit, awg } = input
  if (
    !Number.isFinite(aValue) ||
    !Number.isFinite(bValue) ||
    !Number.isFinite(wireLengthValue) ||
    aValue <= 0 ||
    bValue <= 0 ||
    wireLengthValue < 0
  ) {
    return null
  }

  // For 3-phase balanced resistive load: P = sqrt(3) * V_LL * I_L
  // Equivalent per-phase resistance R_ph = V_LN / I_L = V_LL / (sqrt(3) * I_L)
  const k = phase === '3ph' ? Math.sqrt(3) : 1

  let V = 0
  let I = 0
  let R = 0
  let P = 0

  switch (pair) {
    case 'V_R':
      V = aValue
      R = bValue
      I = V / (k * R)
      P = k * V * I
      break
    case 'V_I':
      V = aValue
      I = bValue
      R = V / (k * I)
      P = k * V * I
      break
    case 'V_P':
      V = aValue
      P = bValue
      I = P / (k * V)
      R = V / (k * I)
      break
    case 'I_R':
      I = aValue
      R = bValue
      V = k * I * R
      P = k * V * I
      break
    case 'P_R':
      P = aValue
      R = bValue
      I = Math.sqrt(P / (k * k * R))
      V = k * I * R
      break
    case 'P_I':
      P = aValue
      I = bValue
      V = P / (k * I)
      R = V / (k * I)
      break
  }

  const lengthFt = wireLengthUnit === 'ft' ? wireLengthValue : wireLengthValue / 0.3048
  const rPerFt = AWG_OHM_PER_KFT[awg] / 1000
  // DC / 1-ph round trip = 2 * L * R_ft * I; 3-ph line-to-line = sqrt(3) * L * R_ft * I
  const dropFactor = phase === '3ph' ? Math.sqrt(3) : 2
  const voltageDropV = dropFactor * lengthFt * rPerFt * I
  const voltageDropPct = V > 0 ? (voltageDropV / V) * 100 : 0

  return {
    voltageV: V,
    currentA: I,
    resistanceOhm: R,
    powerW: P,
    powerKW: P / 1000,
    voltageDropV,
    voltageDropPct,
  }
}
