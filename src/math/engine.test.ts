import { describe, expect, it } from 'vitest'
import { CONVERTER_MAP } from '../converters/definitions'
import { convertUnit } from '../converters/types'
import { computePipeFlow } from '../tools/custom/pipeFlow'
import { computeCustomTapDrill } from '../tools/custom/tapDrill'
import { evaluateExpression } from './evaluator'
import { formatNumber, toNearestFraction } from './format'

describe('evaluateExpression', () => {
  it('evaluates basic math, fractions, and mixed fractions', () => {
    expect(evaluateExpression('3/8')).toEqual({ ok: true, value: 0.375, isExpression: true })
    expect(evaluateExpression('1 3/8')).toEqual({ ok: true, value: 1.375, isExpression: true })
    expect(evaluateExpression('(25.4 / 2)^2')).toEqual({ ok: true, value: 161.29, isExpression: true })
    expect(evaluateExpression('42.5')).toEqual({ ok: true, value: 42.5, isExpression: false })
  })

  it('supports SI prefixes and scientific notation', () => {
    const r1 = evaluateExpression('10k * 4.7u')
    expect(r1.ok).toBe(true)
    if (r1.ok) expect(r1.value).toBeCloseTo(0.047, 10)

    const r2 = evaluateExpression('2.5M / 500k')
    expect(r2.ok).toBe(true)
    if (r2.ok) expect(r2.value).toBeCloseTo(5, 10)

    const r3 = evaluateExpression('1.5e-3 * 1000')
    expect(r3.ok).toBe(true)
    if (r3.ok) expect(r3.value).toBeCloseTo(1.5, 10)
  })

  it('supports trig in deg/rad, constants, and Ans', () => {
    const deg = evaluateExpression('sin(30)', { angleMode: 'deg' })
    expect(deg.ok && deg.value).toBeCloseTo(0.5, 10)

    const rad = evaluateExpression('cos(pi)', { angleMode: 'rad' })
    expect(rad.ok && rad.value).toBeCloseTo(-1, 10)

    const ans = evaluateExpression('ans * 2', { ans: 12.5 })
    expect(ans.ok && ans.value).toBeCloseTo(25, 10)
  })

  it('handles errors safely without throwing', () => {
    expect(evaluateExpression('1 / 0').ok).toBe(false)
    expect(evaluateExpression('sqrt(-4)').ok).toBe(false)
    expect(evaluateExpression('(2 + 3').ok).toBe(false)
  })
})

describe('formatNumber and toNearestFraction', () => {
  it('formats auto, eng, sci, and fixed modes cleanly', () => {
    expect(formatNumber(25.4, { mode: 'auto', precision: 5 })).toBe('25.4')
    expect(formatNumber(0.000012346, { mode: 'auto', precision: 4 })).toBe('1.235e-5')
    expect(formatNumber(12500, { mode: 'eng', precision: 4 })).toBe('12.5e+3')
    expect(formatNumber(0.0047, { mode: 'eng', precision: 3 })).toBe('4.7e-3')
    expect(formatNumber(3.14159, { mode: 'fixed', precision: 2 })).toBe('3.14')
  })

  it('computes nearest fractional inches accurately', () => {
    const exact = toNearestFraction(0.375)
    expect(exact?.label).toBe('3/8"')
    expect(exact?.exact).toBe(true)

    const mixed = toNearestFraction(1.1875)
    expect(mixed?.label).toBe('1 3/16"')
    expect(mixed?.exact).toBe(true)

    const approx = toNearestFraction(10 / 25.4) // 10 mm ≈ 0.3937" ≈ 25/64" (0.390625")
    expect(approx?.label).toBe('25/64"')
    expect(approx?.exact).toBe(false)
  })
})

describe('NIST unit conversions', () => {
  const conv = (cat: string, val: number, fromId: string, toId: string) => {
    const def = CONVERTER_MAP[cat]
    const from = def.units.find((u) => u.id === fromId)!
    const to = def.units.find((u) => u.id === toId)!
    return convertUnit(val, from, to)
  }

  it('converts Length accurately', () => {
    expect(conv('length', 1, 'in', 'mm')).toBeCloseTo(25.4, 10)
    expect(conv('length', 1, 'in', 'thou')).toBeCloseTo(1000, 10)
    expect(conv('length', 1, 'ft', 'mm')).toBeCloseTo(304.8, 10)
  })

  it('converts Area and Volume accurately', () => {
    expect(conv('area', 1, 'in2', 'mm2')).toBeCloseTo(645.16, 8)
    expect(conv('volume', 1, 'gal', 'L')).toBeCloseTo(3.785411784, 8)
    expect(conv('volume', 1, 'gal', 'in3')).toBeCloseTo(231, 8)
  })

  it('converts Pressure & Vacuum accurately', () => {
    expect(conv('pressure', 1, 'atm', 'psi')).toBeCloseTo(14.695948775, 5)
    expect(conv('pressure', 1, 'bar', 'psi')).toBeCloseTo(14.50377377, 5)
    expect(conv('pressure', 1, 'atm', 'Torr')).toBeCloseTo(760, 8)
    expect(conv('pressure', 1, 'psi', 'inH2O')).toBeCloseTo(27.6799, 3)
  })

  it('converts Volumetric & Mass Flow accurately', () => {
    expect(conv('flow-volumetric', 1, 'GPM', 'L_min')).toBeCloseTo(3.785411784, 6)
    expect(conv('flow-volumetric', 1, 'CFM', 'L_min')).toBeCloseTo(28.316846592, 6)
    expect(conv('flow-mass', 1, 'kg_hr', 'lb_hr')).toBeCloseTo(2.20462262, 5)
  })
})

describe('Custom R&D calculators', () => {
  it('computes Pipe Velocity & Reynolds for water in a 10 mm ID tube', () => {
    // 10 L/min water in 10 mm ID pipe:
    // Q = 10e-3 / 60 = 1.6667e-4 m³/s, A = pi*(0.01)^2/4 = 7.85398e-5 m²
    // v = 2.122066 m/s, Re = 998.2 * 2.122066 * 0.01 / 0.001002 ≈ 21140 (Turbulent)
    const out = computePipeFlow({
      flowValue: 10,
      flowUnit: 'L_min',
      diameterValue: 10,
      diameterUnit: 'mm',
      densityKgM3: 998.2,
      viscosityPaS: 0.001002,
    })
    expect(out).not.toBeNull()
    expect(out!.velocityMS).toBeCloseTo(2.1221, 3)
    expect(out!.reynolds).toBeCloseTo(21140, -1)
    expect(out!.regime).toBe('Turbulent')
  })

  it('computes custom 75% cut-tap drill for M6x1.0', () => {
    const out = computeCustomTapDrill(6.0, 1.0, 75)
    expect(out).not.toBeNull()
    // 6.0 - 0.97428 = 5.0257 mm (standard shop drill is 5.0 mm)
    expect(out!.cutTapMm).toBeCloseTo(5.026, 2)
  })
})
