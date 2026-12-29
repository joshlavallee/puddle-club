import type { Profile } from './profile.ts'

/**
 * Coins for real money. Only a mock-up for now: nothing is charged. When payments are real, the server must take
 * the payment and add the coins, since anything a browser decides for itself can be faked.
 */
export const COIN_PACKS = [
  { id: 'handful', label: 'Handful', coins: 500, price: '$1.99' }, { id: 'jar', label: 'Jar', coins: 1500, price: '$4.99' },
  { id: 'bucketful', label: 'Bucketful', coins: 3500, price: '$9.99' }, { id: 'chest', label: 'Sunken chest', coins: 8000, price: '$19.99' },
] as const
export type CoinPack = (typeof COIN_PACKS)[number]
export const addPack = (profile: Profile, pack: CoinPack): Profile => ({ ...profile, coins: profile.coins + pack.coins })
