export type PipeTubeGroup = 'swagelok_in' | 'swagelok_mm' | 'asme_pipe'

export interface PipeTubeRow {
  group: PipeTubeGroup
  label: string
  scheduleOrWall: string
  odIn: number
  wallIn: number
  idIn: number
  odMm: number
  wallMm: number
  idMm: number
  areaMm2: number
  areaIn2: number
}

function fromInch(
  group: PipeTubeGroup,
  label: string,
  scheduleOrWall: string,
  odIn: number,
  wallIn: number,
): PipeTubeRow {
  const idIn = odIn - 2 * wallIn
  const odMm = odIn * 25.4
  const wallMm = wallIn * 25.4
  const idMm = idIn * 25.4
  return {
    group,
    label,
    scheduleOrWall,
    odIn: Number(odIn.toFixed(4)),
    wallIn: Number(wallIn.toFixed(4)),
    idIn: Number(idIn.toFixed(4)),
    odMm: Number(odMm.toFixed(2)),
    wallMm: Number(wallMm.toFixed(2)),
    idMm: Number(idMm.toFixed(2)),
    areaMm2: Number(((Math.PI * idMm * idMm) / 4).toFixed(2)),
    areaIn2: Number(((Math.PI * idIn * idIn) / 4).toFixed(4)),
  }
}

function fromMm(label: string, wallMm: number, odMm: number): PipeTubeRow {
  const idMm = odMm - 2 * wallMm
  const odIn = odMm / 25.4
  const wallIn = wallMm / 25.4
  const idIn = idMm / 25.4
  return {
    group: 'swagelok_mm',
    label,
    scheduleOrWall: `${wallMm} mm wall`,
    odIn: Number(odIn.toFixed(4)),
    wallIn: Number(wallIn.toFixed(4)),
    idIn: Number(idIn.toFixed(4)),
    odMm: Number(odMm.toFixed(2)),
    wallMm: Number(wallMm.toFixed(2)),
    idMm: Number(idMm.toFixed(2)),
    areaMm2: Number(((Math.PI * idMm * idMm) / 4).toFixed(2)),
    areaIn2: Number(((Math.PI * idIn * idIn) / 4).toFixed(4)),
  }
}

export const PIPE_TUBE_DATA: PipeTubeRow[] = [
  // Swagelok Fractional Instrumentation Tubing
  fromInch('swagelok_in', '1/16" Tube', '0.014" wall', 0.0625, 0.014),
  fromInch('swagelok_in', '1/16" Tube', '0.020" wall', 0.0625, 0.02),
  fromInch('swagelok_in', '1/8" Tube', '0.028" wall', 0.125, 0.028),
  fromInch('swagelok_in', '1/8" Tube', '0.035" wall', 0.125, 0.035),
  fromInch('swagelok_in', '3/16" Tube', '0.035" wall', 0.1875, 0.035),
  fromInch('swagelok_in', '1/4" Tube', '0.028" wall', 0.25, 0.028),
  fromInch('swagelok_in', '1/4" Tube', '0.035" wall', 0.25, 0.035),
  fromInch('swagelok_in', '1/4" Tube', '0.049" wall', 0.25, 0.049),
  fromInch('swagelok_in', '1/4" Tube', '0.065" wall', 0.25, 0.065),
  fromInch('swagelok_in', '3/8" Tube', '0.035" wall', 0.375, 0.035),
  fromInch('swagelok_in', '3/8" Tube', '0.049" wall', 0.375, 0.049),
  fromInch('swagelok_in', '3/8" Tube', '0.065" wall', 0.375, 0.065),
  fromInch('swagelok_in', '1/2" Tube', '0.035" wall', 0.5, 0.035),
  fromInch('swagelok_in', '1/2" Tube', '0.049" wall', 0.5, 0.049),
  fromInch('swagelok_in', '1/2" Tube', '0.065" wall', 0.5, 0.065),
  fromInch('swagelok_in', '5/8" Tube', '0.049" wall', 0.625, 0.049),
  fromInch('swagelok_in', '5/8" Tube', '0.065" wall', 0.625, 0.065),
  fromInch('swagelok_in', '3/4" Tube', '0.049" wall', 0.75, 0.049),
  fromInch('swagelok_in', '3/4" Tube', '0.065" wall', 0.75, 0.065),
  fromInch('swagelok_in', '3/4" Tube', '0.083" wall', 0.75, 0.083),
  fromInch('swagelok_in', '1" Tube', '0.065" wall', 1.0, 0.065),
  fromInch('swagelok_in', '1" Tube', '0.083" wall', 1.0, 0.083),
  fromInch('swagelok_in', '1" Tube', '0.095" wall', 1.0, 0.095),
  fromInch('swagelok_in', '1-1/2" Tube', '0.065" wall', 1.5, 0.065),
  fromInch('swagelok_in', '2" Tube', '0.065" wall', 2.0, 0.065),

  // Swagelok Metric Instrumentation Tubing
  fromMm('3 mm Tube', 0.8, 3),
  fromMm('6 mm Tube', 1.0, 6),
  fromMm('6 mm Tube', 1.5, 6),
  fromMm('8 mm Tube', 1.0, 8),
  fromMm('8 mm Tube', 1.5, 8),
  fromMm('10 mm Tube', 1.0, 10),
  fromMm('10 mm Tube', 1.5, 10),
  fromMm('12 mm Tube', 1.0, 12),
  fromMm('12 mm Tube', 1.5, 12),
  fromMm('12 mm Tube', 2.0, 12),
  fromMm('16 mm Tube', 1.5, 16),
  fromMm('18 mm Tube', 1.5, 18),
  fromMm('20 mm Tube', 2.0, 20),
  fromMm('25 mm Tube', 2.0, 25),

  // ASME B36.10 / B36.19 Nominal Pipe Size (Sch 10S, 40, 80, 160)
  fromInch('asme_pipe', '1/8" NPS', 'Sch 40', 0.405, 0.068),
  fromInch('asme_pipe', '1/8" NPS', 'Sch 80', 0.405, 0.095),
  fromInch('asme_pipe', '1/4" NPS', 'Sch 10S', 0.54, 0.065),
  fromInch('asme_pipe', '1/4" NPS', 'Sch 40', 0.54, 0.088),
  fromInch('asme_pipe', '1/4" NPS', 'Sch 80', 0.54, 0.119),
  fromInch('asme_pipe', '3/8" NPS', 'Sch 10S', 0.675, 0.065),
  fromInch('asme_pipe', '3/8" NPS', 'Sch 40', 0.675, 0.091),
  fromInch('asme_pipe', '3/8" NPS', 'Sch 80', 0.675, 0.126),
  fromInch('asme_pipe', '1/2" NPS', 'Sch 10S', 0.84, 0.083),
  fromInch('asme_pipe', '1/2" NPS', 'Sch 40', 0.84, 0.109),
  fromInch('asme_pipe', '1/2" NPS', 'Sch 80', 0.84, 0.147),
  fromInch('asme_pipe', '1/2" NPS', 'Sch 160', 0.84, 0.188),
  fromInch('asme_pipe', '3/4" NPS', 'Sch 10S', 1.05, 0.083),
  fromInch('asme_pipe', '3/4" NPS', 'Sch 40', 1.05, 0.113),
  fromInch('asme_pipe', '3/4" NPS', 'Sch 80', 1.05, 0.154),
  fromInch('asme_pipe', '3/4" NPS', 'Sch 160', 1.05, 0.219),
  fromInch('asme_pipe', '1" NPS', 'Sch 10S', 1.315, 0.109),
  fromInch('asme_pipe', '1" NPS', 'Sch 40', 1.315, 0.133),
  fromInch('asme_pipe', '1" NPS', 'Sch 80', 1.315, 0.179),
  fromInch('asme_pipe', '1" NPS', 'Sch 160', 1.315, 0.25),
  fromInch('asme_pipe', '1-1/2" NPS', 'Sch 10S', 1.9, 0.109),
  fromInch('asme_pipe', '1-1/2" NPS', 'Sch 40', 1.9, 0.145),
  fromInch('asme_pipe', '1-1/2" NPS', 'Sch 80', 1.9, 0.2),
  fromInch('asme_pipe', '1-1/2" NPS', 'Sch 160', 1.9, 0.281),
  fromInch('asme_pipe', '2" NPS', 'Sch 10S', 2.375, 0.109),
  fromInch('asme_pipe', '2" NPS', 'Sch 40', 2.375, 0.154),
  fromInch('asme_pipe', '2" NPS', 'Sch 80', 2.375, 0.218),
  fromInch('asme_pipe', '2" NPS', 'Sch 160', 2.375, 0.344),
  fromInch('asme_pipe', '3" NPS', 'Sch 10S', 3.5, 0.12),
  fromInch('asme_pipe', '3" NPS', 'Sch 40', 3.5, 0.216),
  fromInch('asme_pipe', '3" NPS', 'Sch 80', 3.5, 0.3),
  fromInch('asme_pipe', '4" NPS', 'Sch 10S', 4.5, 0.12),
  fromInch('asme_pipe', '4" NPS', 'Sch 40', 4.5, 0.237),
  fromInch('asme_pipe', '4" NPS', 'Sch 80', 4.5, 0.337),
  fromInch('asme_pipe', '6" NPS', 'Sch 10S', 6.625, 0.134),
  fromInch('asme_pipe', '6" NPS', 'Sch 40', 6.625, 0.28),
  fromInch('asme_pipe', '6" NPS', 'Sch 80', 6.625, 0.432),
]
