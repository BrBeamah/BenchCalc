export interface ElastomerRow {
  name: string
  code: string
  minTempC: number
  maxTempC: number
  vacuum: 'Excellent' | 'Good' | 'Fair' | 'Poor'
  h2Ch4: string
  oils: string
  solvents: string
  notes: string
}

export const ELASTOMER_DATA: ElastomerRow[] = [
  {
    name: 'Viton (FKM)',
    code: 'FKM',
    minTempC: -20,
    maxTempC: 205,
    vacuum: 'Excellent',
    h2Ch4: 'A (Low perm)',
    oils: 'A',
    solvents: 'B (Poor ketones/amines)',
    notes: 'Default R&D vacuum & gas manifold O-ring; low outgassing.',
  },
  {
    name: 'Kalrez / Perfluoro',
    code: 'FFKM',
    minTempC: -20,
    maxTempC: 315,
    vacuum: 'Excellent',
    h2Ch4: 'A',
    oils: 'A',
    solvents: 'A (Near-universal)',
    notes: 'Extreme temp & aggressive chemical/plasma resistance; high cost.',
  },
  {
    name: 'Buna-N (Nitrile)',
    code: 'NBR',
    minTempC: -40,
    maxTempC: 120,
    vacuum: 'Fair',
    h2Ch4: 'A',
    oils: 'A',
    solvents: 'C (Poor ozone/ketones)',
    notes: 'Economical hydraulic/oil/air seal; avoid high vacuum & UV/ozone.',
  },
  {
    name: 'EPDM',
    code: 'EPDM',
    minTempC: -50,
    maxTempC: 150,
    vacuum: 'Good',
    h2Ch4: 'B',
    oils: 'D (Swells in oil)',
    solvents: 'A (Water, steam, ketones)',
    notes: 'Best for DI water, glycol, steam, and polar solvents; never mineral oil.',
  },
  {
    name: 'Silicone',
    code: 'VMQ',
    minTempC: -60,
    maxTempC: 230,
    vacuum: 'Fair',
    h2Ch4: 'C (High H₂ perm)',
    oils: 'C',
    solvents: 'C',
    notes: 'Wide temp range & low compression set, but high gas permeability.',
  },
  {
    name: 'Fluorosilicone',
    code: 'FVMQ',
    minTempC: -60,
    maxTempC: 200,
    vacuum: 'Good',
    h2Ch4: 'B',
    oils: 'A',
    solvents: 'B',
    notes: 'Combines low-temp flexibility of silicone with fuel/oil resistance.',
  },
  {
    name: 'PTFE (Teflon)',
    code: 'PTFE',
    minTempC: -200,
    maxTempC: 260,
    vacuum: 'Good',
    h2Ch4: 'A',
    oils: 'A',
    solvents: 'A (Inert)',
    notes: 'Non-elastomeric (cold-flows); use energized seals or FEP-encapsulated.',
  },
  {
    name: 'Flexible Graphite',
    code: 'Grafoil',
    minTempC: -200,
    maxTempC: 450,
    vacuum: 'Good',
    h2Ch4: 'A',
    oils: 'A',
    solvents: 'A',
    notes: 'High-temp flange gaskets (up to 450 °C in air, >800 °C in inert N₂/Ar).',
  },
]
