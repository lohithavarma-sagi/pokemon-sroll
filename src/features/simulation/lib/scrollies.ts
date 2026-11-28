export type Rarity = 'Common' | 'Uncommon' | 'Rare'
export type Feature = 'ears' | 'fin' | 'flame' | 'antennae' | 'horn' | 'sprout'

export interface Species {
  id: string
  name: string
  color: string
  belly: string
  feature: Feature
  rarity: Rarity
}

/** Placeholder roster for the demo. The collection feature owns the real one. */
export const SPECIES: Species[] = [
  { id: 'mossbun', name: 'Mossbun', color: '#7bbf6a', belly: '#d8f0c8', feature: 'ears', rarity: 'Common' },
  { id: 'puddlefin', name: 'Puddlefin', color: '#4aa3df', belly: '#cfeafc', feature: 'fin', rarity: 'Common' },
  { id: 'bramblet', name: 'Bramblet', color: '#a5713f', belly: '#f0dcc4', feature: 'sprout', rarity: 'Common' },
  { id: 'sunnibee', name: 'Sunnibee', color: '#f5c542', belly: '#fff4cc', feature: 'antennae', rarity: 'Common' },
  { id: 'cinderpip', name: 'Cinderpip', color: '#f07c3a', belly: '#ffe0c2', feature: 'flame', rarity: 'Uncommon' },
  { id: 'glimmoth', name: 'Glimmoth', color: '#b18cf0', belly: '#ece2ff', feature: 'antennae', rarity: 'Uncommon' },
  { id: 'frostling', name: 'Frostling', color: '#8fd3e8', belly: '#f1fbff', feature: 'horn', rarity: 'Rare' },
  { id: 'duskowl', name: 'Duskowl', color: '#5b5f97', belly: '#d7d9f5', feature: 'ears', rarity: 'Rare' },
]

const WEIGHT: Record<Rarity, number> = { Common: 6, Uncommon: 3, Rare: 1 }

export function pickSpecies(rand: () => number = Math.random): Species {
  const total = SPECIES.reduce((s, sp) => s + WEIGHT[sp.rarity], 0)
  let r = rand() * total
  for (const sp of SPECIES) {
    r -= WEIGHT[sp.rarity]
    if (r < 0) return sp
  }
  return SPECIES[SPECIES.length - 1]!
}

export function speciesById(id: string): Species | undefined {
  return SPECIES.find((s) => s.id === id)
}
