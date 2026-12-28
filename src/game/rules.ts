import type { CreatureLook } from './creature.ts'
import type { Random } from './random.ts'

export interface Seat {
  id: string
  name: string
  look: CreatureLook
}

/** How one player did. `place` starts at 1 and is shared by players who tie. */
export interface Placing {
  id: string
  place: number
  right: number
  wrong: number
}

/**
 * One mini game. The state is plain data and nothing here knows about screens, clocks or networks, so the
 * same rules run in a browser today and on a server later.
 */
export interface GameRules<State, Input, View> {
  create(seats: Seat[], random: Random): State
  /** Applies what a player asked for. Input comes from outside, so it is checked, never trusted. */
  input(state: State, playerId: string, input: Input): void
  tick(state: State, delta: number, random: Random): void
  /** What a player may see. Secrets, such as the answer to an open question, are left out. */
  view(state: State): View
  /** Null until the game is over. */
  placings(state: State): Placing[] | null
  /** Lets a bot act, through the same inputs as a person. `skill` runs from 0 to 1. */
  bot(state: State, playerId: string, skill: number, delta: number, random: Random): Input | null
}

/** Places players by score, best first. Equal scores share a place. */
export function rank(players: { id: string; score: number; right: number; wrong: number }[]): Placing[] {
  const sorted = [...players].sort((first, second) => second.score - first.score)
  return sorted.map(({ id, score, right, wrong }) => ({ id, right, wrong, place: sorted.findIndex((other) => other.score === score) + 1 }))
}
