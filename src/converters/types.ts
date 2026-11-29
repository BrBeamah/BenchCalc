export interface UnitDef {
  id: string
  symbol: string
  name: string
  /** Multiply value in this unit by `toBase` to get the converter's SI base unit. */
  toBase: number
  /** Optional affine conversion to base unit (used for Temperature). */
  toBaseFn?: (value: number) => number
  /** Optional affine conversion from base unit (used for Temperature). */
  fromBaseFn?: (baseValue: number) => number
  /** Optional short badge or reference note (e.g. "US", "std T,P"). */
  note?: string
}

export interface ConverterDef {
  id: string
  name: string
  shortName: string
  subtitle: string
  baseUnitId: string
  defaultInputUnitId: string
  defaultPinnedUnitIds: string[]
  keywords: string[]
  /** If set, this unit row will also display the nearest shop fraction (e.g. 'in'). */
  fractionUnitId?: string
  /** Optional quick offset actions (e.g. ±1 atm for Pressure). */
  quickOffsets?: Array<{
    label: string
    deltaBase: number
  }>
  units: UnitDef[]
}

export function convertUnit(value: number, from: UnitDef, to: UnitDef): number {
  if (from.id === to.id) return value
  const base = from.toBaseFn ? from.toBaseFn(value) : value * from.toBase
  return to.fromBaseFn ? to.fromBaseFn(base) : base / to.toBase
}
