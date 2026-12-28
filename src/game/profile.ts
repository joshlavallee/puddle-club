import { FIRST_LOOK, HATS, isLook, OUTFITS, type CreatureLook } from './creature.ts'
import type { GameId } from './games.ts'
import { brainChange, coinsFor, FIRST_BRAIN, typingBrainChange } from './progress.ts'
import type { Placing } from './rules.ts'

export interface Profile { name: string; look: CreatureLook; coins: number; brain: number; owned: string[]; played: number; won: number }
export interface Reward { place: number; players: number; coins: number; brain: number }

export const NAME_LENGTH = 14
export const FIRST_PROFILE: Profile = { name: '', look: FIRST_LOOK, coins: 50, brain: FIRST_BRAIN, owned: [], played: 0, won: 0 }

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0

/** Reads a saved profile, falling back piece by piece if it is missing or damaged. */
export function readProfile(text: string | null): Profile {
  let saved: Partial<Record<keyof Profile, unknown>> = {}
  try {
    const parsed: unknown = JSON.parse(text ?? '{}')
    if (typeof parsed === 'object' && parsed !== null) saved = parsed
  } catch { /* Damaged: start fresh. */ }
  return {
    name: typeof saved.name === 'string' ? saved.name.slice(0, NAME_LENGTH) : '',
    look: isLook(saved.look) ? saved.look : FIRST_LOOK,
    coins: isCount(saved.coins) ? saved.coins : FIRST_PROFILE.coins,
    brain: isCount(saved.brain) ? saved.brain : FIRST_BRAIN,
    owned: Array.isArray(saved.owned) ? saved.owned.filter((item): item is string => typeof item === 'string') : [],
    played: isCount(saved.played) ? saved.played : 0,
    won: isCount(saved.won) ? saved.won : 0,
  }
}

export type Wearable = { kind: 'hat' | 'outfit'; id: string }
export const itemKey = ({ kind, id }: Wearable) => `${kind}:${id}`
export const priceOf = ({ kind, id }: Wearable) => (kind === 'hat' ? HATS : OUTFITS).find((item) => item.id === id)?.price ?? 0
export const owns = (profile: Profile, item: Wearable) => priceOf(item) === 0 || profile.owned.includes(itemKey(item))
/** What a look still needs paying for. */
export const unpaid = (profile: Profile, look: CreatureLook): Wearable[] =>
  ([{ kind: 'hat', id: look.hat }, { kind: 'outfit', id: look.outfit }] as const).filter((item) => !owns(profile, item))

/** Puts on a look, buying whatever is not owned yet. Unchanged when there are not enough coins. */
export function wear(profile: Profile, look: CreatureLook): Profile {
  const items = unpaid(profile, look)
  const cost = items.reduce((sum, item) => sum + priceOf(item), 0)
  if (cost > profile.coins) return profile
  return { ...profile, look, coins: profile.coins - cost, owned: [...profile.owned, ...items.map(itemKey)] }
}

export function rewardFor(profile: Profile, gameId: GameId, placing: Placing, players: number): Reward {
  const brain = gameId === 'thin-ice' ? brainChange(profile.brain, placing) : typingBrainChange(profile.brain, placing)
  return { place: placing.place, players, coins: coinsFor(placing.place, players), brain }
}

export const collect = (profile: Profile, reward: Reward): Profile => ({
  ...profile, coins: profile.coins + reward.coins, brain: profile.brain + reward.brain,
  played: profile.played + 1, won: profile.won + (reward.place === 1 && reward.players > 1 ? 1 : 0),
})
