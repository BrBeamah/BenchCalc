export interface TriangleInput {
  a?: number | null
  b?: number | null
  c?: number | null
  /** Angles in degrees (opposite to sides a, b, c respectively) */
  A?: number | null
  B?: number | null
  C?: number | null
}

export interface TriangleSolution {
  a: number
  b: number
  c: number
  A: number // degrees
  B: number // degrees
  C: number // degrees
  area: number
  perimeter: number
  heightC: number // altitude to side c
  kind: 'Right' | 'Acute' | 'Obtuse'
  caseUsed: 'SSS' | 'SAS' | 'ASA' | 'AAS' | 'SSA'
  ambiguousNote?: string
}

export type TriangleSolveResult =
  | { ok: true; solution: TriangleSolution }
  | { ok: false; message: string }

const DEG2RAD = Math.PI / 180
const RAD2DEG = 180 / Math.PI
const EPS = 1e-7

function validPos(v: number | null | undefined): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0
}

function finalize(
  a: number,
  b: number,
  c: number,
  A: number,
  B: number,
  C: number,
  caseUsed: TriangleSolution['caseUsed'],
  ambiguousNote?: string,
): TriangleSolveResult {
  if (
    !Number.isFinite(a) ||
    !Number.isFinite(b) ||
    !Number.isFinite(c) ||
    !Number.isFinite(A) ||
    !Number.isFinite(B) ||
    !Number.isFinite(C) ||
    a <= EPS ||
    b <= EPS ||
    c <= EPS ||
    A <= EPS ||
    B <= EPS ||
    C <= EPS
  ) {
    return { ok: false, message: 'No valid triangle exists for these values.' }
  }
  if (a + b <= c + EPS || a + c <= b + EPS || b + c <= a + EPS) {
    return { ok: false, message: 'Side lengths violate the triangle inequality (a + b > c).' }
  }
  if (Math.abs(A + B + C - 180) > 0.05) {
    return { ok: false, message: 'Angles must sum to 180°.' }
  }

  const perimeter = a + b + c
  const s = perimeter / 2
  const area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)))
  const heightC = (2 * area) / c

  const maxAngle = Math.max(A, B, C)
  let kind: TriangleSolution['kind'] = 'Acute'
  if (Math.abs(maxAngle - 90) < 0.05) kind = 'Right'
  else if (maxAngle > 90) kind = 'Obtuse'

  return {
    ok: true,
    solution: { a, b, c, A, B, C, area, perimeter, heightC, kind, caseUsed, ambiguousNote },
  }
}

function clampCos(x: number): number {
  return Math.max(-1, Math.min(1, x))
}

export function solveTriangle(input: TriangleInput): TriangleSolveResult {
  const hasA = validPos(input.a)
  const hasB = validPos(input.b)
  const hasC = validPos(input.c)
  const hasAngA = validPos(input.A)
  const hasAngB = validPos(input.B)
  const hasAngC = validPos(input.C)

  const sideCount = (hasA ? 1 : 0) + (hasB ? 1 : 0) + (hasC ? 1 : 0)
  const angleCount = (hasAngA ? 1 : 0) + (hasAngB ? 1 : 0) + (hasAngC ? 1 : 0)
  const total = sideCount + angleCount

  if (total < 3) {
    return { ok: false, message: `Enter ${3 - total} more value${3 - total === 1 ? '' : 's'} (at least 1 side).` }
  }
  if (total > 3) {
    return { ok: false, message: 'Enter exactly 3 known values (clear extra fields).' }
  }
  if (sideCount === 0) {
    return { ok: false, message: 'At least 1 side length is required to determine scale.' }
  }

  const aIn = hasA ? input.a! : 0
  const bIn = hasB ? input.b! : 0
  const cIn = hasC ? input.c! : 0
  const AIn = hasAngA ? input.A! : 0
  const BIn = hasAngB ? input.B! : 0
  const CIn = hasAngC ? input.C! : 0

  if (AIn >= 180 || BIn >= 180 || CIn >= 180) {
    return { ok: false, message: 'Each angle must be less than 180°.' }
  }

  // Case 1: SSS (3 sides)
  if (sideCount === 3) {
    if (aIn + bIn <= cIn || aIn + cIn <= bIn || bIn + cIn <= aIn) {
      return { ok: false, message: 'Side lengths cannot form a closed triangle.' }
    }
    const A = Math.acos(clampCos((bIn * bIn + cIn * cIn - aIn * aIn) / (2 * bIn * cIn))) * RAD2DEG
    const B = Math.acos(clampCos((aIn * aIn + cIn * cIn - bIn * bIn) / (2 * aIn * cIn))) * RAD2DEG
    const C = 180 - A - B
    return finalize(aIn, bIn, cIn, A, B, C, 'SSS')
  }

  // Case 2: 2 angles + 1 side (ASA or AAS)
  if (angleCount === 2 && sideCount === 1) {
    let A = AIn
    let B = BIn
    let C = CIn
    if (!hasAngA) A = 180 - B - C
    if (!hasAngB) B = 180 - A - C
    if (!hasAngC) C = 180 - A - B
    if (A <= 0 || B <= 0 || C <= 0) {
      return { ok: false, message: 'The two entered angles must sum to less than 180°.' }
    }

    const isASA =
      (hasA && hasAngB && hasAngC) ||
      (hasB && hasAngA && hasAngC) ||
      (hasC && hasAngA && hasAngB)

    let ratio = 0
    if (hasA) ratio = aIn / Math.sin(A * DEG2RAD)
    else if (hasB) ratio = bIn / Math.sin(B * DEG2RAD)
    else ratio = cIn / Math.sin(C * DEG2RAD)

    const a = hasA ? aIn : ratio * Math.sin(A * DEG2RAD)
    const b = hasB ? bIn : ratio * Math.sin(B * DEG2RAD)
    const c = hasC ? cIn : ratio * Math.sin(C * DEG2RAD)
    return finalize(a, b, c, A, B, C, isASA ? 'ASA' : 'AAS')
  }

  // Case 3: 2 sides + 1 angle (SAS or SSA)
  if (sideCount === 2 && angleCount === 1) {
    // Subcase 3a: SAS (included angle between the two known sides)
    if (hasB && hasC && hasAngA) {
      const a = Math.sqrt(bIn * bIn + cIn * cIn - 2 * bIn * cIn * Math.cos(AIn * DEG2RAD))
      const B = Math.acos(clampCos((a * a + cIn * cIn - bIn * bIn) / (2 * a * cIn))) * RAD2DEG
      return finalize(a, bIn, cIn, AIn, B, 180 - AIn - B, 'SAS')
    }
    if (hasA && hasC && hasAngB) {
      const b = Math.sqrt(aIn * aIn + cIn * cIn - 2 * aIn * cIn * Math.cos(BIn * DEG2RAD))
      const A = Math.acos(clampCos((b * b + cIn * cIn - aIn * aIn) / (2 * b * cIn))) * RAD2DEG
      return finalize(aIn, b, cIn, A, BIn, 180 - A - BIn, 'SAS')
    }
    if (hasA && hasB && hasAngC) {
      const c = Math.sqrt(aIn * aIn + bIn * bIn - 2 * aIn * bIn * Math.cos(CIn * DEG2RAD))
      const A = Math.acos(clampCos((bIn * bIn + c * c - aIn * aIn) / (2 * bIn * c))) * RAD2DEG
      return finalize(aIn, bIn, c, A, 180 - A - CIn, CIn, 'SAS')
    }

    // Subcase 3b: SSA (angle opposite one of the two known sides)
    const solveSSA = (
      sOpp: number,
      angOpp: number,
      sAdj: number,
    ): { angAdj: number; angThird: number; sThird: number; ambiguous?: string } | null => {
      const sinAdj = (sAdj * Math.sin(angOpp * DEG2RAD)) / sOpp
      if (sinAdj > 1 + 1e-6) return null
      const clamped = Math.min(1, sinAdj)
      const angAdj1 = Math.asin(clamped) * RAD2DEG
      const angThird1 = 180 - angOpp - angAdj1
      if (angThird1 <= EPS) return null
      const sThird1 = (sOpp * Math.sin(angThird1 * DEG2RAD)) / Math.sin(angOpp * DEG2RAD)

      // Check for ambiguous second solution (obtuse angle)
      const angAdj2 = 180 - angAdj1
      const angThird2 = 180 - angOpp - angAdj2
      let ambiguous: string | undefined
      if (Math.abs(angAdj2 - angAdj1) > 0.1 && angThird2 > EPS) {
        const sThird2 = (sOpp * Math.sin(angThird2 * DEG2RAD)) / Math.sin(angOpp * DEG2RAD)
        ambiguous = `SSA has a 2nd obtuse solution (angle ${angAdj2.toFixed(1)}°, 3rd side ${sThird2.toFixed(3)}).`
      }
      return { angAdj: angAdj1, angThird: angThird1, sThird: sThird1, ambiguous }
    }

    if (hasA && hasAngA && hasB) {
      const r = solveSSA(aIn, AIn, bIn)
      if (!r) return { ok: false, message: 'No triangle exists for these SSA dimensions.' }
      return finalize(aIn, bIn, r.sThird, AIn, r.angAdj, r.angThird, 'SSA', r.ambiguous)
    }
    if (hasA && hasAngA && hasC) {
      const r = solveSSA(aIn, AIn, cIn)
      if (!r) return { ok: false, message: 'No triangle exists for these SSA dimensions.' }
      return finalize(aIn, r.sThird, cIn, AIn, r.angThird, r.angAdj, 'SSA', r.ambiguous)
    }
    if (hasB && hasAngB && hasA) {
      const r = solveSSA(bIn, BIn, aIn)
      if (!r) return { ok: false, message: 'No triangle exists for these SSA dimensions.' }
      return finalize(aIn, bIn, r.sThird, r.angAdj, BIn, r.angThird, 'SSA', r.ambiguous)
    }
    if (hasB && hasAngB && hasC) {
      const r = solveSSA(bIn, BIn, cIn)
      if (!r) return { ok: false, message: 'No triangle exists for these SSA dimensions.' }
      return finalize(r.sThird, bIn, cIn, r.angThird, BIn, r.angAdj, 'SSA', r.ambiguous)
    }
    if (hasC && hasAngC && hasA) {
      const r = solveSSA(cIn, CIn, aIn)
      if (!r) return { ok: false, message: 'No triangle exists for these SSA dimensions.' }
      return finalize(aIn, r.sThird, cIn, r.angAdj, r.angThird, CIn, 'SSA', r.ambiguous)
    }
    if (hasC && hasAngC && hasB) {
      const r = solveSSA(cIn, CIn, bIn)
      if (!r) return { ok: false, message: 'No triangle exists for these SSA dimensions.' }
      return finalize(r.sThird, bIn, cIn, r.angThird, r.angAdj, CIn, 'SSA', r.ambiguous)
    }
  }

  return { ok: false, message: 'Enter 3 valid values (at least 1 side).' }
}
