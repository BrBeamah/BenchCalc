import type { ConverterDef } from './types'

const INCH_M = 0.0254
const FOOT_M = 0.3048
const LBM_KG = 0.45359237
const G0 = 9.80665
const LBF_N = LBM_KG * G0
const PSI_PA = LBF_N / (INCH_M * INCH_M) // 6894.757293168361 Pa
const US_GAL_M3 = 231 * Math.pow(INCH_M, 3) // 0.003785411784 m³
const FT3_M3 = Math.pow(FOOT_M, 3) // 0.028316846592 m³
const ATM_PA = 101325
const TORR_PA = ATM_PA / 760

export const CONVERTERS: ConverterDef[] = [
  {
    id: 'length',
    name: 'Length',
    shortName: 'Length',
    subtitle: 'mm, in, thou/mil, µm, ft, m',
    baseUnitId: 'm',
    defaultInputUnitId: 'mm',
    defaultPinnedUnitIds: ['mm', 'in', 'thou', 'cm', 'm'],
    keywords: ['distance', 'size', 'dimension', 'caliper', 'fraction', 'mil', 'thou', 'micron', 'inch', 'mm'],
    fractionUnitId: 'in',
    units: [
      { id: 'mm', symbol: 'mm', name: 'Millimeter', toBase: 1e-3 },
      { id: 'in', symbol: 'in', name: 'Inch', toBase: INCH_M },
      { id: 'thou', symbol: 'thou', name: 'Thou / Mil (0.001 in)', toBase: INCH_M * 1e-3 },
      { id: 'um', symbol: 'µm', name: 'Micrometer (Micron)', toBase: 1e-6 },
      { id: 'cm', symbol: 'cm', name: 'Centimeter', toBase: 1e-2 },
      { id: 'm', symbol: 'm', name: 'Meter', toBase: 1 },
      { id: 'ft', symbol: 'ft', name: 'Foot', toBase: FOOT_M },
      { id: 'yd', symbol: 'yd', name: 'Yard', toBase: 0.9144 },
      { id: 'km', symbol: 'km', name: 'Kilometer', toBase: 1e3 },
    ],
  },
  {
    id: 'area',
    name: 'Area',
    shortName: 'Area',
    subtitle: 'mm², in², cm², m², ft²',
    baseUnitId: 'm2',
    defaultInputUnitId: 'mm2',
    defaultPinnedUnitIds: ['mm2', 'in2', 'cm2', 'm2', 'ft2'],
    keywords: ['cross section', 'surface', 'square', 'sq in', 'sq mm', 'cmil', 'circular mil'],
    units: [
      { id: 'mm2', symbol: 'mm²', name: 'Square Millimeter', toBase: 1e-6 },
      { id: 'in2', symbol: 'in²', name: 'Square Inch', toBase: INCH_M * INCH_M },
      { id: 'cm2', symbol: 'cm²', name: 'Square Centimeter', toBase: 1e-4 },
      { id: 'm2', symbol: 'm²', name: 'Square Meter', toBase: 1 },
      { id: 'ft2', symbol: 'ft²', name: 'Square Foot', toBase: FOOT_M * FOOT_M },
      {
        id: 'cmil',
        symbol: 'cmil',
        name: 'Circular Mil',
        toBase: (Math.PI / 4) * Math.pow(INCH_M * 1e-3, 2),
        note: 'wire',
      },
    ],
  },
  {
    id: 'volume',
    name: 'Volume',
    shortName: 'Volume',
    subtitle: 'mL, L, gal, in³, ft³, m³',
    baseUnitId: 'm3',
    defaultInputUnitId: 'mL',
    defaultPinnedUnitIds: ['mL', 'L', 'gal', 'in3', 'floz'],
    keywords: ['capacity', 'tank', 'liter', 'gallon', 'cc', 'cubic', 'fluid ounce', 'ml'],
    units: [
      { id: 'mL', symbol: 'mL', name: 'Milliliter (cc)', toBase: 1e-6 },
      { id: 'L', symbol: 'L', name: 'Liter', toBase: 1e-3 },
      { id: 'gal', symbol: 'gal', name: 'US Gallon', toBase: US_GAL_M3, note: 'US' },
      { id: 'floz', symbol: 'fl oz', name: 'US Fluid Ounce', toBase: US_GAL_M3 / 128, note: 'US' },
      { id: 'in3', symbol: 'in³', name: 'Cubic Inch', toBase: Math.pow(INCH_M, 3) },
      { id: 'ft3', symbol: 'ft³', name: 'Cubic Foot', toBase: FT3_M3 },
      { id: 'm3', symbol: 'm³', name: 'Cubic Meter', toBase: 1 },
      { id: 'uL', symbol: 'µL', name: 'Microliter', toBase: 1e-9 },
    ],
  },
  {
    id: 'pressure',
    name: 'Pressure & Vacuum',
    shortName: 'Pressure',
    subtitle: 'psi, bar, kPa, MPa, Torr, inHg, inH₂O',
    baseUnitId: 'Pa',
    defaultInputUnitId: 'psi',
    defaultPinnedUnitIds: ['psi', 'bar', 'kPa', 'MPa', 'Torr', 'inH2O'],
    keywords: ['vacuum', 'gauge', 'absolute', 'psi', 'bar', 'pascal', 'kpa', 'mpa', 'torr', 'mmhg', 'inhg', 'inh2o', 'atm'],
    quickOffsets: [
      { label: '+1 atm (g→a)', deltaBase: ATM_PA },
      { label: '−1 atm (a→g)', deltaBase: -ATM_PA },
    ],
    units: [
      { id: 'psi', symbol: 'psi', name: 'Pounds per Sq Inch', toBase: PSI_PA },
      { id: 'bar', symbol: 'bar', name: 'Bar', toBase: 1e5 },
      { id: 'kPa', symbol: 'kPa', name: 'Kilopascal', toBase: 1e3 },
      { id: 'MPa', symbol: 'MPa', name: 'Megapascal', toBase: 1e6 },
      { id: 'Pa', symbol: 'Pa', name: 'Pascal (N/m²)', toBase: 1 },
      { id: 'mbar', symbol: 'mbar', name: 'Millibar', toBase: 100 },
      { id: 'atm', symbol: 'atm', name: 'Standard Atmosphere', toBase: ATM_PA },
      { id: 'Torr', symbol: 'Torr', name: 'Torr (mmHg)', toBase: TORR_PA },
      { id: 'inHg', symbol: 'inHg', name: 'Inches of Mercury (0°C)', toBase: 3386.388640341 },
      { id: 'inH2O', symbol: 'inH₂O', name: 'Inches of Water (4°C)', toBase: 249.08891 },
      { id: 'mmH2O', symbol: 'mmH₂O', name: 'Millimeters of Water', toBase: G0 },
    ],
  },
  {
    id: 'flow-volumetric',
    name: 'Volumetric Flow',
    shortName: 'Vol. Flow',
    subtitle: 'L/min, GPM, mL/min, CFM, SCFM, m³/hr',
    baseUnitId: 'm3_s',
    defaultInputUnitId: 'L_min',
    defaultPinnedUnitIds: ['L_min', 'GPM', 'mL_min', 'CFM', 'm3_hr'],
    keywords: ['flow', 'flowrate', 'lpm', 'gpm', 'cfm', 'scfm', 'sccm', 'slpm', 'pump', 'air', 'gas', 'liquid'],
    units: [
      { id: 'L_min', symbol: 'L/min', name: 'Liters per Minute (LPM)', toBase: 1e-3 / 60 },
      { id: 'GPM', symbol: 'GPM', name: 'US Gallons per Minute', toBase: US_GAL_M3 / 60, note: 'US' },
      { id: 'mL_min', symbol: 'mL/min', name: 'Milliliters / min (cc/min)', toBase: 1e-6 / 60 },
      { id: 'CFM', symbol: 'CFM', name: 'Cubic Feet per Minute', toBase: FT3_M3 / 60 },
      { id: 'SCFM', symbol: 'SCFM', name: 'Std Cubic Feet / min', toBase: FT3_M3 / 60, note: 'std T,P' },
      { id: 'sccm', symbol: 'sccm', name: 'Std cc per Minute', toBase: 1e-6 / 60, note: 'std T,P' },
      { id: 'm3_hr', symbol: 'm³/hr', name: 'Cubic Meters per Hour', toBase: 1 / 3600 },
      { id: 'L_hr', symbol: 'L/hr', name: 'Liters per Hour', toBase: 1e-3 / 3600 },
      { id: 'L_s', symbol: 'L/s', name: 'Liters per Second', toBase: 1e-3 },
      { id: 'GPH', symbol: 'GPH', name: 'US Gallons per Hour', toBase: US_GAL_M3 / 3600, note: 'US' },
      { id: 'm3_s', symbol: 'm³/s', name: 'Cubic Meters per Second', toBase: 1 },
    ],
  },
  {
    id: 'flow-mass',
    name: 'Mass Flow',
    shortName: 'Mass Flow',
    subtitle: 'kg/hr, lb/hr, g/min, g/s, kg/s',
    baseUnitId: 'kg_s',
    defaultInputUnitId: 'kg_hr',
    defaultPinnedUnitIds: ['kg_hr', 'lb_hr', 'g_min', 'g_s', 'kg_min'],
    keywords: ['mass flow', 'kg/hr', 'lb/hr', 'g/s', 'g/min', 'coriolis', 'dosing', 'feed rate'],
    units: [
      { id: 'kg_hr', symbol: 'kg/hr', name: 'Kilograms per Hour', toBase: 1 / 3600 },
      { id: 'lb_hr', symbol: 'lb/hr', name: 'Pounds per Hour', toBase: LBM_KG / 3600 },
      { id: 'g_min', symbol: 'g/min', name: 'Grams per Minute', toBase: 1e-3 / 60 },
      { id: 'g_s', symbol: 'g/s', name: 'Grams per Second', toBase: 1e-3 },
      { id: 'kg_min', symbol: 'kg/min', name: 'Kilograms per Minute', toBase: 1 / 60 },
      { id: 'kg_s', symbol: 'kg/s', name: 'Kilograms per Second', toBase: 1 },
      { id: 'lb_min', symbol: 'lb/min', name: 'Pounds per Minute', toBase: LBM_KG / 60 },
      { id: 'lb_s', symbol: 'lb/s', name: 'Pounds per Second', toBase: LBM_KG },
      { id: 'mg_s', symbol: 'mg/s', name: 'Milligrams per Second', toBase: 1e-6 },
    ],
  },
]

export const CONVERTER_MAP: Record<string, ConverterDef> = Object.fromEntries(
  CONVERTERS.map((c) => [c.id, c]),
)
