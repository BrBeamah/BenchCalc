import { describe, expect, it } from 'vitest'
import { generateComplexHole } from '../cnc/complexHole'
import {
  generateCircularBoss,
  generateCircularPocket,
  generateDrilling,
  generateFacing,
  generateOringGroove,
  generateRectPocket,
} from '../cnc/generators'
import { computeSpeedsFeeds } from '../cnc/speedsFeeds'
import { DEFAULT_HAAS_VF1_SETTINGS } from '../cnc/types'
import { CONVERTER_MAP } from '../converters/definitions'
import { convertUnit } from '../converters/types'
import { FLANGE_FITTING_DATA } from '../reference/flangeData'
import { AS568_ORINGS, computeOringGroove } from '../reference/oringData'
import { TAP_BOLT_DATA } from '../reference/tapBoltData'
import { computeCircleCylinder } from '../tools/custom/circleCylinder'
import { computeGasFlow } from '../tools/custom/gasFlow'
import { computeOhmsLaw } from '../tools/custom/ohmsLaw'
import { computeOrificeFlow } from '../tools/custom/orificeFlow'
import { computePipeFlow } from '../tools/custom/pipeFlow'
import { computePurgeTime } from '../tools/custom/purgeTime'
import { computeRichardson } from '../tools/custom/richardson'
import { computeThermalExpansion } from '../tools/custom/thermalExpansion'
import { computeThermalPower } from '../tools/custom/thermalPower'
import { solveTriangle } from '../tools/custom/triangleSolver'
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

  it('provides AS568 O-ring table (common + full) and computes groove dimensions for all 4 mounting methods', () => {
    expect(AS568_ORINGS.length).toBeGreaterThan(300)
    const commonCount = AS568_ORINGS.filter((r) => r.common).length
    expect(commonCount).toBeGreaterThan(80)
    expect(commonCount).toBeLessThan(AS568_ORINGS.length)

    const dash012 = AS568_ORINGS.find((r) => r.dash === '-012')!
    expect(dash012).toBeDefined()
    expect(dash012.csIn).toBeCloseTo(0.07, 3)

    const radial = computeOringGroove(dash012, 'radial')
    const face = computeOringGroove(dash012, 'face')
    const sliding = computeOringGroove(dash012, 'sliding')
    const rotary = computeOringGroove(dash012, 'rotary')

    // Face seal has highest squeeze (shallowest gland), rotary has lowest squeeze (deepest gland)
    expect(face.glandDepthMaxMm).toBeLessThan(radial.glandDepthMaxMm)
    expect(radial.glandDepthMaxMm).toBeLessThan(sliding.glandDepthMaxMm)
    expect(sliding.glandDepthMaxMm).toBeLessThan(rotary.glandDepthMaxMm)
    expect(radial.fillPct).toBeGreaterThan(60)
    expect(radial.fillPct).toBeLessThan(90)
  })

  it('computes Multi-Gas Flow Pipe Math for single-gas N2 at 10 SLPM', () => {
    // 10 SLPM (0 °C, 1 atm) N2 in 4.57 mm ID x 5 m drawn tube at 0 psig, 20 °C
    const out = computeGasFlow({
      streams: [{ gasId: 'nitrogen', massFlowValue: 10, massFlowUnit: 'SLPM' }],
      gaugePressureValue: 0,
      gaugePressureUnit: 'psig',
      temperatureValue: 20,
      temperatureUnit: 'C',
      diameterValue: 4.57,
      diameterUnit: 'mm',
      lengthValue: 5,
      lengthUnit: 'm',
    })
    expect(out).not.toBeNull()
    expect(out!.densityKgM3).toBeCloseTo(1.1647, 3)
    expect(out!.velocityMS).toBeCloseTo(10.9, 1)
    expect(out!.reynolds).toBeCloseTo(3301, -1)
    expect(out!.regime).toBe('Transitional')
    expect(out!.backpressureKPa).toBeCloseTo(3.22, 1)
    expect(out!.backpressurePsi).toBeCloseTo(0.467, 2)
  })

  it('computes multi-gas mixtures (N2 + H2) with Wilke viscosity and mole fractions', () => {
    // 6 SLPM N2 + 4 SLPM H2 => 60% N2, 40% H2 by mole, total 10 SLPM
    const mix = computeGasFlow({
      streams: [
        { gasId: 'nitrogen', massFlowValue: 6, massFlowUnit: 'SLPM' },
        { gasId: 'hydrogen', massFlowValue: 4, massFlowUnit: 'SLPM' },
      ],
      gaugePressureValue: 0,
      gaugePressureUnit: 'psig',
      temperatureValue: 20,
      temperatureUnit: 'C',
      diameterValue: 4.57,
      diameterUnit: 'mm',
      lengthValue: 5,
      lengthUnit: 'm',
    })
    expect(mix).not.toBeNull()
    expect(mix!.totalSlpm).toBeCloseTo(10, 5)
    expect(mix!.components).toHaveLength(2)
    expect(mix!.components[0].moleFraction).toBeCloseTo(0.6, 5)
    expect(mix!.components[1].moleFraction).toBeCloseTo(0.4, 5)
    // Mass fractions: N2 = (0.6*28.0134)/17.6144 ≈ 0.9542, H2 ≈ 0.0458
    expect(mix!.components[0].massFraction).toBeCloseTo(0.9542, 3)
    expect(mix!.components[1].massFraction).toBeCloseTo(0.0458, 3)
    // Mixture molar mass: 0.6*28.0134 + 0.4*2.01588 = 17.614 g/mol
    expect(mix!.molarMassKgMol * 1000).toBeCloseTo(17.614, 2)
    // Same total SLPM at same T, P => same volumetric velocity (~10.90 m/s)
    expect(mix!.velocityMS).toBeCloseTo(10.9, 1)
    // Lighter mixture => lower density & lower backpressure than pure N2
    expect(mix!.backpressureKPa).toBeLessThan(3.22)
    expect(mix!.backpressureKPa).toBeGreaterThan(1.0)

    // Verify inH2Og unit (27.68 inH2O ≈ 1 psig)
    const inH2oRun = computeGasFlow({
      streams: [{ gasId: 'nitrogen', massFlowValue: 10, massFlowUnit: 'SLPM' }],
      gaugePressureValue: 27.6799,
      gaugePressureUnit: 'inH2Og',
      temperatureValue: 20,
      temperatureUnit: 'C',
      diameterValue: 4.57,
      diameterUnit: 'mm',
      lengthValue: 5,
      lengthUnit: 'm',
    })
    const psigRun = computeGasFlow({
      streams: [{ gasId: 'nitrogen', massFlowValue: 10, massFlowUnit: 'SLPM' }],
      gaugePressureValue: 1,
      gaugePressureUnit: 'psig',
      temperatureValue: 20,
      temperatureUnit: 'C',
      diameterValue: 4.57,
      diameterUnit: 'mm',
      lengthValue: 5,
      lengthUnit: 'm',
    })
    expect(inH2oRun!.densityKgM3).toBeCloseTo(psigRun!.densityKgM3, 4)
  })

  it('matches SLPM and direct mass flow (g/min) and validates all 5 gases', () => {
    const h2Slpm = computeGasFlow({
      streams: [{ gasId: 'hydrogen', massFlowValue: 20, massFlowUnit: 'SLPM' }],
      gaugePressureValue: 50,
      gaugePressureUnit: 'psig',
      temperatureValue: 25,
      temperatureUnit: 'C',
      diameterValue: 0.18,
      diameterUnit: 'in',
      lengthValue: 10,
      lengthUnit: 'ft',
    })
    expect(h2Slpm).not.toBeNull()

    const h2GMin = computeGasFlow({
      streams: [{ gasId: 'hydrogen', massFlowValue: h2Slpm!.massFlowGMin, massFlowUnit: 'g_min' }],
      gaugePressureValue: 50,
      gaugePressureUnit: 'psig',
      temperatureValue: 25,
      temperatureUnit: 'C',
      diameterValue: 0.18,
      diameterUnit: 'in',
      lengthValue: 10,
      lengthUnit: 'ft',
    })
    expect(h2GMin).not.toBeNull()
    expect(h2GMin!.velocityMS).toBeCloseTo(h2Slpm!.velocityMS, 8)
    expect(h2GMin!.reynolds).toBeCloseTo(h2Slpm!.reynolds, 8)
    expect(h2GMin!.backpressurePa).toBeCloseTo(h2Slpm!.backpressurePa, 8)

    for (const gasId of ['hydrogen', 'argon', 'methane', 'nitrogen', 'air'] as const) {
      const res = computeGasFlow({
        streams: [{ gasId, massFlowValue: 5, massFlowUnit: 'SLPM' }],
        gaugePressureValue: 1,
        gaugePressureUnit: 'barg',
        temperatureValue: 20,
        temperatureUnit: 'C',
        diameterValue: 6,
        diameterUnit: 'mm',
        lengthValue: 2,
        lengthUnit: 'm',
      })
      expect(res).not.toBeNull()
      expect(res!.velocityMS).toBeGreaterThan(0)
      expect(res!.reynolds).toBeGreaterThan(0)
      expect(res!.backpressurePa).toBeGreaterThan(0)
    }

    expect(
      computeGasFlow({
        streams: [{ gasId: 'air', massFlowValue: 5, massFlowUnit: 'SLPM' }],
        gaugePressureValue: -15, // below absolute zero (-14.7 psig)
        gaugePressureUnit: 'psig',
        temperatureValue: 20,
        temperatureUnit: 'C',
        diameterValue: 6,
        diameterUnit: 'mm',
        lengthValue: 2,
        lengthUnit: 'm',
      }),
    ).toBeNull()
  })

  it('converts Temperature, Power, Force, and Torque accurately', () => {
    const conv = (cat: string, val: number, fromId: string, toId: string) => {
      const def = CONVERTER_MAP[cat]
      const from = def.units.find((u) => u.id === fromId)!
      const to = def.units.find((u) => u.id === toId)!
      return convertUnit(val, from, to)
    }
    expect(conv('temperature', 0, 'C', 'F')).toBeCloseTo(32, 8)
    expect(conv('temperature', 100, 'C', 'F')).toBeCloseTo(212, 8)
    expect(conv('temperature', 25, 'C', 'K')).toBeCloseTo(298.15, 8)
    expect(conv('temperature', -40, 'C', 'F')).toBeCloseTo(-40, 8)
    expect(conv('power', 1, 'kW', 'BTU_hr')).toBeCloseTo(3412.14, 1)
    expect(conv('force', 1, 'lbf', 'N')).toBeCloseTo(4.44822, 4)
    expect(conv('torque', 1, 'ft_lbf', 'N_m')).toBeCloseTo(1.35582, 4)
  })

  it('computes Orifice / Cv choked and subsonic gas flow', () => {
    // 30 psig -> 0 psig N2 through 1 mm Cd=0.62 orifice: P2/P1 = 14.7/44.7 = 0.329 < 0.528 => choked
    const choked = computeOrificeFlow({
      mode: 'orifice',
      gasId: 'nitrogen',
      upstreamPressureValue: 30,
      upstreamPressureUnit: 'psig',
      downstreamPressureValue: 0,
      downstreamPressureUnit: 'psig',
      temperatureValue: 20,
      temperatureUnit: 'C',
      orificeDiameterValue: 1,
      orificeDiameterUnit: 'mm',
      dischargeCoeff: 0.62,
      cvValue: 0.05,
    })
    expect(choked).not.toBeNull()
    expect(choked!.isChoked).toBe(true)
    expect(choked!.slpm).toBeGreaterThan(15)
    expect(choked!.slpm).toBeLessThan(35)

    // Valve Cv mode subsonic check
    const subsonic = computeOrificeFlow({
      mode: 'cv',
      gasId: 'air',
      upstreamPressureValue: 10,
      upstreamPressureUnit: 'psig',
      downstreamPressureValue: 5,
      downstreamPressureUnit: 'psig',
      temperatureValue: 20,
      temperatureUnit: 'C',
      orificeDiameterValue: 1,
      orificeDiameterUnit: 'mm',
      dischargeCoeff: 0.62,
      cvValue: 0.1,
    })
    expect(subsonic).not.toBeNull()
    expect(subsonic!.isChoked).toBe(false)
    expect(subsonic!.slpm).toBeGreaterThan(0)
  })

  it('computes Heating / Cooling Power (Q = m_dot * Cp * dT)', () => {
    // 1 L/min water heated by 10 °C: m_dot = 0.9982/60 kg/s, Cp = 4184 => Q ≈ 696.1 W
    const water = computeThermalPower({
      mediumId: 'water',
      flowValue: 1,
      flowUnit: 'L_min',
      tempInValue: 20,
      tempOutValue: 30,
      tempUnit: 'C',
      efficiencyPct: 100,
    })
    expect(water).not.toBeNull()
    expect(water!.mode).toBe('Heating')
    expect(water!.powerW).toBeCloseTo(696.1, 0)
  })

  it('computes Purge & Chamber Residence Time', () => {
    // 10 L chamber purged at 5 ALPM to 1% residual => tau = 2 min, N = ln(100) ≈ 4.605, t ≈ 9.21 min
    const purge = computePurgeTime({
      volumeValue: 10,
      volumeUnit: 'L',
      flowValue: 5,
      flowUnit: 'L_min',
      gaugePressureValue: 0,
      gaugePressureUnit: 'psig',
      temperatureValue: 20,
      temperatureUnit: 'C',
      targetResidualValue: 1,
      targetResidualUnit: 'pct',
    })
    expect(purge).not.toBeNull()
    expect(purge!.residenceTimeMin).toBeCloseTo(2, 5)
    expect(purge!.volumeExchanges).toBeCloseTo(Math.LN10 * 2, 4)
    expect(purge!.purgeTimeMin).toBeCloseTo(9.2103, 3)
  })

  it("computes Ohm's Law & 3-phase heater power + wire voltage drop", () => {
    // 120 V, 1200 W DC/1ph => 10 A, 12 Ohm
    const dc = computeOhmsLaw({
      phase: 'dc_1ph',
      pair: 'V_P',
      aValue: 120,
      bValue: 1200,
      wireLengthValue: 50,
      wireLengthUnit: 'ft',
      awg: '14',
    })
    expect(dc).not.toBeNull()
    expect(dc!.currentA).toBeCloseTo(10, 6)
    expect(dc!.resistanceOhm).toBeCloseTo(12, 6)
    // 2 * 50 ft * (2.575/1000) * 10 A = 2.575 V
    expect(dc!.voltageDropV).toBeCloseTo(2.575, 3)
  })

  it('computes Thermal Expansion for 316 SS', () => {
    // 100 mm SS316 (16 ppm/K), dT = 100 °C => dL = 0.16 mm
    const exp = computeThermalExpansion({
      materialId: 'ss316',
      lengthValue: 100,
      lengthUnit: 'mm',
      tempInitialValue: 20,
      tempFinalValue: 120,
      tempUnit: 'C',
    })
    expect(exp).not.toBeNull()
    expect(exp!.deltaLMm).toBeCloseTo(0.16, 6)
    expect(exp!.finalLengthMm).toBeCloseTo(100.16, 6)
  })

  it('solves triangles (SAS, SSS, ASA) and rejects impossible inputs', () => {
    // 3-4-5 right triangle via SAS (a=3, b=4, C=90°)
    const right = solveTriangle({ a: 3, b: 4, C: 90 })
    expect(right.ok).toBe(true)
    if (right.ok) {
      expect(right.solution.c).toBeCloseTo(5, 6)
      expect(right.solution.A).toBeCloseTo(36.8699, 3)
      expect(right.solution.B).toBeCloseTo(53.1301, 3)
      expect(right.solution.area).toBeCloseTo(6, 6)
      expect(right.solution.kind).toBe('Right')
    }

    // Equilateral via SSS
    const eq = solveTriangle({ a: 10, b: 10, c: 10 })
    expect(eq.ok).toBe(true)
    if (eq.ok) {
      expect(eq.solution.A).toBeCloseTo(60, 6)
      expect(eq.solution.B).toBeCloseTo(60, 6)
      expect(eq.solution.C).toBeCloseTo(60, 6)
    }

    // Impossible triangle inequality
    expect(solveTriangle({ a: 1, b: 2, c: 10 }).ok).toBe(false)
    // Only angles (no scale)
    expect(solveTriangle({ A: 60, B: 60, C: 60 }).ok).toBe(false)
  })

  it('computes Circle, Ring & Cylinder geometry accurately', () => {
    // 2 in OD, 1 in ID, 10 in long tube => wall 0.5 in, ring area = pi*(1^2 - 0.5^2) = 2.3562 in^2
    const tube = computeCircleCylinder({ odValue: 2, idValue: 1, lengthValue: 10, unit: 'in' })
    expect(tube).not.toBeNull()
    expect(tube!.isHollow).toBe(true)
    expect(tube!.wallIn).toBeCloseTo(0.5, 6)
    expect(tube!.areaIn2).toBeCloseTo(Math.PI * 0.75, 4)
    expect(tube!.volumeIn3).toBeCloseTo(Math.PI * 7.5, 4)
  })

  it('sorts Tap & Bolt chart by increasing tap drill diameter and includes Tri-Clamp flanges', () => {
    for (let i = 1; i < TAP_BOLT_DATA.length; i++) {
      expect(TAP_BOLT_DATA[i].cutTapMm).toBeGreaterThanOrEqual(TAP_BOLT_DATA[i - 1].cutTapMm)
    }
    const triClamps = FLANGE_FITTING_DATA.filter((f) => f.category === 'triclamp')
    expect(triClamps.length).toBeGreaterThanOrEqual(8)
  })

  it('clamps Haas VF-1 speeds/feeds to 10,000 RPM and enforces 20x16x20 max travel limits', () => {
    // 0.125" ZrN carbide in Al 6061 => SFM 780 => raw RPM ~23,835 => clamped to 10,000 RPM
    const sf = computeSpeedsFeeds({
      materialId: 'al6061',
      toolMaterialId: 'carbide_zrn',
      toolDiam: 0.125,
      flutes: 3,
      chipload: 0.002,
      units: 'in',
      settings: DEFAULT_HAAS_VF1_SETTINGS,
    })
    expect(sf).not.toBeNull()
    expect(sf!.rpm).toBe(10000)
    expect(sf!.rpmClamped).toBe(true)
    expect(sf!.feed).toBeCloseTo(60, 4)

    // Oversized facing stock (25" > 20" VF-1 X travel) must produce a hard error
    const tooBig = generateFacing({
      units: 'in',
      toolNumber: 1,
      toolDiam: 0.5,
      flutes: 3,
      chipload: 0.002,
      workMaterialName: 'Aluminum 6061-T6',
      toolMaterialName: 'Carbide (ZrN)',
      datum: 'BL',
      stockX: 25,
      stockY: 4,
      sf: sf!,
      settings: DEFAULT_HAAS_VF1_SETTINGS,
      totalDepth: 0.05,
      stepdown: 0.025,
      stepoverPct: 60,
    })
    expect(tooBig.errors.length).toBeGreaterThan(0)
    expect(tooBig.errors[0]).toContain('X travel')

    // Verify all 6 generators emit known-good Haas VF-1 ISO G-code with ZERO G00 rapids
    const base = {
      units: 'in' as const,
      toolNumber: 1,
      toolDiam: 0.125,
      flutes: 3,
      chipload: 0.002,
      workMaterialName: 'Aluminum 6061-T6',
      toolMaterialName: 'Carbide (ZrN)',
      datum: 'BL' as const,
      stockX: 4,
      stockY: 3,
      sf: sf!,
      settings: DEFAULT_HAAS_VF1_SETTINGS,
    }
    const progs = [
      generateFacing({ ...base, totalDepth: 0.05, stepdown: 0.025, stepoverPct: 65 }),
      generateDrilling({
        ...base,
        pattern: 'bcd',
        cycle: 'G83',
        centerX: 0,
        centerY: 0,
        bcdDiam: 2,
        holeCount: 6,
        startAngleDeg: 0,
        gridCols: 2,
        gridRows: 2,
        gridSpaceX: 1,
        gridSpaceY: 1,
        depth: 0.5,
        peckQ: 0.1,
      }),
      generateCircularPocket({ ...base, pocketDiam: 1, centerX: 0, centerY: 0, totalDepth: 0.2, stepdown: 0.05, stepoverPct: 45, finishStock: 0.01 }),
      generateOringGroove({ ...base, grooveMeanDiam: 1.1, grooveWidth: 0.145, grooveDepth: 0.078, stepdown: 0.025, centerX: 0, centerY: 0 }),
      generateRectPocket({ ...base, pocketX: 2, pocketY: 1, centerX: 0, centerY: 0, totalDepth: 0.2, stepdown: 0.05, stepoverPct: 45, finishStock: 0.01 }),
      generateCircularBoss({ ...base, bossDiam: 1.5, centerX: 0, centerY: 0, totalDepth: 0.2, stepdown: 0.05, finishStock: 0.01 }),
    ]
    for (const p of progs) {
      expect(p.errors).toEqual([])
      expect(p.code).toContain('N5 G20 G17 G40 G80 G90')
      expect(p.code).toContain('G01 G90 G53 G49 H0 Z0.')
      expect(p.code).toContain('T01 M06')
      expect(p.code).toContain('G54 G90 G94')
      expect(p.code).toContain('G43 H01')
      expect(p.code).toContain('G01 G54 X0. Y0.')
      expect(p.code).toContain('--- TOOL LIST ---')
      expect(p.code).toContain('DATUM: BACK-LEFT CORNER')
      expect(p.code).toContain('CHIPLOAD: 0.002')
      expect(p.code).toContain('M30')
      // Zero rapid movements anywhere in executable G-code lines
      const execCode = p.code
        .split(/\r?\n/)
        .filter((line) => !line.trim().startsWith('('))
        .join('\n')
      expect(execCode).not.toContain('G00')
      expect(p.partShapes.length).toBeGreaterThanOrEqual(1)
      expect(p.segments.length).toBeGreaterThan(0)
    }
  })

  it('generates multi-tool Complex / Stepped Hole in Haas VF-1 format with zero G00 and no M01', () => {
    const res = generateComplexHole({
      units: 'in',
      workMaterialId: 'al6061',
      datum: 'BL',
      stockX: 4,
      stockY: 3,
      holeOffsetX: 0,
      holeOffsetY: 0,
      settings: DEFAULT_HAAS_VF1_SETTINGS,
      steps: [
        {
          id: 's1',
          kind: 'peck',
          toolNumber: 1,
          toolDiam: 0.125,
          flutes: 2,
          toolMaterialId: 'carbide_tialn',
          chipload: 0.0015,
          depth: 0.75,
          peckQ: 0.1,
          boreDiam: 0.25,
          stepdown: 0.05,
          stepoverPct: 45,
          finishStock: 0.01,
        },
        {
          id: 's2',
          kind: 'peck',
          toolNumber: 2,
          toolDiam: 0.25,
          flutes: 2,
          toolMaterialId: 'carbide_tialn',
          chipload: 0.002,
          depth: 0.45,
          peckQ: 0.1,
          boreDiam: 0.5,
          stepdown: 0.05,
          stepoverPct: 45,
          finishStock: 0.01,
        },
        {
          id: 's3',
          kind: 'counterbore',
          toolNumber: 3,
          toolDiam: 0.25,
          flutes: 3,
          toolMaterialId: 'carbide_zrn',
          chipload: 0.002,
          depth: 0.2,
          peckQ: 0.1,
          boreDiam: 0.5,
          stepdown: 0.05,
          stepoverPct: 45,
          finishStock: 0.01,
        },
      ],
    })
    expect(res.errors).toEqual([])
    expect(res.crossSection).toHaveLength(3)
    expect(res.code).toContain('N5 G20 G17 G40 G80 G90')
    expect(res.code).toContain('T01 M06')
    expect(res.code).toContain('T02 M06')
    expect(res.code).toContain('T03 M06')
    expect(res.code).toContain('OP 1: T01 PECK DRILL')
    expect(res.code).toContain('OP 2: T02 PECK DRILL')
    expect(res.code).toContain('OP 3: T03 COUNTERBORE')
    expect(res.code).toContain('G01 G54 X0. Y0.')
    expect(res.code).not.toContain('M01')
    const execCode = res.code
      .split(/\r?\n/)
      .filter((line) => !line.trim().startsWith('('))
      .join('\n')
    expect(execCode).not.toContain('G00')
  })

  it('computes Mixed-Convection Richardson number from multi-gas streams of varying temperatures', () => {
    // Two equal-flow N2 streams at 20 °C and 100 °C => adiabatic T_mix = 60 °C
    const sameGas = computeRichardson({
      streams: [
        { gasId: 'nitrogen', flowValue: 10, flowUnit: 'SLPM', tempValue: 20, tempUnit: 'C' },
        { gasId: 'nitrogen', flowValue: 10, flowUnit: 'SLPM', tempValue: 100, tempUnit: 'C' },
      ],
      gaugePressureValue: 0,
      gaugePressureUnit: 'psig',
      wallTempValue: 260,
      wallTempUnit: 'C',
      diameterValue: 50,
      diameterUnit: 'mm',
    })
    expect(sameGas).not.toBeNull()
    expect(sameGas!.tMixC).toBeCloseTo(60, 4)
    expect(sameGas!.tFilmC).toBeCloseTo(160, 4)
    expect(sameGas!.thermalDirection).toBe('Heated Wall')
    // Exact identity Ri = Gr / Re^2
    expect(sameGas!.richardson).toBeCloseTo(sameGas!.grashof / (sameGas!.reynolds * sameGas!.reynolds), 8)
    // Verify custom L scales Ri linearly (since U is fixed by tube ID D)
    const customL = computeRichardson({
      streams: [
        { gasId: 'nitrogen', flowValue: 10, flowUnit: 'SLPM', tempValue: 20, tempUnit: 'C' },
        { gasId: 'nitrogen', flowValue: 10, flowUnit: 'SLPM', tempValue: 100, tempUnit: 'C' },
      ],
      gaugePressureValue: 0,
      gaugePressureUnit: 'psig',
      wallTempValue: 260,
      wallTempUnit: 'C',
      diameterValue: 50,
      diameterUnit: 'mm',
      useCustomLength: true,
      customLengthValue: 100,
      customLengthUnit: 'mm',
    })
    expect(customL).not.toBeNull()
    expect(customL!.richardson).toBeCloseTo(sameGas!.richardson * 2, 6)

    // High-velocity small tube => Forced convection (Ri < 0.1)
    const forced = computeRichardson({
      streams: [
        { gasId: 'nitrogen', flowValue: 50, flowUnit: 'SLPM', tempValue: 25, tempUnit: 'C' },
        { gasId: 'hydrogen', flowValue: 10, flowUnit: 'SLPM', tempValue: 200, tempUnit: 'C' },
      ],
      gaugePressureValue: 0,
      gaugePressureUnit: 'psig',
      wallTempValue: 300,
      wallTempUnit: 'C',
      diameterValue: 10,
      diameterUnit: 'mm',
    })
    expect(forced).not.toBeNull()
    expect(forced!.regime).toBe('Forced')
    expect(forced!.richardson).toBeLessThan(0.1)
    expect(forced!.components).toHaveLength(2)

    // Very slow flow in large hot reactor => Natural convection (Ri > 10)
    const natural = computeRichardson({
      streams: [
        { gasId: 'argon', flowValue: 0.5, flowUnit: 'SLPM', tempValue: 25, tempUnit: 'C' },
      ],
      gaugePressureValue: 0,
      gaugePressureUnit: 'psig',
      wallTempValue: 500,
      wallTempUnit: 'C',
      diameterValue: 150,
      diameterUnit: 'mm',
    })
    expect(natural).not.toBeNull()
    expect(natural!.regime).toBe('Natural')
    expect(natural!.richardson).toBeGreaterThan(10)

    // Verify Ri = 0.1 target flow rate & avg inlet temperature round-trip exactly to Ri = 0.1
    const scaleK = sameGas!.targetRi01.flowScaleFactor
    const atTargetFlow = computeRichardson({
      streams: [
        { gasId: 'nitrogen', flowValue: 10 * scaleK, flowUnit: 'SLPM', tempValue: 20, tempUnit: 'C' },
        { gasId: 'nitrogen', flowValue: 10 * scaleK, flowUnit: 'SLPM', tempValue: 100, tempUnit: 'C' },
      ],
      gaugePressureValue: 0,
      gaugePressureUnit: 'psig',
      wallTempValue: 260,
      wallTempUnit: 'C',
      diameterValue: 50,
      diameterUnit: 'mm',
    })
    expect(atTargetFlow).not.toBeNull()
    expect(atTargetFlow!.richardson).toBeCloseTo(0.1, 6)
    expect(atTargetFlow!.totalSlpm).toBeCloseTo(sameGas!.targetRi01.requiredSlpm, 5)

    const targetTempC = sameGas!.targetRi01.requiredTMixC!
    expect(targetTempC).not.toBeNull()
    const atTargetTemp = computeRichardson({
      streams: [
        { gasId: 'nitrogen', flowValue: 20, flowUnit: 'SLPM', tempValue: targetTempC, tempUnit: 'C' },
      ],
      gaugePressureValue: 0,
      gaugePressureUnit: 'psig',
      wallTempValue: 260,
      wallTempUnit: 'C',
      diameterValue: 50,
      diameterUnit: 'mm',
    })
    expect(atTargetTemp).not.toBeNull()
    expect(atTargetTemp!.richardson).toBeCloseTo(0.1, 5)
  })
})

