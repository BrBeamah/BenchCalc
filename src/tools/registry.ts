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
