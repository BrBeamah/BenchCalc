import { CONVERTERS } from '../converters/definitions'

export type ToolKind = 'converter' | 'simple' | 'custom' | 'reference'
export type ToolDomain = 'fluid' | 'geometry' | 'thermal' | 'mechanical' | 'electrical'

export type ToolIconId =
  | 'gauge'
  | 'waves'
  | 'wind'
  | 'ruler'
  | 'square'
  | 'box'
  | 'thermometer'
  | 'flame'
  | 'force'
  | 'wrench'
  | 'disc'
  | 'timer'
  | 'expand'
  | 'zap'
  | 'oring'
  | 'cylinder'
  | 'shield'
  | 'layers'
  | 'crosshair'
  | 'hexagon'
  | 'cable'
  | 'triangle'
  | 'circle'

export type RefTabId =
  | 'tap-bolt'
  | 'orings'
  | 'pipe-tube'
  | 'materials'
  | 'drills'
  | 'elastomers'
  | 'flanges'
  | 'wire'

export const DOMAIN_LABELS: Record<ToolDomain, string> = {
  fluid: 'Fluid & Gas',
  geometry: 'Geometry',
  thermal: 'Thermal & Power',
  mechanical: 'Mechanical & Shop',
  electrical: 'Electrical',
}

export const DOMAIN_ORDER: ToolDomain[] = [
  'fluid',
  'geometry',
  'thermal',
  'mechanical',
  'electrical',
]

export interface ToolRegistryItem {
  id: string
  kind: ToolKind
  domain: ToolDomain
  iconId: ToolIconId
  name: string
  shortName: string
  subtitle: string
  badge: string
  keywords: string[]
  /** For kind === 'reference', which tab in ReferenceTablesView to open */
  refTab?: RefTabId
}

const CONVERTER_META: Record<string, { domain: ToolDomain; iconId: ToolIconId; order: number }> = {
  pressure: { domain: 'fluid', iconId: 'gauge', order: 1 },
  'flow-volumetric': { domain: 'fluid', iconId: 'waves', order: 2 },
  'flow-mass': { domain: 'fluid', iconId: 'wind', order: 3 },
  length: { domain: 'geometry', iconId: 'ruler', order: 4 },
  area: { domain: 'geometry', iconId: 'square', order: 5 },
  volume: { domain: 'geometry', iconId: 'box', order: 6 },
  temperature: { domain: 'thermal', iconId: 'thermometer', order: 7 },
  power: { domain: 'thermal', iconId: 'flame', order: 8 },
  force: { domain: 'mechanical', iconId: 'force', order: 9 },
  torque: { domain: 'mechanical', iconId: 'wrench', order: 10 },
}

export const CONVERTER_TOOLS: ToolRegistryItem[] = CONVERTERS.map((c) => {
  const meta = CONVERTER_META[c.id] ?? { domain: 'geometry' as ToolDomain, iconId: 'ruler' as ToolIconId, order: 99 }
  return {
    id: c.id,
    kind: 'converter' as const,
    domain: meta.domain,
    iconId: meta.iconId,
    name: c.name,
    shortName: c.shortName,
    subtitle: c.subtitle,
    badge: 'UNIT',
    keywords: [
      ...c.keywords,
      ...c.units.flatMap((u) => [u.symbol.toLowerCase(), u.name.toLowerCase(), u.id.toLowerCase()]),
    ],
  }
}).sort((a, b) => (CONVERTER_META[a.id]?.order ?? 99) - (CONVERTER_META[b.id]?.order ?? 99))

export const CUSTOM_TOOLS: ToolRegistryItem[] = [
  // Fluid & Gas
  {
    id: 'gas-flow',
    kind: 'custom',
    domain: 'fluid',
    iconId: 'wind',
    name: 'Multi-Gas Flow Pipe Math',
    shortName: 'Multi-Gas Flow',
    subtitle: 'Multi-gas blend (H₂, Ar, CH₄, N₂, Air) · SLPM, ΔP, velocity, Re',
    badge: 'PROCESS',
    keywords: [
      'multi', 'mixture', 'blend', 'gas', 'velocity', 'backpressure', 'pressure drop',
      'reynolds', 'slpm', 'sccm', 'hydrogen', 'h2', 'argon', 'ar', 'methane', 'ch4',
      'nitrogen', 'n2', 'air', 'pipe', 'tube', 'darcy', 'inh2o',
    ],
  },
  {
    id: 'pipe-flow',
    kind: 'custom',
    domain: 'fluid',
    iconId: 'waves',
    name: 'Pipe Velocity & Reynolds',
    shortName: 'Pipe Flow',
    subtitle: 'Velocity, Re, flow regime, dynamic pressure',
    badge: 'PROCESS',
    keywords: ['pipe', 'tube', 'velocity', 'reynolds', 'laminar', 'turbulent', 'fluid', 'id', 'pressure', 'water', 'air'],
  },
  {
    id: 'orifice-flow',
    kind: 'custom',
    domain: 'fluid',
    iconId: 'disc',
    name: 'Orifice / Cv & Choked Gas',
    shortName: 'Orifice / Cv',
    subtitle: 'Sonic/subsonic orifice & valve Cv gas flow',
    badge: 'PROCESS',
    keywords: ['orifice', 'cv', 'valve', 'choked', 'sonic', 'subsonic', 'needle', 'slpm', 'scfm', 'h2', 'ar', 'ch4', 'n2', 'air'],
  },
  {
    id: 'purge-time',
    kind: 'custom',
    domain: 'fluid',
    iconId: 'timer',
    name: 'Purge & Residence Time',
    shortName: 'Purge Time',
    subtitle: 'Chamber volume exchanges & residual C/C₀',
    badge: 'PROCESS',
    keywords: ['purge', 'residence', 'tau', 'chamber', 'reactor', 'dilution', 'o2', 'oxygen', 'ppm', 'slpm', 'exchange', 'cstr'],
  },
  // Thermal & Power
  {
    id: 'thermal-power',
    kind: 'custom',
    domain: 'thermal',
    iconId: 'flame',
    name: 'Gas / Fluid Heating & Cooling',
    shortName: 'Heat / Cool',
    subtitle: 'Q = ṁ·Cp·ΔT heater & chiller sizing',
    badge: 'THERMAL',
    keywords: ['heat', 'heating', 'cooling', 'chiller', 'heater', 'power', 'kw', 'watt', 'btu', 'cp', 'thermal', 'slpm', 'water', 'glycol'],
  },
  // Mechanical & Shop
  {
    id: 'thermal-expansion',
    kind: 'custom',
    domain: 'mechanical',
    iconId: 'expand',
    name: 'Thermal Expansion',
    shortName: 'Expansion',
    subtitle: 'ΔL = α·L·ΔT for SS316, Al, Inconel, quartz, alumina',
    badge: 'MECH',
    keywords: ['expansion', 'cte', 'thermal', 'clearance', 'fit', 'ss316', 'stainless', 'aluminum', 'inconel', 'quartz', 'alumina', 'ptfe', 'thou'],
  },
  // Electrical
  {
    id: 'ohms-law',
    kind: 'custom',
    domain: 'electrical',
    iconId: 'zap',
    name: "Ohm's Law & Heater Power",
    shortName: "Ohm's Law",
    subtitle: 'DC/1Φ/3Φ V, I, R, P & AWG voltage drop',
    badge: 'ELEC',
    keywords: ['ohm', 'voltage', 'current', 'amp', 'resistance', 'watt', 'power', 'heater', '3-phase', 'awg', 'wire', 'drop', 'electrical'],
  },
]

export const REFERENCE_TOOLS: ToolRegistryItem[] = [
  // Fluid & Gas
  {
    id: 'ref-orings',
    kind: 'reference',
    domain: 'fluid',
    iconId: 'oring',
    refTab: 'orings',
    name: 'O-Rings (AS568)',
    shortName: 'O-Rings',
    subtitle: 'AS568 sizes + radial, face, sliding & rotary groove sizing',
    badge: 'REF',
    keywords: ['oring', 'o-ring', 'as568', 'groove', 'gland', 'radial', 'face', 'sliding', 'rotary', 'seal', 'dash'],
  },
  {
    id: 'ref-pipe-tube',
    kind: 'reference',
    domain: 'fluid',
    iconId: 'cylinder',
    refTab: 'pipe-tube',
    name: 'Pipe & Tubing Sizes',
    shortName: 'Pipe & Tube',
    subtitle: 'Swagelok fractional/metric tubing & ASME Sch 10/40/80/160 pipe',
    badge: 'REF',
    keywords: ['swagelok', 'tubing', 'tube', 'pipe', 'schedule', 'sch10', 'sch40', 'sch80', 'sch160', 'nps', 'id', 'od', 'wall'],
  },
  {
    id: 'ref-elastomers',
    kind: 'reference',
    domain: 'fluid',
    iconId: 'shield',
    refTab: 'elastomers',
    name: 'Elastomers & Seals',
    shortName: 'Elastomers',
    subtitle: 'Viton, Kalrez, Buna-N, EPDM, Silicone, PTFE, Graphite ratings',
    badge: 'REF',
    keywords: ['elastomer', 'seal', 'viton', 'fkm', 'kalrez', 'ffkm', 'buna', 'nbr', 'epdm', 'silicone', 'ptfe', 'graphite', 'vacuum'],
  },
  {
    id: 'ref-flanges',
    kind: 'reference',
    domain: 'fluid',
    iconId: 'layers',
    refTab: 'flanges',
    name: 'Vacuum Flanges & Fittings',
    shortName: 'Flanges',
    subtitle: 'KF/NW, CF/ConFlat, ISO-K, NPT, VCR, Tri-Clamp specs',
    badge: 'REF',
    keywords: ['flange', 'vacuum', 'kf', 'kf16', 'kf25', 'kf40', 'nw', 'cf', 'conflat', 'iso-k', 'npt', 'vcr', 'triclamp', 'tri-clamp', 'sanitary', 'ferrule', 'fitting'],
  },
  // Mechanical & Shop
  {
    id: 'ref-tap-bolt',
    kind: 'reference',
    domain: 'mechanical',
    iconId: 'wrench',
    refTab: 'tap-bolt',
    name: 'Tap & Bolt Chart',
    shortName: 'Tap & Bolt',
    subtitle: 'Imperial & Metric major/minor Ø, tap drills & clearance holes',
    badge: 'REF',
    keywords: ['tap', 'bolt', 'thread', 'screw', 'major', 'minor', 'clearance', 'unc', 'unf', 'metric', '1/4-20', 'm4', 'm6'],
  },
  {
    id: 'ref-drills',
    kind: 'reference',
    domain: 'mechanical',
    iconId: 'crosshair',
    refTab: 'drills',
    name: 'Drill Bit Sizes',
    shortName: 'Drill Bits',
    subtitle: 'Fractional, #1–#80, A–Z & Metric decimal lookup',
    badge: 'REF',
    keywords: ['drill', 'bit', 'fractional', 'number', 'letter', 'metric', 'decimal', 'hole', 'size'],
  },
  {
    id: 'ref-materials',
    kind: 'reference',
    domain: 'mechanical',
    iconId: 'hexagon',
    refTab: 'materials',
    name: 'Materials Thermal & Mech',
    shortName: 'Materials',
    subtitle: 'Service/creep & melting temps for metals, plastics & ceramics',
    badge: 'REF',
    keywords: ['material', 'metal', 'plastic', 'ceramic', 'creep', 'melting', 'hdt', 'ss316', '304', 'al6061', 'inconel', 'peek', 'ptfe', 'quartz', 'alumina'],
  },
  // Electrical
  {
    id: 'ref-wire',
    kind: 'reference',
    domain: 'electrical',
    iconId: 'cable',
    refTab: 'wire',
    name: 'Wire Gauge (AWG)',
    shortName: 'Wire AWG',
    subtitle: 'AWG 4–28 diameter, Ω/kft, ampacity & fuse sizing',
    badge: 'REF',
    keywords: ['wire', 'awg', 'gauge', 'ampacity', 'resistance', 'fuse', 'breaker', 'copper', 'electrical'],
  },
]

export const SIMPLE_TOOLS: ToolRegistryItem[] = [
  {
    id: 'triangle-solver',
    kind: 'simple',
    domain: 'geometry',
    iconId: 'triangle',
    name: 'Triangle Solver',
    shortName: 'Triangle',
    subtitle: 'Solve sides, angles, area & height (SSS, SAS, ASA, AAS, SSA)',
    badge: 'SIMPLE',
    keywords: ['triangle', 'trig', 'angle', 'side', 'hypotenuse', 'right', 'pythagorean', 'sin', 'cos', 'tan', 'area', 'perimeter'],
  },
  {
    id: 'circle-cylinder',
    kind: 'simple',
    domain: 'geometry',
    iconId: 'circle',
    name: 'Circle, Ring & Cylinder',
    shortName: 'Circle / Cyl',
    subtitle: 'OD/ID area, circumference, wall thickness & cylinder volume',
    badge: 'SIMPLE',
    keywords: ['circle', 'ring', 'annulus', 'cylinder', 'tube', 'diameter', 'radius', 'circumference', 'area', 'volume', 'surface'],
  },
]

export const ALL_TOOLS: ToolRegistryItem[] = [
  ...CONVERTER_TOOLS,
  ...SIMPLE_TOOLS,
  ...CUSTOM_TOOLS,
  ...REFERENCE_TOOLS,
]

export const TOOL_MAP: Record<string, ToolRegistryItem> = Object.fromEntries(
  ALL_TOOLS.map((t) => [t.id, t]),
)
