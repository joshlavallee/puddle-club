import type { Painter } from '../furniture.ts'
import { clamp, shade, type Floor, type createStamps } from '../shared.ts'

/** What every lobby room is made of, so the scene can stand its guests in any of them. */

export const LINE = 2.2
export const outline = (colour: string) => shade(colour, 0.55)

export interface Box { left: number; top: number; width: number; height: number }
/**
 * Something standing out on the floor, sorted in among the guests. `x` and `y` are floor units; `radius` is
 * how much floor it blocks; `box` is its size and `shadow` half the width of its shadow, both in room pixels.
 */
export interface RoomProp {
  name: string
  painter: Painter
  x: number
  y: number
  radius: number
  box: Box
  shadow: number
  /** Whatever moves on it, such as ripples, drawn over it every frame in the same room pixels. */
  life?: (pen: CanvasRenderingContext2D, time: number, isCalm: boolean) => void
}

/** Where everything sits for one canvas size. `room` scales the furniture's room pixels to the canvas. */
export interface RoomLayout { width: number; height: number; wallY: number; room: number; size: number; floor: Floor; propScale: number }

export type Stamps = ReturnType<typeof createStamps>

export interface Room<Plan extends RoomLayout = RoomLayout> {
  props: readonly RoomProp[]
  /** The colour of the shadows that furniture throws on this floor. */
  shadow: string
  layoutOf(width: number, height: number): Plan
  /** Everything that keeps still: painted once and kept. */
  paint(pen: CanvasRenderingContext2D, plan: Plan): void
  /** Small signs of life behind the guests. They stop, or nearly, for anyone who asks for calm. */
  stir(pen: CanvasRenderingContext2D, plan: Plan, time: number, isCalm: boolean, stamps: Stamps): void
  /** The same, in front of the guests: only ever faint things, such as motes in the light. */
  veil?(pen: CanvasRenderingContext2D, plan: Plan, time: number, isCalm: boolean): void
}

/** The wall, floor and sizes that every room shares, so that walking about feels the same in each. */
export function baseLayout(width: number, height: number): RoomLayout {
  const isWide = width > height * 1.15
  const wallY = height * (isWide ? 0.47 : 0.4)
  const room = Math.min(wallY / 380, isWide ? (width / 1440) * 1.12 : width / 500)
  const size = clamp(Math.min(width, height) * 0.115, 40, 92)
  const floor: Floor = { centre: width / 2, farY: wallY + size * 0.34, nearY: height - size * 0.42, farHalf: width * 0.43, nearHalf: width * 0.47 }
  // Floor furniture shrinks on a narrow floor, so that it still fits the space the walkers leave round it.
  return { width, height, wallY, room, size, floor, propScale: Math.min(room * 0.92, floor.nearHalf * 2 * 0.0014) }
}

/** A row of soft paper hills or rocks, filled from its bumpy top down to `footY`. */
export function paintRidge(pen: CanvasRenderingContext2D, width: number, baseY: number, tall: number, ripple: number, shift: number, colour: string, footY = baseY + 1) {
  pen.beginPath()
  pen.moveTo(0, footY)
  for (let step = 0; step <= 64; step += 1) {
    const along = step / 64
    const bump = Math.sin(along * ripple * 5 + shift) * 0.5 + Math.sin(along * ripple * 11 + shift * 2) * 0.25 + 0.75
    pen.lineTo(along * width, baseY - tall * (0.2 + bump * 0.53))
  }
  pen.lineTo(width, footY)
  pen.closePath()
  pen.fillStyle = colour
  pen.fill()
}

/** Lets the corners of the picture fall away into `rgb`, which is three numbers such as `30,16,46`. */
export function paintCorners(pen: CanvasRenderingContext2D, width: number, height: number, rgb: string, strength: number) {
  const corners = pen.createRadialGradient(width / 2, height * 0.56, Math.min(width, height) * 0.42, width / 2, height * 0.56, Math.hypot(width, height) * 0.62)
  corners.addColorStop(0, `rgba(${rgb},0)`)
  corners.addColorStop(1, `rgba(${rgb},${strength})`)
  pen.fillStyle = corners
  pen.fillRect(0, 0, width, height)
}

/** A thick line with a darker edge, like the glazing bars: every part of the path is edged before any is filled. */
export function paintBars(pen: CanvasRenderingContext2D, colour: string, wide: number, edge = outline(colour)) {
  pen.strokeStyle = edge
  pen.lineWidth = wide + 4
  pen.stroke()
  pen.strokeStyle = colour
  pen.lineWidth = wide
  pen.stroke()
}
