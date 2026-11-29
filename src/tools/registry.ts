import { CONVERTERS } from '../converters/definitions'

export type ToolKind = 'converter' | 'calculator' | 'custom'

export interface ToolRegistryItem {
  id: string
  kind: ToolKind
  name: string
  shortName: string
  subtitle: string
  badge: string
  keywords: string[]
}

export const CALCULATOR_TOOL: ToolRegistryItem = {
  id: 'calculator',
  kind: 'calculator',
  name: 'Scientific Calculator',
  shortName: 'Calculator',
  subtitle: 'Expressions, SI prefixes (k, M, m, µ), tape',
  badge: 'MATH',
  keywords: ['calc', 'math', 'scientific', 'expression', 'sin', 'cos', 'log', 'sqrt', 'si', 'prefix'],
}

export const CUSTOM_TOOLS: ToolRegistryItem[] = [
  {
    id: 'pipe-flow',
    kind: 'custom',
    name: 'Pipe Velocity & Reynolds',
    shortName: 'Pipe Flow',
    subtitle: 'Velocity, Re, flow regime, dynamic pressure',
    badge: 'PROCESS',
    keywords: ['pipe', 'tube', 'velocity', 'reynolds', 'laminar', 'turbulent', 'fluid', 'id', 'pressure', 'water', 'air'],
  },
  {
    id: 'gas-flow',
    kind: 'custom',
    name: 'Multi-Gas Flow Pipe Math',
    shortName: 'Multi-Gas Flow',
    subtitle: 'Multi-gas blend (H₂, Ar, CH₄, N₂, Air) · SLPM, ΔP, velocity, Re',
    badge: 'PROCESS',
    keywords: [
      'multi',
      'mixture',
      'blend',
      'gas',
      'velocity',
      'backpressure',
      'pressure drop',
      'reynolds',
      'slpm',
      'sccm',
      'hydrogen',
      'h2',
      'argon',
      'ar',
      'methane',
      'ch4',
      'nitrogen',
      'n2',
      'air',
      'pipe',
      'tube',
      'darcy',
    ],
  },
  {
    id: 'orifice-flow',
    kind: 'custom',
    name: 'Orifice / Cv & Choked Gas Flow',
    shortName: 'Orifice / Cv',
    subtitle: 'Sonic/subsonic orifice & valve Cv gas flow',
    badge: 'PROCESS',
    keywords: ['orifice', 'cv', 'valve', 'choked', 'sonic', 'subsonic', 'needle', 'slpm', 'scfm', 'h2', 'ar', 'ch4', 'n2', 'air'],
  },
  {
    id: 'thermal-power',
    kind: 'custom',
    name: 'Gas / Fluid Heating & Cooling',
    shortName: 'Heat / Cool',
    subtitle: 'Q = ṁ·Cp·ΔT heater & chiller sizing',
    badge: 'THERMAL',
    keywords: ['heat', 'heating', 'cooling', 'chiller', 'heater', 'power', 'kw', 'watt', 'btu', 'cp', 'thermal', 'slpm', 'water', 'glycol'],
  },
  {
    id: 'purge-time',
    kind: 'custom',
    name: 'Purge & Residence Time',
    shortName: 'Purge Time',
    subtitle: 'Chamber volume exchanges & residual C/C₀',
    badge: 'PROCESS',
    keywords: ['purge', 'residence', 'tau', 'chamber', 'reactor', 'dilution', 'o2', 'oxygen', 'ppm', 'slpm', 'exchange', 'cstr'],
  },
  {
    id: 'ohms-law',
    kind: 'custom',
    name: "Ohm's Law & Heater Power",
    shortName: "Ohm's Law",
    subtitle: 'DC/1Φ/3Φ V, I, R, P & AWG voltage drop',
    badge: 'ELEC',
    keywords: ['ohm', 'voltage', 'current', 'amp', 'resistance', 'watt', 'power', 'heater', '3-phase', 'awg', 'wire', 'drop', 'electrical'],
  },
  {
    id: 'thermal-expansion',
    kind: 'custom',
    name: 'Thermal Expansion',
    shortName: 'Expansion',
    subtitle: 'ΔL = α·L·ΔT for SS316, Al, Inconel, quartz, alumina',
    badge: 'MECH',
    keywords: ['expansion', 'cte', 'thermal', 'clearance', 'fit', 'ss316', 'stainless', 'aluminum', 'inconel', 'quartz', 'alumina', 'ptfe', 'thou'],
  },
  {
    id: 'tap-drill',
    kind: 'custom',
    name: 'Tap & Clearance Drill',
    shortName: 'Tap / Drill',
    subtitle: 'Metric & UNC/UNF tap drills + custom formula',
    badge: 'MECH',
    keywords: ['tap', 'drill', 'thread', 'bolt', 'screw', 'clearance', 'metric', 'unc', 'unf', 'm3', 'm4', 'm5', 'm6', '1/4-20'],
  },
]

export const CONVERTER_TOOLS: ToolRegistryItem[] = CONVERTERS.map((c) => ({
  id: c.id,
  kind: 'converter',
  name: c.name,
  shortName: c.shortName,
  subtitle: c.subtitle,
  badge: 'UNIT',
  keywords: [
    ...c.keywords,
    ...c.units.flatMap((u) => [u.symbol.toLowerCase(), u.name.toLowerCase(), u.id.toLowerCase()]),
  ],
}))

export const ALL_TOOLS: ToolRegistryItem[] = [
  CALCULATOR_TOOL,
  ...CONVERTER_TOOLS,
  ...CUSTOM_TOOLS,
]

export const TOOL_MAP: Record<string, ToolRegistryItem> = Object.fromEntries(
  ALL_TOOLS.map((t) => [t.id, t]),
)
