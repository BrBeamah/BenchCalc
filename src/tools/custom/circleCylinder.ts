export type GeomLengthUnit = 'mm' | 'in' | 'm' | 'ft'

const TO_MM: Record<GeomLengthUnit, number> = {
  mm: 1,
  in: 25.4,
  m: 1000,
  ft: 304.8,
}

export interface CircleCylinderInput {
  odValue: number
  idValue: number
  lengthValue: number
  unit: GeomLengthUnit
}

export interface CircleCylinderOutput {
  odMm: number
  odIn: number
  outerRadiusMm: number
  outerRadiusIn: number
  circumferenceMm: number
  circumferenceIn: number
  wallMm: number
  wallIn: number
  areaMm2: number
  areaIn2: number
  isHollow: boolean
  hasLength: boolean
  volumeCm3: number // mL
  volumeL: number
  volumeIn3: number
  volumeGal: number
  outerSurfaceMm2: number
  outerSurfaceIn2: number
  totalSurfaceMm2: number
  totalSurfaceIn2: number
}

export function computeCircleCylinder(input: CircleCylinderInput): CircleCylinderOutput | null {
  const { odValue, idValue, lengthValue, unit } = input
  if (
    !Number.isFinite(odValue) ||
    !Number.isFinite(idValue) ||
    !Number.isFinite(lengthValue) ||
    odValue <= 0 ||
    idValue < 0 ||
    idValue >= odValue ||
    lengthValue < 0
  ) {
    return null
  }

  const scale = TO_MM[unit]
  const odMm = odValue * scale
  const idMm = idValue * scale
  const lenMm = lengthValue * scale

  const rOut = odMm / 2
  const rIn = idMm / 2
  const isHollow = idMm > 0
  const hasLength = lenMm > 0

  const circumferenceMm = Math.PI * odMm
  const wallMm = isHollow ? (odMm - idMm) / 2 : rOut
  const areaMm2 = Math.PI * (rOut * rOut - rIn * rIn)

  const volumeMm3 = areaMm2 * lenMm
  const volumeCm3 = volumeMm3 / 1000
  const volumeL = volumeCm3 / 1000
  const volumeIn3 = volumeMm3 / (25.4 * 25.4 * 25.4)
  const volumeGal = volumeL / 3.785411784

  const outerSurfaceMm2 = circumferenceMm * lenMm
  const innerSurfaceMm2 = isHollow ? Math.PI * idMm * lenMm : 0
  const totalSurfaceMm2 = outerSurfaceMm2 + innerSurfaceMm2 + 2 * areaMm2

  return {
    odMm,
    odIn: odMm / 25.4,
    outerRadiusMm: rOut,
    outerRadiusIn: rOut / 25.4,
    circumferenceMm,
    circumferenceIn: circumferenceMm / 25.4,
    wallMm,
    wallIn: wallMm / 25.4,
    areaMm2,
    areaIn2: areaMm2 / (25.4 * 25.4),
    isHollow,
    hasLength,
    volumeCm3,
    volumeL,
    volumeIn3,
    volumeGal,
    outerSurfaceMm2,
    outerSurfaceIn2: outerSurfaceMm2 / (25.4 * 25.4),
    totalSurfaceMm2,
    totalSurfaceIn2: totalSurfaceMm2 / (25.4 * 25.4),
  }
}
