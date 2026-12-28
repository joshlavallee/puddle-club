import { createBots } from '../game/bots.ts'
import { GAMES, type GameId, type GameInput, type GameView } from '../game/games.ts'
import { createRandom } from '../game/random.ts'
import type { GameRules, Seat } from '../game/rules.ts'
import type { RoomConnection } from './connection.ts'

export const TICK_SECONDS = 1 / 20

export interface LocalRoomOptions { gameId: GameId; player: Seat; seed: number; seats?: number }

/** Runs one room's rules. `advance` moves it by one tick, so tests can play a whole game in an instant. */
export function createRoom({ gameId, player, seed, seats }: LocalRoomOptions) {
  // The two games' types differ, but each room only ever hands a game its own state back.
  const rules = GAMES[gameId].rules as unknown as GameRules<unknown, GameInput, GameView>
  const random = createRandom(seed)
  const bots = createBots((seats ?? GAMES[gameId].seats) - 1, random)
  const everyone: Seat[] = [player, ...bots.map(({ id, name, look }) => ({ id, name, look }))]
  const state = rules.create(everyone, random)
  let view = rules.view(state)
  return {
    seats: everyone,
    view: () => view,
    placings: () => rules.placings(state),
    input: (playerId: string, input: GameInput) => rules.input(state, playerId, input),
    advance() {
      for (const { id, skill } of bots) {
        const input = rules.bot(state, id, skill, TICK_SECONDS, random)
        if (input) rules.input(state, id, input)
      }
      rules.tick(state, TICK_SECONDS, random)
      view = rules.view(state)
    },
  }
}

/** A room that lives in this browser, with bots in every other seat. */
export function joinLocalRoom(options: LocalRoomOptions): RoomConnection {
  const room = createRoom(options)
  const listeners = new Set<() => void>()
  let last = performance.now()
  let owed = 0
  const timer = setInterval(() => {
    const now = performance.now()
    // A tab left in the background is not made to catch up all at once.
    owed = Math.min(owed + (now - last) / 1000, 0.25)
    last = now
    if (owed < TICK_SECONDS) return
    while (owed >= TICK_SECONDS) {
      room.advance()
      owed -= TICK_SECONDS
    }
    listeners.forEach((listener) => listener())
    if (room.placings()) clearInterval(timer)
  }, 1000 * TICK_SECONDS)
  return {
    gameId: options.gameId, playerId: options.player.id, seats: room.seats,
    view: room.view, placings: room.placings,
    send: (input) => room.input(options.player.id, input),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    skipToEnd() {
      while (!room.placings()) room.advance()
      clearInterval(timer)
      listeners.forEach((listener) => listener())
    },
    leave() {
      clearInterval(timer)
      listeners.clear()
    },
  }
}
