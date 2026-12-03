import { CONVERTERS } from '../converters/definitions'

export type ToolKind = 'converter' | 'simple' | 'custom' | 'cnc' | 'reference'
export type ToolDomain = 'fluid' | 'geometry' | 'thermal' | 'mechanical' | 'electrical' | 'cnc'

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
  | 'settings'
  | 'grid'
  | 'target'
  | 'slot'
  | 'buoyancy'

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
  cnc: 'Haas VF-1',
}

export const DOMAIN_ORDER: ToolDomain[] = [
  'fluid',
  'geometry',
  'thermal',
  'mechanical',
  'electrical',
  'cnc',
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
  {
    id: 'richardson',
    kind: 'custom',
    domain: 'fluid',
    iconId: 'buoyancy',
    name: 'Richardson Number (Mixed Convection)',
    shortName: 'Richardson (Ri)',
    subtitle: 'Ri = Gr/Re² from multi-gas streams of varying T & flow',
    badge: 'PROCESS',
    keywords: [
      'richardson', 'ri', 'grashof', 'gr', 'reynolds', 'buoyancy', 'convection',
      'mixed', 'natural', 'forced', 'adiabatic', 'mixing', 'gas', 'reactor', 'tube',
      'h2', 'ar', 'ch4', 'n2', 'air', 'slpm', 'thermal',
    ],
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

export const CNC_TOOLS: ToolRegistryItem[] = [
  {
    id: 'cnc-facing',
    kind: 'cnc',
    domain: 'cnc',
    iconId: 'slot',
    name: 'Facing (G-Code)',
    shortName: 'CNC Face',
    subtitle: 'Haas VF-1 rectangular facing with Z passes & lead-in/out',
    badge: 'CNC',
    keywords: ['cnc', 'gcode', 'g-code', 'haas', 'vf1', 'facing', 'face', 'mill', 'nc'],
  },
  {
    id: 'cnc-drilling',
    kind: 'cnc',
    domain: 'cnc',
    iconId: 'grid',
    name: 'Bolt Circle / Grid Drill',
    shortName: 'CNC Drill',
    subtitle: 'Haas VF-1 BCD & X/Y grid drilling (expanded G01 peck)',
    badge: 'CNC',
    keywords: ['cnc', 'gcode', 'haas', 'vf1', 'drill', 'peck', 'g81', 'g83', 'bcd', 'bolt circle', 'grid', 'hole'],
  },
  {
    id: 'cnc-circle-pocket',
    kind: 'cnc',
    domain: 'cnc',
    iconId: 'target',
    name: 'Circular Pocket / Bore',
    shortName: 'CNC Bore',
    subtitle: 'Haas VF-1 helical ramp & spiral circular pocket + finish pass',
    badge: 'CNC',
    keywords: ['cnc', 'gcode', 'haas', 'vf1', 'pocket', 'bore', 'circular', 'helical', 'spiral', 'mill'],
  },
  {
    id: 'cnc-oring-groove',
    kind: 'cnc',
    domain: 'cnc',
    iconId: 'oring',
    name: 'O-Ring Face Groove',
    shortName: 'CNC O-Ring',
    subtitle: 'Haas VF-1 circular O-ring face groove with AS568 quick-fill',
    badge: 'CNC',
    keywords: ['cnc', 'gcode', 'haas', 'vf1', 'oring', 'o-ring', 'groove', 'gland', 'face', 'as568'],
  },
  {
    id: 'cnc-rect-pocket',
    kind: 'cnc',
    domain: 'cnc',
    iconId: 'square',
    name: 'Rect Pocket / Slot',
    shortName: 'CNC Pocket',
    subtitle: 'Haas VF-1 ramped rectangular pocket & linear slot + finish pass',
    badge: 'CNC',
    keywords: ['cnc', 'gcode', 'haas', 'vf1', 'pocket', 'rectangular', 'slot', 'ramp', 'mill'],
  },
  {
    id: 'cnc-boss',
    kind: 'cnc',
    domain: 'cnc',
    iconId: 'circle',
    name: 'Circular Boss / OD',
    shortName: 'CNC Boss',
    subtitle: 'Haas VF-1 outside circular climb profile + finish pass',
    badge: 'CNC',
    keywords: ['cnc', 'gcode', 'haas', 'vf1', 'boss', 'od', 'profile', 'outside', 'flange', 'mill'],
  },
  {
    id: 'cnc-complex-hole',
    kind: 'cnc',
    domain: 'cnc',
    iconId: 'crosshair',
    name: 'Complex / Stepped Hole',
    shortName: 'Complex Hole',
    subtitle: 'Haas VF-1 multi-tool stepped drill, peck drill & counterbore',
    badge: 'CNC',
    keywords: ['cnc', 'gcode', 'haas', 'vf1', 'complex', 'stepped', 'hole', 'counterbore', 'cbore', 'multi-tool', 'drill', 'peck'],
  },
  {
    id: 'cnc-settings',
    kind: 'cnc',
    domain: 'cnc',
    iconId: 'settings',
    name: 'VF-1 Machine Settings',
    shortName: 'VF-1 Setup',
    subtitle: 'Max RPM (10k), max feed, travel envelope (20×16×20), WCS & Safe Z',
    badge: 'CNC',
    keywords: ['cnc', 'settings', 'haas', 'vf1', 'rpm', 'travel', 'feed', 'limit', 'wcs', 'g54', 'coolant'],
  },
]

export const ALL_TOOLS: ToolRegistryItem[] = [
  ...CONVERTER_TOOLS,
  ...SIMPLE_TOOLS,
  ...CUSTOM_TOOLS,
  ...CNC_TOOLS,
  ...REFERENCE_TOOLS,
]

export const TOOL_MAP: Record<string, ToolRegistryItem> = Object.fromEntries(
  ALL_TOOLS.map((t) => [t.id, t]),
)
