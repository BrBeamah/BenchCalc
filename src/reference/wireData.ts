export interface WireAwgRow {
  awg: number
  diamMm: number
  diamIn: number
  areaMm2: number
  ohmPerKft: number
  ohmPerKm: number
  ampChassis: number
  ampPanel75C: number
  typicalFuse: string
}

export const WIRE_AWG_DATA: WireAwgRow[] = [
  { awg: 4, diamMm: 5.189, diamIn: 0.2043, areaMm2: 21.15, ohmPerKft: 0.253, ohmPerKm: 0.831, ampChassis: 135, ampPanel75C: 85, typicalFuse: '70–80 A' },
  { awg: 6, diamMm: 4.115, diamIn: 0.162, areaMm2: 13.3, ohmPerKft: 0.403, ohmPerKm: 1.322, ampChassis: 101, ampPanel75C: 65, typicalFuse: '50–60 A' },
  { awg: 8, diamMm: 3.264, diamIn: 0.1285, areaMm2: 8.37, ohmPerKft: 0.641, ohmPerKm: 2.102, ampChassis: 73, ampPanel75C: 50, typicalFuse: '40 A' },
  { awg: 10, diamMm: 2.588, diamIn: 0.1019, areaMm2: 5.26, ohmPerKft: 1.018, ohmPerKm: 3.341, ampChassis: 55, ampPanel75C: 35, typicalFuse: '30 A' },
  { awg: 12, diamMm: 2.053, diamIn: 0.0808, areaMm2: 3.31, ohmPerKft: 1.619, ohmPerKm: 5.311, ampChassis: 41, ampPanel75C: 25, typicalFuse: '20 A' },
  { awg: 14, diamMm: 1.628, diamIn: 0.0641, areaMm2: 2.08, ohmPerKft: 2.575, ohmPerKm: 8.448, ampChassis: 32, ampPanel75C: 20, typicalFuse: '15 A' },
  { awg: 16, diamMm: 1.291, diamIn: 0.0508, areaMm2: 1.31, ohmPerKft: 4.094, ohmPerKm: 13.43, ampChassis: 22, ampPanel75C: 13, typicalFuse: '10 A' },
  { awg: 18, diamMm: 1.024, diamIn: 0.0403, areaMm2: 0.823, ohmPerKft: 6.51, ohmPerKm: 21.36, ampChassis: 16, ampPanel75C: 10, typicalFuse: '7 A' },
  { awg: 20, diamMm: 0.812, diamIn: 0.032, areaMm2: 0.518, ohmPerKft: 10.35, ohmPerKm: 33.96, ampChassis: 11, ampPanel75C: 6, typicalFuse: '5 A' },
  { awg: 22, diamMm: 0.644, diamIn: 0.0253, areaMm2: 0.326, ohmPerKft: 16.46, ohmPerKm: 54.0, ampChassis: 7, ampPanel75C: 3.5, typicalFuse: '3 A' },
  { awg: 24, diamMm: 0.511, diamIn: 0.0201, areaMm2: 0.205, ohmPerKft: 26.17, ohmPerKm: 85.86, ampChassis: 3.5, ampPanel75C: 2.1, typicalFuse: '2 A' },
  { awg: 26, diamMm: 0.405, diamIn: 0.0159, areaMm2: 0.129, ohmPerKft: 41.62, ohmPerKm: 136.5, ampChassis: 2.2, ampPanel75C: 1.3, typicalFuse: '1 A' },
  { awg: 28, diamMm: 0.321, diamIn: 0.0126, areaMm2: 0.081, ohmPerKft: 66.17, ohmPerKm: 217.1, ampChassis: 1.4, ampPanel75C: 0.8, typicalFuse: '0.5 A' },
]
