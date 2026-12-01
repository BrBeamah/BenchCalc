export type FlangeCategory = 'kf' | 'cf' | 'iso' | 'npt' | 'vcr' | 'triclamp'

export interface FlangeFittingRow {
  category: FlangeCategory
  size: string
  odOrNom: string
  boreOrPitch: string
  boltOrHex: string
  sealOrNotes: string
}

export const FLANGE_FITTING_DATA: FlangeFittingRow[] = [
  // KF / NW Quick-Flange (ISO 2861)
  { category: 'kf', size: 'KF10 / NW10', odOrNom: '30.0 mm OD', boreOrPitch: '10 mm bore', boltOrHex: 'Clamp (wingnut)', sealOrNotes: 'Centering ring + Viton O-ring (10⁻⁸ Torr)' },
  { category: 'kf', size: 'KF16 / NW16', odOrNom: '30.0 mm OD', boreOrPitch: '16 mm bore', boltOrHex: 'Clamp (wingnut)', sealOrNotes: 'Same OD as KF10; 3/4" tube weld' },
  { category: 'kf', size: 'KF25 / NW25', odOrNom: '40.0 mm OD', boreOrPitch: '25 mm bore', boltOrHex: 'Clamp (wingnut)', sealOrNotes: '1" tube weld; most common lab foreline' },
  { category: 'kf', size: 'KF40 / NW40', odOrNom: '55.0 mm OD', boreOrPitch: '40 mm bore', boltOrHex: 'Clamp (wingnut)', sealOrNotes: '1.5" tube weld' },
  { category: 'kf', size: 'KF50 / NW50', odOrNom: '75.0 mm OD', boreOrPitch: '50 mm bore', boltOrHex: 'Clamp (wingnut)', sealOrNotes: '2" tube weld' },

  // CF / ConFlat UHV Flanges (Copper Gasket, 10⁻¹² Torr)
  { category: 'cf', size: 'CF 1.33" (DN16)', odOrNom: '33.8 mm (1.33")', boreOrPitch: '27.0 mm BC · 16 mm bore', boltOrHex: '6× #8-32 / M4', sealOrNotes: 'OFHC Cu gasket · 450 °C bakeout' },
  { category: 'cf', size: 'CF 2.12" (DN25)', odOrNom: '53.8 mm (2.12")', boreOrPitch: '41.3 mm BC · 25 mm bore', boltOrHex: '4× 1/4-28', sealOrNotes: 'OFHC Cu gasket' },
  { category: 'cf', size: 'CF 2.75" (DN40)', odOrNom: '69.9 mm (2.75")', boreOrPitch: '58.7 mm BC · 38 mm bore', boltOrHex: '6× 1/4-28 / M6', sealOrNotes: 'Most common UHV port · 1.5" tube' },
  { category: 'cf', size: 'CF 3.38" (DN50)', odOrNom: '85.7 mm (3.38")', boreOrPitch: '72.4 mm BC · 51 mm bore', boltOrHex: '8× 5/16-24', sealOrNotes: '2" tube' },
  { category: 'cf', size: 'CF 4.50" (DN63)', odOrNom: '114.3 mm (4.50")', boreOrPitch: '92.2 mm BC · 63 mm bore', boltOrHex: '8× 5/16-24 / M8', sealOrNotes: '2.5" tube' },
  { category: 'cf', size: 'CF 6.00" (DN100)', odOrNom: '152.4 mm (6.00")', boreOrPitch: '130.3 mm BC · 100 mm bore', boltOrHex: '16× 5/16-24 / M8', sealOrNotes: '4" tube' },
  { category: 'cf', size: 'CF 8.00" (DN150)', odOrNom: '203.2 mm (8.00")', boreOrPitch: '181.1 mm BC · 150 mm bore', boltOrHex: '20× 5/16-24 / M8', sealOrNotes: '6" tube' },

  // ISO-K Clamped Vacuum Flanges
  { category: 'iso', size: 'ISO-K 63', odOrNom: '95.0 mm OD', boreOrPitch: '63 mm bore', boltOrHex: '4× M8 claw clamps', sealOrNotes: 'Centering ring + Viton O-ring' },
  { category: 'iso', size: 'ISO-K 80', odOrNom: '110.0 mm OD', boreOrPitch: '80 mm bore', boltOrHex: '4–8× M8 claw clamps', sealOrNotes: 'Centering ring + Viton O-ring' },
  { category: 'iso', size: 'ISO-K 100', odOrNom: '130.0 mm OD', boreOrPitch: '100 mm bore', boltOrHex: '4–8× M8 claw clamps', sealOrNotes: 'Centering ring + Viton O-ring' },
  { category: 'iso', size: 'ISO-K 160', odOrNom: '180.0 mm OD', boreOrPitch: '160 mm bore', boltOrHex: '8× M10 claw clamps', sealOrNotes: 'Centering ring + Viton O-ring' },
  { category: 'iso', size: 'ISO-K 200', odOrNom: '240.0 mm OD', boreOrPitch: '200 mm bore', boltOrHex: '8–12× M10 claw clamps', sealOrNotes: 'Centering ring + Viton O-ring' },
  { category: 'iso', size: 'ISO-K 250', odOrNom: '290.0 mm OD', boreOrPitch: '250 mm bore', boltOrHex: '12× M10 claw clamps', sealOrNotes: 'Centering ring + Viton O-ring' },

  // NPT Tapered Pipe Threads (ASME B1.20.1, 1:16 taper)
  { category: 'npt', size: '1/16" NPT', odOrNom: '0.3125" (7.94 mm) OD', boreOrPitch: '27 TPI', boltOrHex: 'Tap drill: D (0.246")', sealOrNotes: 'PTFE tape or paste required' },
  { category: 'npt', size: '1/8" NPT', odOrNom: '0.405" (10.29 mm) OD', boreOrPitch: '27 TPI', boltOrHex: 'Tap drill: R (0.339")', sealOrNotes: 'Most common gauge / manifold port' },
  { category: 'npt', size: '1/4" NPT', odOrNom: '0.540" (13.72 mm) OD', boreOrPitch: '18 TPI', boltOrHex: 'Tap drill: 7/16" (0.4375")', sealOrNotes: 'Standard regulator / valve port' },
  { category: 'npt', size: '3/8" NPT', odOrNom: '0.675" (17.15 mm) OD', boreOrPitch: '18 TPI', boltOrHex: 'Tap drill: 37/64" (0.578")', sealOrNotes: 'Medium flow process port' },
  { category: 'npt', size: '1/2" NPT', odOrNom: '0.840" (21.34 mm) OD', boreOrPitch: '14 TPI', boltOrHex: 'Tap drill: 23/32" (0.719")', sealOrNotes: 'Common utility & process line' },
  { category: 'npt', size: '3/4" NPT', odOrNom: '1.050" (26.67 mm) OD', boreOrPitch: '14 TPI', boltOrHex: 'Tap drill: 59/64" (0.922")', sealOrNotes: 'High-flow process / chiller port' },
  { category: 'npt', size: '1" NPT', odOrNom: '1.315" (33.40 mm) OD', boreOrPitch: '11.5 TPI', boltOrHex: 'Tap drill: 1-5/32" (1.156")', sealOrNotes: 'Header / main supply line' },

  // VCR Metal Gasket Face Seal (Swagelok UHP)
  { category: 'vcr', size: '1/8" VCR', odOrNom: '5/16-24 thread', boreOrPitch: '0.09" (2.3 mm) bore', boltOrHex: '7/16" female hex', sealOrNotes: '316L / Ni metal gasket · UHP H₂/gas' },
  { category: 'vcr', size: '1/4" VCR', odOrNom: '9/16-18 thread', boreOrPitch: '0.18" (4.6 mm) bore', boltOrHex: '3/4" female hex', sealOrNotes: 'Standard MFC / gas stick fitting · 1/8 turn past finger tight' },
  { category: 'vcr', size: '1/2" VCR', odOrNom: '7/8-14 thread', boreOrPitch: '0.40" (10.2 mm) bore', boltOrHex: '1-1/16" female hex', sealOrNotes: 'High-flow UHP gas / vacuum line' },
  { category: 'vcr', size: '3/4" VCR', odOrNom: '1-3/16-12 thread', boreOrPitch: '0.62" (15.7 mm) bore', boltOrHex: '1-1/2" female hex', sealOrNotes: 'Large UHP manifold line' },
  { category: 'vcr', size: '1" VCR', odOrNom: '1-7/16-12 thread', boreOrPitch: '0.87" (22.1 mm) bore', boltOrHex: '1-3/4" female hex', sealOrNotes: 'Header / pump line' },

  // Tri-Clamp Sanitary Ferrules (ASME BPE / 3A)
  { category: 'triclamp', size: '1/2" Tri-Clamp', odOrNom: '0.984" (25.0 mm) flange', boreOrPitch: '0.370" (9.4 mm) ID · 1/2" tube', boltOrHex: 'Mini clamp (1/2"–3/4")', sealOrNotes: 'PTFE / EPDM / Viton sanitary gasket' },
  { category: 'triclamp', size: '3/4" Tri-Clamp', odOrNom: '0.984" (25.0 mm) flange', boreOrPitch: '0.620" (15.7 mm) ID · 3/4" tube', boltOrHex: 'Mini clamp (1/2"–3/4")', sealOrNotes: 'Same 25 mm flange OD as 1/2" TC' },
  { category: 'triclamp', size: '1" Tri-Clamp', odOrNom: '1.984" (50.4 mm) flange', boreOrPitch: '0.870" (22.1 mm) ID · 1" tube', boltOrHex: 'Std clamp (1"–1.5")', sealOrNotes: 'Same 50.4 mm flange OD as 1.5" TC' },
  { category: 'triclamp', size: '1.5" Tri-Clamp', odOrNom: '1.984" (50.4 mm) flange', boreOrPitch: '1.370" (34.8 mm) ID · 1.5" tube', boltOrHex: 'Std clamp (1"–1.5")', sealOrNotes: 'Most common sanitary process port' },
  { category: 'triclamp', size: '2" Tri-Clamp', odOrNom: '2.516" (63.9 mm) flange', boreOrPitch: '1.870" (47.5 mm) ID · 2" tube', boltOrHex: '2" clamp', sealOrNotes: 'PTFE / EPDM / Viton / Silicone gasket' },
  { category: 'triclamp', size: '2.5" Tri-Clamp', odOrNom: '3.047" (77.4 mm) flange', boreOrPitch: '2.370" (60.2 mm) ID · 2.5" tube', boltOrHex: '2.5" clamp', sealOrNotes: '0.065" wall sanitary 316L tube' },
  { category: 'triclamp', size: '3" Tri-Clamp', odOrNom: '3.579" (90.9 mm) flange', boreOrPitch: '2.870" (72.9 mm) ID · 3" tube', boltOrHex: '3" clamp', sealOrNotes: '0.065" wall sanitary 316L tube' },
  { category: 'triclamp', size: '4" Tri-Clamp', odOrNom: '4.682" (118.9 mm) flange', boreOrPitch: '3.834" (97.4 mm) ID · 4" tube', boltOrHex: '4" clamp', sealOrNotes: '0.083" wall sanitary 316L tube' },
  { category: 'triclamp', size: '6" Tri-Clamp', odOrNom: '6.562" (166.7 mm) flange', boreOrPitch: '5.782" (146.9 mm) ID · 6" tube', boltOrHex: '6" clamp', sealOrNotes: '0.109" wall sanitary 316L tube' },
]
