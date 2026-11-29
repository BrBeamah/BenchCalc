export type FormatMode = 'auto' | 'eng' | 'sci' | 'fixed'

export interface FormatConfig {
  mode: FormatMode
  precision: number // sig figs for auto/eng/sci, decimal places for fixed
}

export const DEFAULT_FORMAT_CONFIG: FormatConfig = {
  mode: 'auto',
  precision: 5,
}

function stripTrailingZeros(numStr: string): string {
  if (!numStr.includes('.')) return numStr
  return numStr.replace(/\.?0+$/, '')
}

function formatSci(value: number, sigFigs: number): string {
  const expStr = value.toExponential(Math.max(0, sigFigs - 1))
  const [mantissa, exp] = expStr.split('e')
  const cleanMantissa = stripTrailingZeros(mantissa)
  const expNum = Number(exp)
  return `${cleanMantissa}e${expNum >= 0 ? '+' : ''}${expNum}`
}

function formatEng(value: number, sigFigs: number): string {
  if (value === 0) return '0'
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  const exp3 = Math.floor(Math.log10(abs) / 3) * 3
  const scaled = abs / Math.pow(10, exp3)
  const rounded = Number(scaled.toPrecision(Math.max(1, sigFigs)))
  // Handle rollover e.g. 999.99 -> 1000
  if (rounded >= 1000) {
    const newExp = exp3 + 3
    const newScaled = rounded / 1000
    const m = stripTrailingZeros(newScaled.toPrecision(Math.max(1, sigFigs)))
    return `${sign}${m}e${newExp >= 0 ? '+' : ''}${newExp}`
  }
  const m = stripTrailingZeros(rounded.toPrecision(Math.max(1, sigFigs)))
  if (exp3 === 0) return `${sign}${m}`
  return `${sign}${m}e${exp3 >= 0 ? '+' : ''}${exp3}`
}

export function formatNumber(value: number, config: FormatConfig = DEFAULT_FORMAT_CONFIG): string {
  if (!Number.isFinite(value)) return '—'
  if (value === 0) return config.mode === 'fixed' ? (0).toFixed(config.precision) : '0'

  const abs = Math.abs(value)
  const p = Math.min(Math.max(config.precision, 2), 10)

  if (config.mode === 'sci') {
    return formatSci(value, p)
  }

  if (config.mode === 'eng') {
    return formatEng(value, p)
  }

  if (config.mode === 'fixed') {
    return value.toFixed(Math.min(p, 8))
  }

  // Auto mode: clean standard decimals for normal lab magnitudes, sci for extreme
  if (abs < 1e-4 || abs >= 1e6) {
    return formatSci(value, p)
  }

  const rounded = Number(value.toPrecision(p))
  // Avoid JS toString switching to exponential for e.g. 1e-4
  if (Math.abs(rounded) < 1) {
    const decimals = Math.min(10, Math.max(0, Math.ceil(-Math.log10(Math.abs(rounded))) + p - 1))
    return stripTrailingZeros(rounded.toFixed(decimals))
  }
  return stripTrailingZeros(String(rounded))
}

export interface FractionResult {
  label: string
  exact: boolean
  errorThou: number
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y !== 0) {
    const t = y
    y = x % y
    x = t
  }
  return x || 1
}

/**
 * Converts a decimal inch value to the nearest shop fraction (up to 1/64" by default).
 * Returns null if the magnitude is too large (> 1000 in) or effectively zero.
 */
export function toNearestFraction(inches: number, maxDenom = 64): FractionResult | null {
  if (!Number.isFinite(inches) || Math.abs(inches) < 1 / (maxDenom * 2) || Math.abs(inches) > 1000) {
    return null
  }
  const sign = inches < 0 ? '-' : ''
  const abs = Math.abs(inches)
  const whole = Math.floor(abs)
  const frac = abs - whole
  let num = Math.round(frac * maxDenom)
  let adjWhole = whole
  if (num === maxDenom) {
    adjWhole += 1
    num = 0
  }

  const approx = adjWhole + num / maxDenom
  const errorThou = (abs - approx) * 1000
  const exact = Math.abs(errorThou) < 0.05

  let label = ''
  if (num === 0) {
    label = `${sign}${adjWhole}"`
  } else {
    const g = gcd(num, maxDenom)
    const rNum = num / g
    const rDen = maxDenom / g
    label = adjWhole > 0 ? `${sign}${adjWhole} ${rNum}/${rDen}"` : `${sign}${rNum}/${rDen}"`
  }

  return { label, exact, errorThou }
}
