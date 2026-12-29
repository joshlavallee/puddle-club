import type { CreatureLook } from '../game/creature.ts'
import type { SongView } from '../game/lanternSong.ts'
import type { OddView } from '../game/oddDuck.ts'
import type { Seat } from '../game/rules.ts'
import type { IceView } from '../game/thinIce.ts'

export type Mood = 'idle' | 'walk' | 'cheer' | 'fall' | 'swim' | 'type'
export interface CreaturePose {
  mood: Mood
  /** Seconds, for breathing, blinking and bobbing. */
  time: number
  /** -1 faces left, 1 faces right. */
  facing: -1 | 1
  /** 0 to 1 through a one-off move, such as falling in. */
  progress?: number
}
/**
 * Draws a creature standing on (x, y), its feet, about `size` pixels tall without its hat.
 * `seed` offsets the timing, so a crowd does not blink as one.
 */
export type DrawCreature = (pen: CanvasRenderingContext2D, look: CreatureLook, x: number, y: number, size: number, pose: CreaturePose, seed?: number) => void

/** One frame's worth of news for a scene. Sizes are in CSS pixels; the pen is already scaled for sharp screens. */
export interface SceneFrame<View> {
  pen: CanvasRenderingContext2D
  width: number
  height: number
  /** Seconds since the scene opened, and since the last frame. */
  time: number
  delta: number
  view: View
  seats: readonly Seat[]
  playerId: string
  /** True when the visitor asks for less motion: no shaking, drifting backdrops or flashes. */
  isCalm: boolean
}
/** A scene keeps its own smoothing and particles between frames: the view only changes 20 times a second. */
export interface Scene<View> { draw(frame: SceneFrame<View>): void }
export interface IceScene extends Scene<IceView> {
  /** Turns a point on the canvas into a place on the ice, for tapping where to run. */
  toIce(canvasX: number, canvasY: number, width: number, height: number): { x: number; y: number }
}
/** A creature pottering about the clubhouse. `x` and `y` run from 0 to 1 across and down the floor. */
export interface LobbyGuest { id: string; name: string; look: CreatureLook; x: number; y: number; isWalking: boolean; facing: -1 | 1 }
export interface LobbyView { guests: LobbyGuest[] }
/** A room for the lobby, made by `createLobbyScene(backdrop)`. `LOBBY_BLOCKS[backdrop]` says where its furniture stands. */
export interface LobbyScene extends Scene<LobbyView> {
  toFloor(canvasX: number, canvasY: number, width: number, height: number): { x: number; y: number }
}
/** A scene with things to pick. `at` says which one is under a point on the canvas, or null. */
export interface OddScene extends Scene<OddView> { at(canvasX: number, canvasY: number): number | null }
export interface SongScene extends Scene<SongView> { at(canvasX: number, canvasY: number): number | null }
