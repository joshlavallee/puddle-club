import type { GameId, GameInput, GameView } from '../game/games.ts'
import type { Placing, Seat } from '../game/rules.ts'

/**
 * All that a screen knows about a room, wherever it runs. `LocalRoom` plays it in the browser with bots.
 * A room on a server can stand in for it without the screens changing.
 */
export interface RoomConnection {
  readonly gameId: GameId
  readonly playerId: string
  readonly seats: readonly Seat[]
  /** The latest news of the game. Drawing code reads this every frame. */
  view(): GameView
  placings(): Placing[] | null
  send(input: GameInput): void
  /** Calls back after every update. Returns a function that stops it. */
  subscribe(listener: () => void): () => void
  leave(): void
  /** Plays the rest at once. Only a room without other people in it can do this. */
  skipToEnd?(): void
}
