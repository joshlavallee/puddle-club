import type { CreatureLook } from '../game/creature.ts'
import { sampleSmooth, traceSmooth, type Point } from './shared.ts'

/** The six body shapes, in "unit space": feet at (0, 0), the top of the head at y = -1, facing right. */

export interface Palette { body: string; belly: string; line: string; dark: string; light: string; blush: string }
/** What the drawing helpers need: the pen, the outline width in unit space and the creature's colours. */
export interface Ink { pen: CanvasRenderingContext2D; weight: number; palette: Palette }

export interface BodySpec {
  outline: readonly Point[]
  belly: { x: number; y: number; radiusX: number; radiusY: number }
  /** The middle of the eyes, how big the face is and how far apart the eyes sit. */
  face: { x: number; y: number; scale: number; gap: number }
  /** Where a hat rests, how wide the head is there and how jauntily it leans. */
  hat: { x: number; y: number; width: number; tilt: number }
  neckY: number
  waistY: number
  shoulderY: number
  /** The front middle of the chest, where buttons and bow ties go. */
  chestX: number
  feet: { offsets: readonly number[]; size: number; colour?: string }
  /** How deep it sits when swimming. */
  sink: number
}

export const SPECS: Record<CreatureLook['body'], BodySpec> = {
  // A gumdrop: wide at the bottom, plain and friendly.
  blob: {
    outline: [[0.02, -1], [0.3, -0.9], [0.44, -0.62], [0.48, -0.3], [0.41, -0.07], [0.2, 0], [-0.2, 0], [-0.41, -0.07], [-0.48, -0.3], [-0.44, -0.62], [-0.28, -0.9]],
    belly: { x: 0.06, y: -0.25, radiusX: 0.27, radiusY: 0.2 },
    face: { x: 0.06, y: -0.6, scale: 1, gap: 0.15 },
    hat: { x: 0.01, y: -0.95, width: 0.56, tilt: -0.1 },
    neckY: -0.37, waistY: -0.2, shoulderY: -0.4, chestX: 0.05, feet: { offsets: [-0.2, 0.2], size: 0.1 }, sink: 0.46,
  },
  // Tall and slim with a pinched neck, a curling tail and frilly gills.
  newt: {
    outline: [[0.02, -1], [0.25, -0.94], [0.35, -0.77], [0.31, -0.57], [0.24, -0.44], [0.3, -0.22], [0.27, -0.05], [0.12, 0], [-0.14, 0], [-0.28, -0.05], [-0.3, -0.22], [-0.22, -0.44], [-0.28, -0.58], [-0.32, -0.77], [-0.22, -0.94]],
    belly: { x: 0.04, y: -0.2, radiusX: 0.17, radiusY: 0.17 },
    face: { x: 0.05, y: -0.75, scale: 0.84, gap: 0.14 },
    hat: { x: 0.02, y: -0.96, width: 0.46, tilt: 0.08 },
    neckY: -0.45, waistY: -0.2, shoulderY: -0.4, chestX: 0.03, feet: { offsets: [-0.15, 0.15], size: 0.085 }, sink: 0.5,
  },
  // An upright slug with a spiral shell for a rucksack, a trailing foot and two feelers.
  snail: {
    outline: [[0.16, -1], [0.38, -0.92], [0.47, -0.72], [0.43, -0.47], [0.45, -0.22], [0.41, -0.05], [0.2, 0], [-0.3, 0], [-0.52, -0.02], [-0.56, -0.09], [-0.4, -0.17], [-0.17, -0.28], [-0.12, -0.52], [-0.15, -0.78], [-0.05, -0.94]],
    belly: { x: 0.2, y: -0.24, radiusX: 0.2, radiusY: 0.18 },
    face: { x: 0.2, y: -0.68, scale: 0.88, gap: 0.14 },
    hat: { x: 0.16, y: -0.96, width: 0.48, tilt: -0.06 },
    neckY: -0.42, waistY: -0.2, shoulderY: -0.4, chestX: 0.2, feet: { offsets: [], size: 0 }, sink: 0.46,
  },
  // Round as a ball, with stubby spikes, fins and a tail fin.
  puffer: {
    outline: [[0, -1], [0.3, -0.94], [0.49, -0.76], [0.55, -0.5], [0.49, -0.24], [0.3, -0.05], [0, 0.01], [-0.3, -0.05], [-0.49, -0.24], [-0.55, -0.5], [-0.49, -0.76], [-0.3, -0.94]],
    belly: { x: 0.06, y: -0.26, radiusX: 0.34, radiusY: 0.22 },
    face: { x: 0.07, y: -0.58, scale: 1.06, gap: 0.19 },
    hat: { x: 0, y: -0.96, width: 0.6, tilt: 0.06 },
    neckY: -0.3, waistY: -0.2, shoulderY: -0.42, chestX: 0.05, feet: { offsets: [-0.17, 0.17], size: 0.085 }, sink: 0.42,
  },
  // Top-heavy: a big head tapering to tiny new legs, with a ribbon of tail.
  tadpole: {
    outline: [[0, -1], [0.3, -0.94], [0.47, -0.75], [0.48, -0.52], [0.37, -0.32], [0.23, -0.16], [0.17, -0.03], [0.06, 0], [-0.1, 0], [-0.19, -0.04], [-0.25, -0.17], [-0.38, -0.32], [-0.48, -0.52], [-0.47, -0.75], [-0.3, -0.94]],
    belly: { x: 0.03, y: -0.2, radiusX: 0.17, radiusY: 0.17 },
    face: { x: 0.06, y: -0.63, scale: 1.04, gap: 0.17 },
    hat: { x: 0, y: -0.96, width: 0.6, tilt: -0.08 },
    neckY: -0.3, waistY: -0.15, shoulderY: -0.32, chestX: 0.03, feet: { offsets: [-0.09, 0.1], size: 0.07 }, sink: 0.42,
  },
  // Two lobes, a perky tail and a beak that pokes past the outline.
  duckling: {
    outline: [[0.12, -1], [0.33, -0.93], [0.43, -0.76], [0.38, -0.58], [0.31, -0.5], [0.41, -0.36], [0.43, -0.18], [0.33, -0.04], [0.1, 0], [-0.2, 0], [-0.4, -0.07], [-0.5, -0.24], [-0.6, -0.46], [-0.44, -0.41], [-0.3, -0.47], [-0.17, -0.56], [-0.19, -0.76], [-0.09, -0.93]],
    belly: { x: 0.08, y: -0.22, radiusX: 0.25, radiusY: 0.18 },
    face: { x: 0.15, y: -0.78, scale: 0.78, gap: 0.15 },
    hat: { x: 0.12, y: -0.96, width: 0.46, tilt: -0.08 },
    neckY: -0.5, waistY: -0.2, shoulderY: -0.36, chestX: 0.1, feet: { offsets: [-0.14, 0.16], size: 0.11, colour: '#f59b2f' }, sink: 0.42,
  },
}

const samples = new Map<BodySpec, Point[]>()
/** The left and right edges of a body at one height. */
export function spanAt(spec: BodySpec, height: number): { left: number; right: number } {
  let polygon = samples.get(spec)
  if (!polygon) {
    polygon = sampleSmooth(spec.outline)
    samples.set(spec, polygon)
  }
  let left = Infinity
  let right = -Infinity
  polygon.forEach(([fromX, fromY], index) => {
    const [toX, toY] = polygon[(index + 1) % polygon.length] as Point
    if (fromY > height === toY > height) return
    const crossing = fromX + ((height - fromY) / (toY - fromY)) * (toX - fromX)
    left = Math.min(left, crossing)
    right = Math.max(right, crossing)
  })
  return Number.isFinite(left) ? { left, right } : { left: -0.3, right: 0.3 }
}

export function traceBody(pen: CanvasRenderingContext2D, spec: BodySpec) {
  pen.beginPath()
  traceSmooth(pen, spec.outline)
}
