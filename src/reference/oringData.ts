export interface OringRow {
  dash: string // e.g. '-010'
  dashNum: number
  series: '000' | '100' | '200' | '300' | '400'
  csIn: number
  idIn: number
  odIn: number
  csMm: number
  idMm: number
  odMm: number
  common: boolean
}

function makeOring(
  dashNum: number,
  series: OringRow['series'],
  csIn: number,
  idIn: number,
  common: boolean,
): OringRow {
  const odIn = idIn + 2 * csIn
  return {
    dash: `-${String(dashNum).padStart(3, '0')}`,
    dashNum,
    series,
    csIn: Number(csIn.toFixed(4)),
    idIn: Number(idIn.toFixed(4)),
    odIn: Number(odIn.toFixed(4)),
    csMm: Number((csIn * 25.4).toFixed(2)),
    idMm: Number((idIn * 25.4).toFixed(2)),
    odMm: Number((odIn * 25.4).toFixed(2)),
    common,
  }
}

function buildAs568Table(): OringRow[] {
  const rows: OringRow[] = []

  // Special small 000 series (-001 to -005)
  const small000: [number, number, number][] = [
    [1, 0.04, 0.029],
    [2, 0.05, 0.042],
    [3, 0.06, 0.056],
    [4, 0.07, 0.07],
    [5, 0.07, 0.101],
  ]
  for (const [d, cs, id] of small000) {
    rows.push(makeOring(d, '000', cs, id, false))
  }

  // -006 to -012 (CS = 0.070", ID starts 0.114" in 1/32" steps)
  for (let d = 6; d <= 12; d++) {
    const id = 0.114 + (d - 6) * 0.03125
    // Exact AS568 values are 0.114, 0.145, 0.176, 0.208, 0.239, 0.301, 0.364
    const exactId =
      d <= 10 ? 0.114 + (d - 6) * 0.03125 : 0.301 + (d - 11) * 0.0625
    rows.push(makeOring(d, '000', 0.07, exactId, true))
    void id
  }
  // -013 to -028 (CS = 0.070", 1/16" steps from 0.426")
  for (let d = 13; d <= 28; d++) {
    rows.push(makeOring(d, '000', 0.07, 0.426 + (d - 13) * 0.0625, true))
  }
  // -029 to -045 (CS = 0.070", 1/8" steps from 1.489")
  for (let d = 29; d <= 45; d++) {
    rows.push(makeOring(d, '000', 0.07, 1.489 + (d - 29) * 0.125, d <= 45))
  }
  // -046 to -050 (CS = 0.070", 1/4" steps from 4.239")
  for (let d = 46; d <= 50; d++) {
    rows.push(makeOring(d, '000', 0.07, 4.239 + (d - 46) * 0.25, true))
  }

  // 100 series (CS = 0.103")
  // -102 to -109: 0.049" to 0.299" in ~1/32" steps
  const s102: [number, number][] = [
    [102, 0.049], [103, 0.081], [104, 0.112], [105, 0.143],
    [106, 0.174], [107, 0.206], [108, 0.237], [109, 0.299],
  ]
  for (const [d, id] of s102) {
    rows.push(makeOring(d, '100', 0.103, id, d >= 104))
  }
  // -110 to -149: 1/16" steps starting at 0.362"
  for (let d = 110; d <= 149; d++) {
    rows.push(makeOring(d, '100', 0.103, 0.362 + (d - 110) * 0.0625, true))
  }
  // -150 to -163: 1/8" steps starting at 2.862"
  for (let d = 150; d <= 163; d++) {
    rows.push(makeOring(d, '100', 0.103, 2.862 + (d - 150) * 0.125, d <= 160))
  }
  // -164 to -178: 1/4" steps starting at 6.237"
  for (let d = 164; d <= 178; d++) {
    rows.push(makeOring(d, '100', 0.103, 6.237 + (d - 164) * 0.25, false))
  }

  // 200 series (CS = 0.139")
  // -201 to -222: 1/16" steps starting at 0.171"
  for (let d = 201; d <= 222; d++) {
    rows.push(makeOring(d, '200', 0.139, 0.171 + (d - 201) * 0.0625, d >= 204))
  }
  // -223 to -247: 1/8" steps starting at 1.609"
  for (let d = 223; d <= 247; d++) {
    rows.push(makeOring(d, '200', 0.139, 1.609 + (d - 223) * 0.125, d <= 240))
  }
  // -248 to -274: 1/4" steps starting at 4.734"
  for (let d = 248; d <= 274; d++) {
    rows.push(makeOring(d, '200', 0.139, 4.734 + (d - 248) * 0.25, false))
  }
  // -275 to -284: 1/2" & 1" steps starting at 10.484"
  for (let d = 275; d <= 281; d++) {
    rows.push(makeOring(d, '200', 0.139, 10.484 + (d - 275) * 0.5, false))
  }
  for (let d = 282; d <= 284; d++) {
    rows.push(makeOring(d, '200', 0.139, 14.984 + (d - 282) * 1.0, false))
  }

  // 300 series (CS = 0.210")
  // -309 to -324: 1/16" steps starting at 0.412"
  for (let d = 309; d <= 324; d++) {
    rows.push(makeOring(d, '300', 0.21, 0.412 + (d - 309) * 0.0625, false))
  }
  // -325 to -349: 1/8" steps starting at 1.475"
  for (let d = 325; d <= 349; d++) {
    rows.push(makeOring(d, '300', 0.21, 1.475 + (d - 325) * 0.125, true))
  }
  // -350 to -377: 1/4" steps starting at 4.600"
  for (let d = 350; d <= 377; d++) {
    rows.push(makeOring(d, '300', 0.21, 4.6 + (d - 350) * 0.25, d === 350))
  }
  // -378 to -395: 1/2" & 1" steps
  for (let d = 378; d <= 385; d++) {
    rows.push(makeOring(d, '300', 0.21, 10.475 + (d - 378) * 0.5, false))
  }
  for (let d = 386; d <= 395; d++) {
    rows.push(makeOring(d, '300', 0.21, 16.975 + (d - 386) * 1.0, false))
  }

  // 400 series (CS = 0.275")
  // -425 to -452: 1/4" steps starting at 4.475"
  for (let d = 425; d <= 452; d++) {
    rows.push(makeOring(d, '400', 0.275, 4.475 + (d - 425) * 0.25, false))
  }
  // -453 to -460: 1/2" steps starting at 11.975"
  for (let d = 453; d <= 460; d++) {
    rows.push(makeOring(d, '400', 0.275, 11.975 + (d - 453) * 0.5, false))
  }
  // -461 to -475: 1" steps starting at 15.975"
  for (let d = 461; d <= 475; d++) {
    rows.push(makeOring(d, '400', 0.275, 15.975 + (d - 461) * 1.0, false))
  }

  return rows
}

export const AS568_ORINGS: OringRow[] = buildAs568Table()

export type OringMountMethod = 'radial' | 'face' | 'sliding' | 'rotary'

export interface OringGrooveSpec {
  method: OringMountMethod
  label: string
  glandDepthMinMm: number
  glandDepthMaxMm: number
  glandDepthMinIn: number
  glandDepthMaxIn: number
  glandWidthMinMm: number
  glandWidthMaxMm: number
  glandWidthMinIn: number
  glandWidthMaxIn: number
  squeezeMinPct: number
  squeezeMaxPct: number
  fillPct: number
  maxDiametralClearanceMm: number
  surfaceFinishRaUm: string
  designNote: string
}

/**
 * Parker O-Ring Handbook (ORD 5700) standard groove sizing based on cross-section & mounting method.
 */
export function computeOringGroove(oring: OringRow, method: OringMountMethod): OringGrooveSpec {
  const cs = oring.csMm
  let squeezeMin: number
  let squeezeMax: number
  let widthFactorMin: number
  let widthFactorMax: number
  let maxClearMm: number
  let finishRa: string
  let label: string
  let designNote: string

  switch (method) {
    case 'radial':
      label = 'Static Radial (Piston / Bore)'
      squeezeMin = 0.16
      squeezeMax = 0.24
      widthFactorMin = 1.32
      widthFactorMax = 1.42
      maxClearMm = cs <= 1.8 ? 0.1 : cs <= 2.7 ? 0.13 : 0.18
      finishRa = '0.8 µm (32 µin) Ra'
      designNote = '16–24% squeeze; ~75% gland fill. Use backup rings above 1500 psi.'
      break
    case 'face':
      label = 'Static Face Seal (Axial)'
      squeezeMin = 0.2
      squeezeMax = 0.28
      widthFactorMin = 1.36
      widthFactorMax = 1.48
      maxClearMm = 0.05
      finishRa = '0.4–0.8 µm (16–32 µin) Ra'
      designNote = 'Internal pressure: seat O-ring OD against groove OD. Vacuum/external: seat ID against groove ID.'
      break
    case 'sliding':
      label = 'Dynamic Reciprocating (Sliding)'
      squeezeMin = 0.1
      squeezeMax = 0.16
      widthFactorMin = 1.35
      widthFactorMax = 1.48
      maxClearMm = cs <= 1.8 ? 0.08 : cs <= 2.7 ? 0.1 : 0.13
      finishRa = '0.2–0.4 µm (8–16 µin) Ra'
      designNote = 'Lower squeeze reduces friction & wear. Polish mating rod/bore and chamfer lead-in 15–20°.'
      break
    case 'rotary':
      label = 'Dynamic Rotary (Rotational)'
      squeezeMin = 0.05
      squeezeMax = 0.1
      widthFactorMin = 1.1
      widthFactorMax = 1.18
      maxClearMm = 0.08
      finishRa = '0.2–0.4 µm (8–16 µin) Ra'
      designNote = 'Keep O-ring slightly compressed (0–2% peripheral) on shaft to prevent Gow-Joule heating; max ~1.5 m/s.'
      break
  }

  const depthMinMm = cs * (1 - squeezeMax)
  const depthMaxMm = cs * (1 - squeezeMin)
  const widthMinMm = cs * widthFactorMin
  const widthMaxMm = cs * widthFactorMax

  const oringArea = (Math.PI * cs * cs) / 4
  const nomGlandArea = ((depthMinMm + depthMaxMm) / 2) * ((widthMinMm + widthMaxMm) / 2)
  const fillPct = (oringArea / nomGlandArea) * 100

  return {
    method,
    label,
    glandDepthMinMm: Number(depthMinMm.toFixed(2)),
    glandDepthMaxMm: Number(depthMaxMm.toFixed(2)),
    glandDepthMinIn: Number((depthMinMm / 25.4).toFixed(4)),
    glandDepthMaxIn: Number((depthMaxMm / 25.4).toFixed(4)),
    glandWidthMinMm: Number(widthMinMm.toFixed(2)),
    glandWidthMaxMm: Number(widthMaxMm.toFixed(2)),
    glandWidthMinIn: Number((widthMinMm / 25.4).toFixed(4)),
    glandWidthMaxIn: Number((widthMaxMm / 25.4).toFixed(4)),
    squeezeMinPct: Math.round(squeezeMin * 100),
    squeezeMaxPct: Math.round(squeezeMax * 100),
    fillPct: Math.round(fillPct),
    maxDiametralClearanceMm: maxClearMm,
    surfaceFinishRaUm: finishRa,
    designNote,
  }
}
