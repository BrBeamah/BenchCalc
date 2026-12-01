export interface TapBoltRow {
  size: string
  system: 'metric' | 'imperial'
  series: string
  majorMm: number
  minorMm: number
  pitchMm: number
  tpi?: number
  cutTapDrill: string
  cutTapMm: number
  formTapDrill: string
  formTapMm: number
  closeClearMm: number
  freeClearMm: number
}

// Helper for metric ISO 68-1 60° threads: minor ≈ D - 1.08253 * P, 75% cut tap ≈ D - 0.97428 * P, form tap ≈ D - 0.5 * P
function mRow(
  size: string,
  series: 'Coarse' | 'Fine',
  majorMm: number,
  pitchMm: number,
  cutTapDrill: string,
  cutTapMm: number,
  formTapDrill: string,
  formTapMm: number,
  closeClearMm: number,
  freeClearMm: number,
): TapBoltRow {
  return {
    size,
    system: 'metric',
    series,
    majorMm,
    minorMm: Number((majorMm - 1.082532 * pitchMm).toFixed(3)),
    pitchMm,
    cutTapDrill,
    cutTapMm,
    formTapDrill,
    formTapMm,
    closeClearMm,
    freeClearMm,
  }
}

// Helper for Unified (UNC/UNF) 60° threads
function uRow(
  size: string,
  series: 'UNC' | 'UNF',
  majorIn: number,
  tpi: number,
  cutTapDrill: string,
  cutTapIn: number,
  formTapDrill: string,
  formTapIn: number,
  closeClearIn: number,
  freeClearIn: number,
): TapBoltRow {
  const majorMm = Number((majorIn * 25.4).toFixed(3))
  const pitchMm = Number((25.4 / tpi).toFixed(3))
  const minorMm = Number((majorMm - 1.082532 * pitchMm).toFixed(3))
  return {
    size,
    system: 'imperial',
    series,
    majorMm,
    minorMm,
    pitchMm,
    tpi,
    cutTapDrill,
    cutTapMm: Number((cutTapIn * 25.4).toFixed(3)),
    formTapDrill,
    formTapMm: Number((formTapIn * 25.4).toFixed(3)),
    closeClearMm: Number((closeClearIn * 25.4).toFixed(3)),
    freeClearMm: Number((freeClearIn * 25.4).toFixed(3)),
  }
}

export const TAP_BOLT_DATA: TapBoltRow[] = [
  // Metric Coarse
  mRow('M1.6 × 0.35', 'Coarse', 1.6, 0.35, '1.25 mm', 1.25, '1.45 mm', 1.45, 1.7, 1.8),
  mRow('M2 × 0.4', 'Coarse', 2.0, 0.4, '1.60 mm', 1.6, '1.80 mm', 1.8, 2.2, 2.4),
  mRow('M2.5 × 0.45', 'Coarse', 2.5, 0.45, '2.05 mm', 2.05, '2.30 mm', 2.3, 2.7, 2.9),
  mRow('M3 × 0.5', 'Coarse', 3.0, 0.5, '2.50 mm', 2.5, '2.75 mm', 2.75, 3.2, 3.4),
  mRow('M4 × 0.7', 'Coarse', 4.0, 0.7, '3.30 mm', 3.3, '3.65 mm', 3.65, 4.3, 4.5),
  mRow('M5 × 0.8', 'Coarse', 5.0, 0.8, '4.20 mm', 4.2, '4.60 mm', 4.6, 5.3, 5.5),
  mRow('M6 × 1.0', 'Coarse', 6.0, 1.0, '5.00 mm', 5.0, '5.50 mm', 5.5, 6.4, 6.6),
  mRow('M8 × 1.25', 'Coarse', 8.0, 1.25, '6.80 mm', 6.8, '7.40 mm', 7.4, 8.4, 9.0),
  mRow('M10 × 1.5', 'Coarse', 10.0, 1.5, '8.50 mm', 8.5, '9.25 mm', 9.25, 10.5, 11.0),
  mRow('M12 × 1.75', 'Coarse', 12.0, 1.75, '10.2 mm', 10.2, '11.1 mm', 11.1, 13.0, 13.5),
  mRow('M14 × 2.0', 'Coarse', 14.0, 2.0, '12.0 mm', 12.0, '13.0 mm', 13.0, 15.0, 15.5),
  mRow('M16 × 2.0', 'Coarse', 16.0, 2.0, '14.0 mm', 14.0, '15.0 mm', 15.0, 17.0, 17.5),
  mRow('M20 × 2.5', 'Coarse', 20.0, 2.5, '17.5 mm', 17.5, '18.75 mm', 18.75, 21.0, 22.0),
  mRow('M24 × 3.0', 'Coarse', 24.0, 3.0, '21.0 mm', 21.0, '22.5 mm', 22.5, 25.0, 26.0),

  // Metric Fine
  mRow('M8 × 1.0', 'Fine', 8.0, 1.0, '7.00 mm', 7.0, '7.50 mm', 7.5, 8.4, 9.0),
  mRow('M10 × 1.25', 'Fine', 10.0, 1.25, '8.80 mm', 8.8, '9.40 mm', 9.4, 10.5, 11.0),
  mRow('M10 × 1.0', 'Fine', 10.0, 1.0, '9.00 mm', 9.0, '9.50 mm', 9.5, 10.5, 11.0),
  mRow('M12 × 1.25', 'Fine', 12.0, 1.25, '10.8 mm', 10.8, '11.4 mm', 11.4, 13.0, 13.5),
  mRow('M16 × 1.5', 'Fine', 16.0, 1.5, '14.5 mm', 14.5, '15.25 mm', 15.25, 17.0, 17.5),

  // Imperial UNC
  uRow('#2-56', 'UNC', 0.086, 56, '#50', 0.070, '#47', 0.0785, 0.089, 0.096),
  uRow('#4-40', 'UNC', 0.112, 40, '#43', 0.089, '#39', 0.0995, 0.116, 0.1285),
  uRow('#6-32', 'UNC', 0.138, 32, '#36', 0.1065, '#31', 0.120, 0.144, 0.1495),
  uRow('#8-32', 'UNC', 0.164, 32, '#29', 0.136, '#25', 0.1495, 0.1695, 0.177),
  uRow('#10-24', 'UNC', 0.190, 24, '#25', 0.1495, '#19', 0.166, 0.196, 0.201),
  uRow('1/4-20', 'UNC', 0.250, 20, '#7', 0.201, '#1', 0.228, 0.257, 0.266),
  uRow('5/16-18', 'UNC', 0.3125, 18, 'F', 0.257, 'L', 0.290, 0.323, 0.332),
  uRow('3/8-16', 'UNC', 0.375, 16, '5/16"', 0.3125, 'S', 0.348, 0.386, 0.397),
  uRow('7/16-14', 'UNC', 0.4375, 14, 'U', 0.368, 'Y', 0.404, 0.4531, 0.4688),
  uRow('1/2-13', 'UNC', 0.500, 13, '27/64"', 0.4219, '15/32"', 0.4688, 0.5156, 0.5313),
  uRow('5/8-11', 'UNC', 0.625, 11, '17/32"', 0.5313, '37/64"', 0.5781, 0.6406, 0.6563),
  uRow('3/4-10', 'UNC', 0.750, 10, '21/32"', 0.6563, '45/64"', 0.7031, 0.7656, 0.7813),
  uRow('1"-8', 'UNC', 1.000, 8, '7/8"', 0.875, '15/16"', 0.9375, 1.0156, 1.0313),

  // Imperial UNF
  uRow('#10-32', 'UNF', 0.190, 32, '#21', 0.159, '#16', 0.177, 0.196, 0.201),
  uRow('1/4-28', 'UNF', 0.250, 28, '#3', 0.213, 'A', 0.234, 0.257, 0.266),
  uRow('5/16-24', 'UNF', 0.3125, 24, 'I', 0.272, 'M', 0.295, 0.323, 0.332),
  uRow('3/8-24', 'UNF', 0.375, 24, 'Q', 0.332, 'T', 0.358, 0.386, 0.397),
  uRow('1/2-20', 'UNF', 0.500, 20, '29/64"', 0.4531, '31/64"', 0.4844, 0.5156, 0.5313),
  uRow('5/8-18', 'UNF', 0.625, 18, '37/64"', 0.5781, '39/64"', 0.6094, 0.6406, 0.6563),
  uRow('3/4-16', 'UNF', 0.750, 16, '11/16"', 0.6875, '23/32"', 0.7188, 0.7656, 0.7813),
].sort((a, b) => a.cutTapMm - b.cutTapMm || a.majorMm - b.majorMm)
