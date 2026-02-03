const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || ''

// NYC bounding box: SW corner to NE corner
const NYC_BBOX = '-74.259,40.477,-73.700,40.917'

// NYC center for proximity biasing
const NYC_CENTER = '-73.935,40.730'

export interface GeocodedPlace {
  name: string
  fullAddress: string
  lat: number
  lng: number
  category?: string
}

/**
 * Reverse geocode coordinates to a place name / address.
 * Prioritizes POIs, falls back to address.
 */
export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<GeocodedPlace | null> {
  try {
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${MAPBOX_TOKEN}&types=poi,address&limit=1`
    const res = await fetch(url)
    if (!res.ok) return null

    const data = await res.json()
    const feature = data.features?.[0]
    if (!feature) return null

    return {
      name: feature.text || feature.place_name || '',
      fullAddress: feature.place_name || '',
      lat: feature.center[1],
      lng: feature.center[0],
      category: feature.properties?.category,
    }
  } catch {
    return null
  }
}

/**
 * Forward geocode — search for places by name, scoped to NYC.
 * Uses Mapbox Search Box API v1 for better POI coverage.
 * Returns up to 8 results.
 */
export async function searchPlaces(
  query: string,
): Promise<GeocodedPlace[]> {
  if (!query.trim()) return []

  try {
    const encoded = encodeURIComponent(query.trim())
    const url = `https://api.mapbox.com/search/searchbox/v1/forward?q=${encoded}&access_token=${MAPBOX_TOKEN}&proximity=${NYC_CENTER}&bbox=${NYC_BBOX}&types=poi,address&limit=8`
    const res = await fetch(url)
    if (!res.ok) return []

    const data = await res.json()
    if (!data.features?.length) return []

    return data.features.map(
      (f: {
        properties?: {
          name?: string
          full_address?: string
          poi_category?: string
        }
        geometry?: { coordinates?: [number, number] }
      }) => ({
        name: f.properties?.name || f.properties?.full_address || '',
        fullAddress: f.properties?.full_address || '',
        lat: f.geometry?.coordinates?.[1] ?? 0,
        lng: f.geometry?.coordinates?.[0] ?? 0,
        category: f.properties?.poi_category,
      }),
    )
  } catch {
    return []
  }
}
