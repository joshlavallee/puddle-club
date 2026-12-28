/** Small drawing helpers shared by the creature and every scene. */

export type Point = readonly [number, number]

export const TAU = Math.PI * 2
/** The deep plum used for outlines and shadows everywhere. */
export const INK = '#2a1b3d'
export const LANTERN = '#ffd36e'
export const FONT = '"Baloo 2 Variable", "Arial Rounded MT Bold", ui-rounded, "Avenir Next", "Trebuchet MS", system-ui, sans-serif'

export const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high)
export const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount
/** 0 below `low`, 1 above `high`, a soft S-curve between. */
export function smoothStep(low: number, high: number, value: number) {
  const amount = clamp((value - low) / (high - low), 0, 1)
  return amount * amount * (3 - 2 * amount)
}
export const easeOut = (amount: number) => 1 - (1 - amount) ** 3
export const easeIn = (amount: number) => amount ** 3
/** Overshoots a little before settling: good for things popping into place. */
export function easeOutBack(amount: number) {
  const pull = 1.70158
  return 1 + (pull + 1) * (amount - 1) ** 3 + pull * (amount - 1) ** 2
}
/** Moves `current` towards `target` at a speed that does not depend on the frame rate. */
export const follow = (current: number, target: number, rate: number, delta: number) => current + (target - current) * (1 - Math.exp(-rate * delta))

/** A steady number from 0 up to 1 for a piece of text, such as a player id. */
export function hashText(text: string) {
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619)
  return ((hash ^ (hash >>> 15)) >>> 0) / 4294967296
}

const channels = (colour: string): [number, number, number] => {
  const value = parseInt(colour.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}
const mixes = new Map<string, string>()
/** Blends two `#rrggbb` colours. Answers are remembered, as the same few are asked for every frame. */
export function mix(from: string, to: string, amount: number) {
  const key = `${from}${to}${amount}`
  const known = mixes.get(key)
  if (known) return known
  const [fromRed, fromGreen, fromBlue] = channels(from)
  const [toRed, toGreen, toBlue] = channels(to)
  const blend = (first: number, second: number) => Math.round(lerp(first, second, amount)).toString(16).padStart(2, '0')
  const mixed = `#${blend(fromRed, toRed)}${blend(fromGreen, toGreen)}${blend(fromBlue, toBlue)}`
  mixes.set(key, mixed)
  return mixed
}
export const shade = (colour: string, amount: number) => mix(colour, INK, amount)
export const tint = (colour: string, amount: number) => mix(colour, '#fff7e6', amount)
/** A `#rrggbb` colour made see-through. */
export function alpha(colour: string, opacity: number) {
  const [red, green, blue] = channels(colour)
  return `rgba(${red},${green},${blue},${opacity})`
}

const wrapped = (points: readonly Point[], index: number): Point => points[(index + points.length) % points.length] as Point

/** Adds a soft curve through every point to the current path. Closed curves begin their own sub-path. */
export function traceSmooth(pen: CanvasRenderingContext2D, points: readonly Point[], isClosed = true) {
  const last = isClosed ? points.length : points.length - 1
  const ended = (index: number): Point => (isClosed ? wrapped(points, index) : (points[clamp(index, 0, points.length - 1)] as Point))
  const [startX, startY] = ended(0)
  pen.moveTo(startX, startY)
  for (let index = 0; index < last; index += 1) {
    const before = ended(index - 1)
    const from = ended(index)
    const to = ended(index + 1)
    const after = ended(index + 2)
    pen.bezierCurveTo(
      from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6,
      to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6,
      to[0], to[1],
    )
  }
  if (isClosed) pen.closePath()
}

/** The same closed curve as `traceSmooth`, as plain points, for measuring. */
export function sampleSmooth(points: readonly Point[], steps = 8): Point[] {
  const sampled: Point[] = []
  for (let index = 0; index < points.length; index += 1) {
    const before = wrapped(points, index - 1)
    const from = wrapped(points, index)
    const to = wrapped(points, index + 1)
    const after = wrapped(points, index + 2)
    for (let step = 0; step < steps; step += 1) {
      const along = step / steps
      const rest = 1 - along
      const weigh = (axis: 0 | 1) => {
        const firstHandle = from[axis] + (to[axis] - before[axis]) / 6
        const secondHandle = to[axis] - (after[axis] - from[axis]) / 6
        return rest ** 3 * from[axis] + 3 * rest * rest * along * firstHandle + 3 * rest * along * along * secondHandle + along ** 3 * to[axis]
      }
      sampled.push([weigh(0), weigh(1)])
    }
  }
  return sampled
}

/** Adds straight lines through the points to the current path. */
export function tracePolygon(pen: CanvasRenderingContext2D, points: readonly Point[], isClosed = true) {
  points.forEach(([pointX, pointY], index) => (index === 0 ? pen.moveTo(pointX, pointY) : pen.lineTo(pointX, pointY)))
  if (isClosed) pen.closePath()
}

/** Fills the current path and, if asked, outlines it. */
export function paint(pen: CanvasRenderingContext2D, fill: string | CanvasGradient | null, line: string | null = null, lineWidth = 1) {
  if (fill) {
    pen.fillStyle = fill
    pen.fill()
  }
  if (line) {
    pen.strokeStyle = line
    pen.lineWidth = lineWidth
    pen.stroke()
  }
}

export function ellipse(pen: CanvasRenderingContext2D, centreX: number, centreY: number, radiusX: number, radiusY: number, turn = 0) {
  pen.beginPath()
  pen.ellipse(centreX, centreY, Math.max(radiusX, 0), Math.max(radiusY, 0), turn, 0, TAU)
}

/** How many device pixels one unit of the pen's current space covers. */
export function pixelScale(pen: CanvasRenderingContext2D) {
  const { a: scaleX, b: skewY } = pen.getTransform()
  return Math.hypot(scaleX, skewY)
}

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(Math.ceil(width), 1)
  canvas.height = Math.max(Math.ceil(height), 1)
  return canvas
}

export interface Layer { canvas: HTMLCanvasElement; width: number; height: number }
/**
 * Keeps one painted picture, such as a backdrop, and repaints it only when its size, the screen's
 * sharpness or `variant` changes. `width` and `height` are in CSS pixels.
 */
export function createLayer(painter: (pen: CanvasRenderingContext2D, width: number, height: number) => void) {
  let layer: Layer | null = null
  let key = ''
  return (width: number, height: number, scale: number, variant = ''): Layer => {
    const wanted = `${Math.round(width)}x${Math.round(height)}@${scale.toFixed(2)}:${variant}`
    if (layer && key === wanted) return layer
    // Shrinking the old canvas first hands its memory back at once, which matters on phones.
    if (layer) layer.canvas.width = layer.canvas.height = 1
    const canvas = createCanvas(width * scale, height * scale)
    const pen = canvas.getContext('2d') as CanvasRenderingContext2D
    pen.scale(scale, scale)
    pen.lineJoin = pen.lineCap = 'round'
    painter(pen, width, height)
    layer = { canvas, width, height }
    key = wanted
    return layer
  }
}
export const drawLayer = (pen: CanvasRenderingContext2D, layer: Layer, left = 0, top = 0) => pen.drawImage(layer.canvas, left, top, layer.width, layer.height)

/** A flat floor seen from a little above: narrower at the back. Used for the ice and the clubhouse floor. */
export interface Floor { centre: number; farY: number; nearY: number; farHalf: number; nearHalf: number }
/** `across` runs -1 to 1, `depth` 0 (far) to 1 (near). */
export function onFloor(floor: Floor, across: number, depth: number): { x: number; y: number; scale: number } {
  return { x: floor.centre + across * lerp(floor.farHalf, floor.nearHalf, depth), y: lerp(floor.farY, floor.nearY, depth), scale: lerp(floor.farHalf / floor.nearHalf, 1, depth) }
}
export function fromFloor(floor: Floor, canvasX: number, canvasY: number): { across: number; depth: number } {
  const depth = clamp((canvasY - floor.farY) / (floor.nearY - floor.farY), 0, 1)
  return { across: clamp((canvasX - floor.centre) / lerp(floor.farHalf, floor.nearHalf, depth), -1, 1), depth }
}

/** A place that glides after its target, so 20 updates a second look smooth at 60 frames. */
export interface Glide { x: number; y: number; isMoving: boolean; facing: -1 | 1; bornAt: number }
/**
 * Remembers a glide for every id. A newcomer, or anyone who jumps further than `leap`, appears at the new
 * place at once and `bornAt` is reset so the scene can pop them in instead of dragging them across.
 */
export function createGlides(rate: number, leap: number) {
  const glides = new Map<string, Glide>()
  return {
    step(id: string, targetX: number, targetY: number, delta: number, time: number): Glide {
      let glide = glides.get(id)
      if (!glide || Math.hypot(targetX - glide.x, targetY - glide.y) > leap) {
        glide = { x: targetX, y: targetY, isMoving: false, facing: glide?.facing ?? (hashText(id) > 0.5 ? 1 : -1), bornAt: time }
        glides.set(id, glide)
        return glide
      }
      const stepX = targetX - glide.x
      const stepY = targetY - glide.y
      glide.x = follow(glide.x, targetX, rate, delta)
      glide.y = follow(glide.y, targetY, rate, delta)
      // A little slack either way stops the feet flickering between walking and standing.
      const distance = Math.hypot(stepX, stepY)
      glide.isMoving = glide.isMoving ? distance > leap * 0.004 : distance > leap * 0.012
      if (glide.isMoving && Math.abs(stepX) > leap * 0.006) glide.facing = stepX > 0 ? 1 : -1
      return glide
    },
    keepOnly(ids: ReadonlySet<string>) {
      for (const id of glides.keys()) if (!ids.has(id)) glides.delete(id)
    },
  }
}

/**
 * Keeps small painted pictures by name, such as each balloon, so they are painted once and then stamped.
 * The painter draws around (0, 0); `box` says how far the picture reaches, in CSS pixels.
 */
export interface Stamp { canvas: HTMLCanvasElement; left: number; top: number; width: number; height: number }
export function createStamps(limit = 48) {
  const stamps = new Map<string, Stamp>()
  return {
    get(key: string, box: { left: number; top: number; width: number; height: number }, scale: number, painter: (pen: CanvasRenderingContext2D) => void): Stamp {
      const known = stamps.get(key)
      if (known) return known
      const canvas = createCanvas(box.width * scale, box.height * scale)
      const pen = canvas.getContext('2d') as CanvasRenderingContext2D
      pen.scale(scale, scale)
      pen.translate(-box.left, -box.top)
      pen.lineJoin = pen.lineCap = 'round'
      painter(pen)
      const stamp = { canvas, ...box }
      stamps.set(key, stamp)
      if (stamps.size > limit) {
        // The oldest goes first; sizes change rarely, so this only clears out pictures from a past layout.
        const [oldKey, old] = stamps.entries().next().value as [string, Stamp]
        old.canvas.width = old.canvas.height = 1
        stamps.delete(oldKey)
      }
      return stamp
    },
  }
}
export const drawStamp = (pen: CanvasRenderingContext2D, stamp: Stamp) => pen.drawImage(stamp.canvas, stamp.left, stamp.top, stamp.width, stamp.height)
