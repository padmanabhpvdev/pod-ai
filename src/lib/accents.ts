import type { AccentId } from '../types'

export interface AccentScheme {
  id: AccentId
  label: string
  /** Preview swatch color (dark-theme accent). */
  swatch: string
}

/** User-selectable accent color schemes. Default: green. */
export const ACCENTS: AccentScheme[] = [
  { id: 'green', label: 'Economic Green', swatch: '#22c55e' },
  { id: 'purple', label: 'Classic Purple', swatch: '#a855f7' },
  { id: 'blue', label: 'Ocean Blue', swatch: '#60a5fa' },
  { id: 'teal', label: 'Mint Teal', swatch: '#2dd4bf' },
  { id: 'amber', label: 'Golden Amber', swatch: '#f59e0b' },
  { id: 'rose', label: 'Coral Rose', swatch: '#fb7185' },
]

export const ACCENT_IDS = ACCENTS.map((a) => a.id)
export const DEFAULT_ACCENT: AccentId = 'green'
