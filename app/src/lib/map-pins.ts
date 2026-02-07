import type { Seeking } from './types'

const SEEKING_PIN_COLORS: Record<Seeking, string> = {
  female: '#fc9dce',
  male: '#7cb6f7',
  na: '#f5c542',
}

const FALLBACK_PIN_COLOR = '#2f6fb0'
const APPLE_PIN_PATH =
  'M17 47.2C17 47.2 2.8 30.7 2.8 18.05C2.8 9.73 9.3 3 17 3C24.7 3 31.2 9.73 31.2 18.05C31.2 30.7 17 47.2 17 47.2Z'

export function getSeekingPinColor(seeking: Seeking | 'all' | null | undefined): string {
  if (!seeking || seeking === 'all') return FALLBACK_PIN_COLOR
  return SEEKING_PIN_COLORS[seeking] ?? FALLBACK_PIN_COLOR
}

export function createMapPinSvg(color: string): string {
  return `<svg width="34" height="48" viewBox="0 0 34 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="${APPLE_PIN_PATH}" fill="${color}" stroke="#ffffff" stroke-width="3.25" stroke-linejoin="round"/>
    <path d="${APPLE_PIN_PATH}" fill="none" stroke="rgba(18, 31, 52, 0.58)" stroke-width="1.25" stroke-linejoin="round"/>
    <circle cx="17" cy="17.75" r="7.1" fill="#ffffff" fill-opacity="0.97"/>
    <circle cx="17" cy="17.75" r="3.15" fill="rgba(23, 36, 58, 0.34)"/>
    <ellipse cx="13.35" cy="12.1" rx="4.2" ry="2.5" transform="rotate(-22 13.35 12.1)" fill="#ffffff" fill-opacity="0.34"/>
  </svg>`
}
