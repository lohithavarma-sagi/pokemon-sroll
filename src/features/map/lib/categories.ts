import type { DestinationCategory } from '../types'

interface CategoryInfo {
  label: string
  icon: string
  color: string
  /** Fallback description when the provider has no summary. */
  blurb: string
}

export const CATEGORY_INFO: Record<DestinationCategory, CategoryInfo> = {
  park: { label: 'Park', icon: '🌳', color: '#2f9e44', blurb: 'A public park, good for a quick walk and some fresh air.' },
  library: { label: 'Library', icon: '📚', color: '#1971c2', blurb: 'A public library, open to everyone.' },
  community: { label: 'Community space', icon: '🏛️', color: '#9c36b5', blurb: 'A community space open to the public.' },
  trail: { label: 'Walking trail', icon: '🥾', color: '#a0522d', blurb: 'A public walking trail.' },
  square: { label: 'Public square', icon: '⛲', color: '#e8590c', blurb: 'A public square or plaza.' },
  garden: { label: 'Garden', icon: '🌷', color: '#d6336c', blurb: 'A public garden.' },
  playground: { label: 'Playground', icon: '🛝', color: '#f08c00', blurb: 'A public playground and open space.' },
  spawn: { label: 'Scrollie spawn', icon: '✨', color: '#7048e8', blurb: "A wild Scrollie is hiding on this street today. Spawns move to new spots every day." },
  other: { label: 'Public place', icon: '📍', color: '#495057', blurb: 'A public place nearby.' },
}

/** Place type (from osmPrimaryType or the spawn provider) → category. First match (primary type first) wins. */
const TYPE_TO_CATEGORY: Record<string, DestinationCategory> = {
  park: 'park',
  city_park: 'park',
  state_park: 'park',
  national_park: 'park',
  dog_park: 'park',
  library: 'library',
  community_center: 'community',
  cultural_center: 'community',
  hiking_area: 'trail',
  plaza: 'square',
  botanical_garden: 'garden',
  garden: 'garden',
  playground: 'playground',
  scrollie_spawn: 'spawn',
}

export function categorize(primaryType: string | null | undefined, types: string[]): DestinationCategory {
  for (const t of [primaryType, ...types]) {
    if (t && TYPE_TO_CATEGORY[t]) return TYPE_TO_CATEGORY[t]
  }
  return 'other'
}
