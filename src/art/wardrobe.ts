import { TINTS, type CreatureLook, type Slot, type TintId } from '../game/creature.ts'
import { TAU, alpha, ellipse, mix, shade, tint } from './shared.ts'

/**
 * Styles. Every piece of clothing has one main material that takes the style's colour; its outline, creases
 * and highlights are worked out from that colour, while trims keep their own. Some styles add a pattern in
 * a second colour, and three are metals with a sheen.
 */
type Pattern = NonNullable<(typeof TINTS)[number]['pattern']>
export interface Dye {
  id: TintId
  main: string
  /** The second colour of a patterned style. */
  accent: string | null
  pattern: Pattern | null
  isMetal: boolean
  /** The outline. */
  line: string
  /** A second tone of the same material that always stands apart from `main`: stripes, linings, petals. */
  soft: string
  isClassic: boolean
  /** Where the colour sits on the wheel, in degrees, or null for black, white and greys. */
  hue: number | null
  /** A crease or shadow. On black it turns paler instead, so details still show. */
  shade: (amount: number) => string
  light: (amount: number) => string
  /** A trim colour, swapped for a tone that shows when the dye comes too close to it. */
  trim: (colour: string) => string
}

function channels(colour: string): [number, number, number] {
  const value = parseInt(colour.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}
const lumaOf = ([red, green, blue]: readonly number[]) => (0.3 * (red as number) + 0.59 * (green as number) + 0.11 * (blue as number)) / 255

function hueOf([red, green, blue]: [number, number, number]): number | null {
  const high = Math.max(red, green, blue)
  const low = Math.min(red, green, blue)
  if (high - low < 46) return null
  const turn = high === red ? ((green - blue) / (high - low)) % 6 : high === green ? (blue - red) / (high - low) + 2 : (red - green) / (high - low) + 4
  return (turn * 60 + 360) % 360
}

function createDye(id: TintId, main: string, accent: string | null, pattern: Pattern | null): Dye {
  const parts = channels(main)
  const luma = lumaOf(parts)
  const isDark = luma < 0.3
  const isPale = luma > 0.78
  return {
    id, main, accent, pattern, isMetal: id === 'silver' || id === 'copper' || id === 'rosegold', isClassic: id === 'classic', hue: hueOf(parts),
    line: isDark ? mix(main, '#07050c', 0.62) : shade(main, 0.55),
    soft: isPale ? shade(main, 0.2) : tint(main, isDark ? 0.3 : 0.45),
    shade: (amount) => (isDark ? tint(main, amount * 0.7) : shade(main, amount)),
    light: (amount) => tint(main, amount),
    trim(colour) {
      const [red, green, blue] = channels(colour)
      const distance = Math.abs(red - parts[0]) + Math.abs(green - parts[1]) + Math.abs(blue - parts[2])
      if (distance > 130) return colour
      return luma > 0.55 ? shade(main, 0.42) : tint(main, 0.6)
    },
  }
}

const dyes = new Map<string, Dye>()
/** The dye chosen for one slot of a look, where `classic` is the colour the thing was made in. */
export function dyeOf(look: CreatureLook, slot: Slot, classic: string): Dye {
  const tintId = look.tints[slot]
  const key = `${tintId}${classic}`
  let dye = dyes.get(key)
  if (!dye) {
    const style = TINTS.find((entry) => entry.id === tintId)
    dye = createDye(style?.colour ? tintId : 'classic', style?.colour ?? classic, style?.accent ?? null, style?.pattern ?? null)
    dyes.set(key, dye)
  }
  return dye
}

export type Box = readonly [left: number, top: number, width: number, height: number]

/** Calls `place` for every point of a brick-laid grid over a box, with a steady scrap of chance for each. */
function scatter([left, top, width, height]: Box, spacing: number, place: (x: number, y: number, chance: number) => void) {
  for (let row = 0; row * spacing * 0.86 <= height + spacing; row += 1) {
    for (let column = 0; column * spacing <= width + spacing; column += 1) {
      const chance = Math.abs(Math.sin(row * 12.9898 + column * 78.233) * 43758.5453) % 1
      place(left + (column + (row % 2) * 0.5) * spacing, top + row * spacing * 0.86, chance)
    }
  }
}

function traceHeartAt(pen: CanvasRenderingContext2D, x: number, y: number, size: number) {
  pen.beginPath()
  pen.moveTo(x, y + size * 0.95)
  pen.bezierCurveTo(x - size * 1.7, y - size * 0.1, x - size * 0.75, y - size * 1.35, x, y - size * 0.45)
  pen.bezierCurveTo(x + size * 0.75, y - size * 1.35, x + size * 1.7, y - size * 0.1, x, y + size * 0.95)
  pen.closePath()
}

/** Paints a style's pattern, or a metal's sheen, across a box. `size` is how big one motif is; `turn` leans stripes and checks. */
function finish(pen: CanvasRenderingContext2D, dye: Dye, box: Box, size: number, turn: number) {
  const [left, top, width, height] = box
  if (dye.isMetal) {
    // Polished metal: a bright streak, a soft second one and a darker far side.
    const sheen = pen.createLinearGradient(left, top, left + width, top + height * 0.35)
    sheen.addColorStop(0, alpha(dye.light(0.2), 0))
    sheen.addColorStop(0.2, alpha('#ffffff', 0.75))
    sheen.addColorStop(0.3, alpha(dye.light(0.3), 0))
    sheen.addColorStop(0.5, alpha('#ffffff', 0.28))
    sheen.addColorStop(0.62, alpha(dye.shade(0.3), 0))
    sheen.addColorStop(1, alpha(dye.shade(0.45), 0.55))
    pen.fillStyle = sheen
    pen.fillRect(left, top, width, height)
    return
  }
  const accent = dye.accent
  if (!dye.pattern || !accent) return
  pen.fillStyle = accent
  pen.strokeStyle = accent
  if (dye.pattern === 'stripes' || dye.pattern === 'checks') {
    const middleX = left + width / 2
    const middleY = top + height / 2
    const reach = Math.hypot(width, height) / 2 + size
    const isPlaid = dye.id === 'plaid'
    pen.save()
    // Bars run right across, so they are cut to the box before it is turned.
    pen.beginPath()
    pen.rect(left, top, width, height)
    pen.clip()
    pen.translate(middleX, middleY)
    pen.rotate(turn)
    const bars = (isAcross: boolean) => {
      for (let bar = -Math.ceil(reach / size); bar * size < reach; bar += 1) {
        // Plaid is a broad dark band with a fine bright thread beside it; gingham and stripes are even bars.
        const from = bar * size
        if (isPlaid) {
          pen.fillStyle = alpha(dye.shade(0.45), 0.5)
          if (isAcross) pen.fillRect(-reach, from, reach * 2, size * 0.4)
          else pen.fillRect(from, -reach, size * 0.4, reach * 2)
          pen.fillStyle = accent
          if (isAcross) pen.fillRect(-reach, from + size * 0.62, reach * 2, size * 0.1)
          else pen.fillRect(from + size * 0.62, -reach, size * 0.1, reach * 2)
        } else if (isAcross) pen.fillRect(-reach, from, reach * 2, size * 0.5)
        else pen.fillRect(from, -reach, size * 0.5, reach * 2)
      }
    }
    if (dye.pattern === 'checks' && !isPlaid) pen.globalAlpha = 0.55
    bars(true)
    if (dye.pattern === 'checks') bars(false)
    pen.restore()
  } else if (dye.pattern === 'waves') {
    pen.lineWidth = size * 0.2
    pen.beginPath()
    for (let row = 0; row * size * 0.7 <= height + size; row += 1) {
      const waveY = top + row * size * 0.7
      pen.moveTo(left - size, waveY)
      for (let crest = 0; crest * size <= width + size * 2; crest += 1) pen.quadraticCurveTo(left + (crest - 0.5) * size, waveY + (crest % 2 === 0 ? -1 : 1) * size * 0.3, left + crest * size, waveY)
    }
    pen.stroke()
  } else if (dye.id === 'tortoise') {
    // Tortoiseshell: honey blotches of every size, with a few dark ones between.
    scatter(box, size * 0.9, (x, y, chance) => {
      ellipse(pen, x + (chance - 0.5) * size * 0.5, y, size * (0.22 + chance * 0.25), size * (0.14 + chance * 0.12), chance * 6)
      pen.fillStyle = chance > 0.8 ? dye.shade(0.45) : chance > 0.4 ? accent : mix(accent, dye.main, 0.4)
      pen.fill()
    })
  } else {
    scatter(box, size * (dye.pattern === 'spots' ? 1 : 1.25), (x, y, chance) => {
      pen.fillStyle = accent
      if (dye.pattern === 'spots') {
        ellipse(pen, x, y, size * 0.24, size * 0.24)
        pen.fill()
      } else if (dye.pattern === 'stars') {
        traceStar(pen, x, y, size * (0.26 + chance * 0.2), chance > 0.5 ? 5 : 4, chance > 0.5 ? 0.5 : 0.36, chance * 3)
        pen.fill()
      } else if (dye.pattern === 'hearts') {
        traceHeartAt(pen, x, y, size * 0.3)
        pen.fill()
      } else if (dye.pattern === 'flowers') {
        for (let petal = 0; petal < 5; petal += 1) {
          ellipse(pen, x + Math.cos(petal * 1.257 + chance * 3) * size * 0.24, y + Math.sin(petal * 1.257 + chance * 3) * size * 0.24, size * 0.19, size * 0.19)
          pen.fill()
        }
        ellipse(pen, x, y, size * 0.14, size * 0.14)
        pen.fillStyle = dye.id === 'daisies' ? '#f28c38' : '#f6cb3c'
        pen.fill()
      } else {
        // Leaves, tumbling every which way, in two tones with a rib down the middle.
        pen.save()
        pen.translate(x, y)
        pen.rotate(chance * TAU)
        pen.beginPath()
        pen.moveTo(-size * 0.42, 0)
        pen.quadraticCurveTo(0, -size * 0.34, size * 0.42, 0)
        pen.quadraticCurveTo(0, size * 0.34, -size * 0.42, 0)
        pen.fillStyle = chance > 0.5 ? accent : mix(accent, '#f6cb3c', 0.55)
        pen.fill()
        pen.beginPath()
        pen.moveTo(-size * 0.3, 0)
        pen.lineTo(size * 0.3, 0)
        pen.lineWidth = size * 0.06
        pen.strokeStyle = dye.shade(0.3)
        pen.stroke()
        pen.restore()
      }
    })
  }
}

/**
 * Prints a style's pattern or sheen inside a shape. `trace` draws the shape's path; the box need only cover it.
 * Answers whether anything was printed, so a piece can keep its own decoration for plain colours.
 */
export function printOn(pen: CanvasRenderingContext2D, dye: Dye, trace: (() => void) | null, box: Box, size: number, turn = 0): boolean {
  if (!dye.pattern && !dye.isMetal) return false
  pen.save()
  if (trace) {
    trace()
    pen.clip()
  }
  finish(pen, dye, box, size, turn)
  pen.restore()
  return true
}

/** The same along a stroked line, such as a frame or a strap: dashes of the second colour, or a bright edge on metal. Stroke the path again after. */
export function printAlong(pen: CanvasRenderingContext2D, dye: Dye, width: number) {
  if (dye.isMetal) {
    pen.strokeStyle = alpha('#ffffff', 0.7)
    pen.lineWidth = width * 0.3
    pen.stroke()
    return
  }
  if (!dye.pattern || !dye.accent) return
  const cap = pen.lineCap
  pen.lineCap = dye.pattern === 'stripes' ? 'butt' : 'round'
  pen.setLineDash(dye.pattern === 'stripes' ? [width * 0.9, width * 0.9] : dye.id === 'tortoise' ? [width * 0.9, width * 1.5, width * 0.2, width * 1.9] : [0.001, width * 2.1])
  pen.strokeStyle = dye.accent
  pen.lineWidth = dye.pattern === 'stripes' ? width : width * 0.62
  pen.stroke()
  pen.setLineDash([])
  pen.lineCap = cap
}

/** A soft round glow that fades to nothing at its edge. */
export function glow(pen: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string, strength: number) {
  const gradient = pen.createRadialGradient(x, y, 0, x, y, radius)
  gradient.addColorStop(0, alpha(colour, strength))
  gradient.addColorStop(0.45, alpha(colour, strength * 0.4))
  gradient.addColorStop(1, alpha(colour, 0))
  pen.fillStyle = gradient
  pen.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

/** Traces a star with `points` tips; `inner` is how deep the notches go, from 0 to 1. */
export function traceStar(pen: CanvasRenderingContext2D, x: number, y: number, radius: number, points = 4, inner = 0.4, turn = -Math.PI / 2) {
  pen.beginPath()
  for (let corner = 0; corner < points * 2; corner += 1) {
    const reach = corner % 2 === 0 ? radius : radius * inner
    const angle = turn + (corner * TAU) / (points * 2)
    pen.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach)
  }
  pen.closePath()
}

/** A slow, smooth pulse between `low` and 1: never a flash. */
export const pulse = (time: number, speed: number, low: number) => low + (1 - low) * (0.5 + 0.5 * Math.sin(time * speed))

/** Which pieces move, so are drawn fresh every frame over the still picture. */
export const LIVE_HATS: ReadonlySet<CreatureLook['hat']> = new Set(['propeller', 'raincloud', 'jellyfish', 'fireflies', 'moon'])
export const LIVE_OUTFITS: ReadonlySet<CreatureLook['outfit']> = new Set(['diver', 'armour', 'aurora', 'starcoat'])
export const LIVE_BACKS: ReadonlySet<CreatureLook['back']> = new Set(['windup', 'koi', 'comet'])
