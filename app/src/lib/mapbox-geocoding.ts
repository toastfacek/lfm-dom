const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || ''

// NYC bounding box: SW corner to NE corner
const NYC_BBOX = '-74.259,40.477,-73.700,40.917'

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
 * Returns up to 8 results.
 */
export async function searchPlaces(
  query: string,
): Promise<GeocodedPlace[]> {
  if (!query.trim()) return []

  try {
    const encoded = encodeURIComponent(query.trim())
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encoded}.json?access_token=${MAPBOX_TOKEN}&bbox=${NYC_BBOX}&types=poi,address&limit=8`
    const res = await fetch(url)
    if (!res.ok) return []

    const data = await res.json()
    if (!data.features?.length) return []

    return data.features.map(
      (f: {
        text?: string
        place_name?: string
        center: [number, number]
        properties?: { category?: string }
      }) => ({
        name: f.text || f.place_name || '',
        fullAddress: f.place_name || '',
        lat: f.center[1],
        lng: f.center[0],
        category: f.properties?.category,
      }),
    )
  } catch {
    return []
  }
}
