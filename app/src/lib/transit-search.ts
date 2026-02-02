import type { SubwayColor, Borough } from './types'
import { SUBWAY_LINES, MTA_COLORS, METRO_NORTH_LINES, LIRR_LINES } from './constants'

// ---------------------------------------------------------------------------
// Transit search result types
// ---------------------------------------------------------------------------
export interface TransitResult {
  label: string
  subtitle: string
  mode: 'subway' | 'bus' | 'rail'
  line?: string
  color?: SubwayColor
  hexColor?: string
  busNumber?: string
  borough?: Borough
  lat: number
  lng: number
}

// ---------------------------------------------------------------------------
// Representative station coordinates for subway lines
// ---------------------------------------------------------------------------
const SUBWAY_STATIONS: Record<string, { lat: number; lng: number }> = {
  '1': { lat: 40.7614, lng: -73.9776 }, // Times Sq
  '2': { lat: 40.7614, lng: -73.9776 },
  '3': { lat: 40.7614, lng: -73.9776 },
  '4': { lat: 40.7489, lng: -73.9680 }, // Grand Central
  '5': { lat: 40.7489, lng: -73.9680 },
  '6': { lat: 40.7489, lng: -73.9680 },
  A: { lat: 40.7614, lng: -73.9776 },
  C: { lat: 40.7614, lng: -73.9776 },
  E: { lat: 40.7614, lng: -73.9776 },
  B: { lat: 40.7359, lng: -73.9909 }, // West 4th
  D: { lat: 40.7359, lng: -73.9909 },
  F: { lat: 40.7359, lng: -73.9909 },
  M: { lat: 40.7359, lng: -73.9909 },
  G: { lat: 40.7259, lng: -73.9545 }, // Greenpoint
  L: { lat: 40.7307, lng: -73.9501 }, // Union Sq / 1st Ave
  J: { lat: 40.7027, lng: -73.9387 }, // Marcy
  Z: { lat: 40.7027, lng: -73.9387 },
  N: { lat: 40.7614, lng: -73.9776 }, // Times Sq
  Q: { lat: 40.7614, lng: -73.9776 },
  R: { lat: 40.7614, lng: -73.9776 },
  W: { lat: 40.7614, lng: -73.9776 },
  '7': { lat: 40.7527, lng: -73.9772 }, // Grand Central
  S: { lat: 40.7527, lng: -73.9772 }, // Shuttle
}

// ---------------------------------------------------------------------------
// Build flat subway index
// ---------------------------------------------------------------------------
interface SubwayEntry {
  line: string
  color: SubwayColor
  hexColor: string
  lat: number
  lng: number
}

const SUBWAY_INDEX: SubwayEntry[] = (() => {
  const entries: SubwayEntry[] = []
  for (const [color, lines] of Object.entries(SUBWAY_LINES)) {
    for (const line of lines) {
      entries.push({
        line,
        color: color as SubwayColor,
        hexColor: MTA_COLORS[color as SubwayColor],
        lat: SUBWAY_STATIONS[line]?.lat ?? 40.7527,
        lng: SUBWAY_STATIONS[line]?.lng ?? -73.9772,
      })
    }
  }
  return entries
})()

// ---------------------------------------------------------------------------
// Bus pattern: B/Q/M/Bx/S/SIM + number
// ---------------------------------------------------------------------------
const BUS_PATTERN = /^(B|Q|M|Bx|S|SIM)\s*(\d+)/i

const BUS_BOROUGH_MAP: Record<string, Borough> = {
  b: 'Brooklyn',
  q: 'Queens',
  m: 'Manhattan',
  bx: 'The Bronx',
  s: 'Staten Island',
  sim: 'Staten Island',
}

// Default borough center coordinates
const BOROUGH_CENTERS: Record<Borough, { lat: number; lng: number }> = {
  Brooklyn: { lat: 40.6782, lng: -73.9442 },
  Queens: { lat: 40.7282, lng: -73.7949 },
  Manhattan: { lat: 40.7831, lng: -73.9712 },
  'The Bronx': { lat: 40.8448, lng: -73.8648 },
  'Staten Island': { lat: 40.5795, lng: -74.1502 },
}

// ---------------------------------------------------------------------------
// Rail entries
// ---------------------------------------------------------------------------
const RAIL_ENTRIES: { system: string; line: string; lat: number; lng: number }[] = [
  ...METRO_NORTH_LINES.map((line) => ({
    system: 'Metro-North',
    line,
    lat: 40.7527,
    lng: -73.9772, // Grand Central
  })),
  ...LIRR_LINES.map((line) => ({
    system: 'LIRR',
    line,
    lat: 40.7505,
    lng: -73.9935, // Penn Station
  })),
]

// ---------------------------------------------------------------------------
// Search function
// ---------------------------------------------------------------------------
export function searchTransit(query: string): TransitResult[] {
  const q = query.trim().toLowerCase()
  if (!q) return []

  const results: TransitResult[] = []

  // 1. Subway matches
  for (const entry of SUBWAY_INDEX) {
    const lineLower = entry.line.toLowerCase()
    const trainLabel = `${entry.line} train`
    if (
      lineLower === q ||
      lineLower.startsWith(q) ||
      trainLabel.toLowerCase().startsWith(q) ||
      q === 'subway' ||
      q === 'train'
    ) {
      results.push({
        label: `${entry.line} Train`,
        subtitle: 'Subway',
        mode: 'subway',
        line: entry.line,
        color: entry.color,
        hexColor: entry.hexColor,
        lat: entry.lat,
        lng: entry.lng,
      })
    }
  }

  // 2. Bus matches
  const busMatch = q.match(BUS_PATTERN)
  if (busMatch) {
    const prefix = busMatch[1].toLowerCase()
    const number = busMatch[2]
    const borough = BUS_BOROUGH_MAP[prefix]
    const busNumber = `${busMatch[1].toUpperCase()}${number}`
    if (borough) {
      const center = BOROUGH_CENTERS[borough]
      results.push({
        label: `${busNumber} Bus`,
        subtitle: borough,
        mode: 'bus',
        busNumber,
        borough,
        lat: center.lat,
        lng: center.lng,
      })
    }
  }

  // Also match generic "bus" query
  if (q === 'bus') {
    results.push({
      label: 'Bus',
      subtitle: 'Type a route number (e.g., B48, M14)',
      mode: 'bus',
      lat: 40.7831,
      lng: -73.9712,
    })
  }

  // 3. Rail matches
  for (const entry of RAIL_ENTRIES) {
    const systemLower = entry.system.toLowerCase()
    const lineLower = entry.line.toLowerCase()
    if (
      systemLower.startsWith(q) ||
      lineLower.startsWith(q) ||
      `${systemLower} ${lineLower}`.includes(q) ||
      q === 'rail' ||
      q === 'metro' ||
      q === 'lirr' ||
      (q === 'metro-north' && entry.system === 'Metro-North')
    ) {
      results.push({
        label: `${entry.system} — ${entry.line}`,
        subtitle: entry.system === 'LIRR' ? 'Long Island Rail Road' : 'Metro-North Railroad',
        mode: 'rail',
        line: entry.line,
        lat: entry.lat,
        lng: entry.lng,
      })
    }
  }

  return results.slice(0, 4)
}
