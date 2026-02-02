import { useState, useEffect, useRef } from 'react'
import { reverseGeocode, type GeocodedPlace } from '../lib/mapbox-geocoding'

/**
 * Debounced reverse geocoding hook.
 * Returns the resolved place and loading state.
 */
export function useReverseGeocode(coords: { lat: number; lng: number } | null) {
  const [place, setPlace] = useState<GeocodedPlace | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }

    if (!coords) {
      setPlace(null)
      setIsLoading(false)
      return
    }

    setIsLoading(true)

    timeoutRef.current = setTimeout(async () => {
      const result = await reverseGeocode(coords.lat, coords.lng)
      setPlace(result)
      setIsLoading(false)
    }, 400)

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
        timeoutRef.current = null
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally using coords?.lat/lng instead of coords object
  }, [coords?.lat, coords?.lng])

  return { place, isLoading }
}
