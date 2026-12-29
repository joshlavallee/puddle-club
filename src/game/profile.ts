import { isBackdrop, type BackdropId } from './backdrops.ts'
import { FIRST_LOOK, itemOf, putOn, randomLook, readLook, SLOT_NAMES, SLOTS, type CreatureLook, type Item, type Slot } from './creature.ts'
import type { GameId } from './games.ts'
import { brainChange, coinsFor, FIRST_BRAIN, typingBrainChange } from './progress.ts'
import { pick, type Random } from './random.ts'
import type { Placing } from './rules.ts'

export interface Profile { name: string; look: CreatureLook; coins: number; brain: number; owned: string[]; played: number; won: number; backdrop: BackdropId }
export interface Reward { place: number; players: number; coins: number; brain: number }

export const NAME_LENGTH = 14
export const FIRST_PROFILE: Profile = { name: '', look: FIRST_LOOK, coins: 50, brain: FIRST_BRAIN, owned: [], played: 0, won: 0, backdrop: 'clubhouse' }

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
    look: readLook(saved.look),
    coins: isCount(saved.coins) ? saved.coins : FIRST_PROFILE.coins,
    brain: isCount(saved.brain) ? saved.brain : FIRST_BRAIN,
    owned: Array.isArray(saved.owned) ? saved.owned.filter((item): item is string => typeof item === 'string').map((item) => (item === 'outfit:cape' ? 'back:cape' : item)) : [],
    played: isCount(saved.played) ? saved.played : 0,
    won: isCount(saved.won) ? saved.won : 0,
    backdrop: isBackdrop(saved.backdrop) ? saved.backdrop : FIRST_PROFILE.backdrop,
  }
}

export interface Wearable { slot: Slot; id: string }
export const itemKey = ({ slot, id }: Wearable) => `${slot}:${id}`
export const owns = (profile: Profile, item: Wearable) => itemOf(item.slot, item.id)?.price === 0 || profile.owned.includes(itemKey(item))

/** Buys one thing. Unchanged when it is already owned, does not exist, or costs more than there is. */
export function buy(profile: Profile, wanted: Wearable): Profile {
  const item = itemOf(wanted.slot, wanted.id)
  if (!item || owns(profile, wanted) || item.price > profile.coins) return profile
  return { ...profile, coins: profile.coins - item.price, owned: [...profile.owned, itemKey(wanted)] }
}

/** Puts on a look. Anything in it that was only being tried on is swapped back for what was worn before. */
export function wear(profile: Profile, look: CreatureLook): Profile {
  const worn = SLOT_NAMES.reduce((next, slot) => (owns(profile, { slot, id: next[slot] }) ? next : putOn(next, slot, profile.look[slot], profile.look.tints[slot])), look)
  return { ...profile, look: worn }
}

export function rewardFor(profile: Profile, gameId: GameId, placing: Placing, players: number): Reward {
  const brain = gameId === 'thin-ice' ? brainChange(profile.brain, placing) : typingBrainChange(profile.brain, placing)
  return { place: placing.place, players, coins: coinsFor(placing.place, players), brain }
}

export const collect = (profile: Profile, reward: Reward): Profile => ({
  ...profile, coins: profile.coins + reward.coins, brain: profile.brain + reward.brain,
  played: profile.played + 1, won: profile.won + (reward.place === 1 && reward.players > 1 ? 1 : 0),
})

/** A random look made only from what is already owned, so a surprise never costs anything. */
export function surpriseLook(profile: Profile, random: Random): CreatureLook {
  return SLOT_NAMES.reduce((look, slot) => {
    const item = pick(random, SLOTS[slot].filter(({ id }) => owns(profile, { slot, id })) as readonly Item[])
    return putOn(look, slot, item.id, pick(random, item.tints))
  }, randomLook(random))
}
