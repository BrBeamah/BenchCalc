export type DrillSeries = 'fractional' | 'number' | 'letter' | 'metric'

export interface DrillBitRow {
  label: string
  series: DrillSeries
  inch: number
  mm: number
}

function gcd(a: number, b: number): number {
  let x = a
  let y = b
  while (y) {
    const t = y
    y = x % y
    x = t
  }
  return x
}

// Fractional 1/64" to 1" in 1/64" steps
const FRACTIONAL_DRILLS: DrillBitRow[] = Array.from({ length: 64 }, (_, i) => {
  const num = i + 1
  const g = gcd(num, 64)
  const n = num / g
  const d = 64 / g
  const inch = num / 64
  return {
    label: d === 1 ? `${n}"` : `${n}/${d}"`,
    series: 'fractional',
    inch: Number(inch.toFixed(4)),
    mm: Number((inch * 25.4).toFixed(3)),
  }
})

// Standard Number Drills #80 to #1 (ANSI B94.11M)
const NUMBER_INCHES: [number, number][] = [
  [80, 0.0135], [79, 0.0145], [78, 0.016], [77, 0.018], [76, 0.02],
  [75, 0.021], [74, 0.0225], [73, 0.024], [72, 0.025], [71, 0.026],
  [70, 0.028], [69, 0.0292], [68, 0.031], [67, 0.032], [66, 0.033],
  [65, 0.035], [64, 0.036], [63, 0.037], [62, 0.038], [61, 0.039],
  [60, 0.04], [59, 0.041], [58, 0.042], [57, 0.043], [56, 0.0465],
  [55, 0.052], [54, 0.055], [53, 0.0595], [52, 0.0635], [51, 0.067],
  [50, 0.07], [49, 0.073], [48, 0.076], [47, 0.0785], [46, 0.081],
  [45, 0.082], [44, 0.086], [43, 0.089], [42, 0.0935], [41, 0.096],
  [40, 0.098], [39, 0.0995], [38, 0.1015], [37, 0.104], [36, 0.1065],
  [35, 0.11], [34, 0.111], [33, 0.113], [32, 0.116], [31, 0.12],
  [30, 0.1285], [29, 0.136], [28, 0.1405], [27, 0.144], [26, 0.147],
  [25, 0.1495], [24, 0.152], [23, 0.154], [22, 0.157], [21, 0.159],
  [20, 0.161], [19, 0.166], [18, 0.1695], [17, 0.173], [16, 0.177],
  [15, 0.18], [14, 0.182], [13, 0.185], [12, 0.189], [11, 0.191],
  [10, 0.1935], [9, 0.196], [8, 0.199], [7, 0.201], [6, 0.204],
  [5, 0.2055], [4, 0.209], [3, 0.213], [2, 0.221], [1, 0.228],
]

const NUMBER_DRILLS: DrillBitRow[] = NUMBER_INCHES.map(([n, inch]) => ({
  label: `#${n}`,
  series: 'number',
  inch,
  mm: Number((inch * 25.4).toFixed(3)),
}))

// Standard Letter Drills A to Z
const LETTER_INCHES: [string, number][] = [
  ['A', 0.234], ['B', 0.238], ['C', 0.242], ['D', 0.246], ['E', 0.25],
  ['F', 0.257], ['G', 0.261], ['H', 0.266], ['I', 0.272], ['J', 0.277],
  ['K', 0.281], ['L', 0.29], ['M', 0.295], ['N', 0.302], ['O', 0.316],
  ['P', 0.323], ['Q', 0.332], ['R', 0.339], ['S', 0.348], ['T', 0.358],
  ['U', 0.368], ['V', 0.377], ['W', 0.386], ['X', 0.397], ['Y', 0.404],
  ['Z', 0.413],
]

const LETTER_DRILLS: DrillBitRow[] = LETTER_INCHES.map(([ltr, inch]) => ({
  label: `Letter ${ltr}`,
  series: 'letter',
  inch,
  mm: Number((inch * 25.4).toFixed(3)),
}))

// Standard Metric Jobber Drills (0.5 mm to 13.0 mm)
const METRIC_MM: number[] = [
  0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.25, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9,
  2.0, 2.05, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.75, 2.8, 2.9, 3.0, 3.1, 3.2, 3.3,
  3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 4.0, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9,
  5.0, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 6.0, 6.2, 6.4, 6.5, 6.6, 6.8,
  7.0, 7.2, 7.4, 7.5, 7.8, 8.0, 8.2, 8.5, 8.8, 9.0, 9.2, 9.5, 9.8, 10.0, 10.2,
  10.5, 10.8, 11.0, 11.5, 12.0, 12.5, 13.0,
]

const METRIC_DRILLS: DrillBitRow[] = METRIC_MM.map((mm) => ({
  label: `${mm} mm`,
  series: 'metric',
  inch: Number((mm / 25.4).toFixed(4)),
  mm,
}))

export const ALL_DRILL_BITS: DrillBitRow[] = [
  ...FRACTIONAL_DRILLS,
  ...NUMBER_DRILLS,
  ...LETTER_DRILLS,
  ...METRIC_DRILLS,
].sort((a, b) => a.mm - b.mm)
