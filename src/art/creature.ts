import { COLOURS, type CreatureLook } from '../game/creature.ts'
import { SPECS, spanAt, traceBody, type BodySpec, type Ink, type Palette } from './bodies.ts'
import { drawBackBehind, drawBackFront, drawBackLive, hasBackBehind, hasBackLive } from './backwear.ts'
import { drawEyewear } from './eyewear.ts'
import { drawHat, drawHatLive, drawTopknot } from './hats.ts'
import { drawOutfitBack, drawOutfitFront, drawOutfitLive, sleeveOf } from './outfits.ts'
import { INK, TAU, clamp, createCanvas, ellipse, mix, paint, pixelScale, shade, tint, traceSmooth, type Point } from './shared.ts'
import type { CreaturePose, DrawCreature } from './types.ts'

/**
 * Creatures are drawn in "unit space": feet at (0, 0), the top of the head at y = -1, facing right.
 * Everything that never moves (body, clothes, hat) is kept as a small picture per look and size, and only
 * the face, arms, feet, glasses and the moving parts of the rarest clothes are drawn fresh each frame.
 */

const palettes = new Map<string, Palette>()
function paletteOf(colourId: CreatureLook['colour']): Palette {
  const known = palettes.get(colourId)
  if (known) return known
  const colour = COLOURS.find((entry) => entry.id === colourId) ?? COLOURS[0]
  const palette: Palette = {
    body: colour.body, belly: colour.belly, line: shade(colour.body, 0.58), dark: shade(colour.body, 0.2),
    light: tint(colour.body, 0.38), blush: mix(colour.body, '#ff5d7a', 0.6),
  }
  palettes.set(colourId, palette)
  return palette
}

/** Tails, shells and fins: whatever pokes out from behind the body. */
function drawBehind({ pen, weight, palette }: Ink, body: CreatureLook['body']) {
  if (body === 'newt') {
    pen.beginPath()
    traceSmooth(pen, [[-0.12, -0.03], [-0.46, -0.02], [-0.7, -0.13], [-0.8, -0.36], [-0.74, -0.57], [-0.61, -0.62], [-0.56, -0.52], [-0.63, -0.4], [-0.57, -0.25], [-0.4, -0.2], [-0.14, -0.27]])
    paint(pen, palette.dark, palette.line, weight)
  } else if (body === 'tadpole') {
    // A see-through fin around a wavy ribbon.
    pen.beginPath()
    traceSmooth(pen, [[-0.1, -0.02], [-0.42, 0], [-0.68, -0.1], [-0.84, -0.34], [-0.8, -0.56], [-0.68, -0.44], [-0.6, -0.3], [-0.42, -0.24], [-0.14, -0.26]])
    paint(pen, palette.belly, palette.line, weight)
    pen.beginPath()
    traceSmooth(pen, [[-0.12, -0.08], [-0.42, -0.07], [-0.64, -0.16], [-0.76, -0.36], [-0.7, -0.3], [-0.58, -0.22], [-0.42, -0.17], [-0.14, -0.2]])
    paint(pen, palette.dark)
  } else if (body === 'snail') {
    ellipse(pen, -0.3, -0.47, 0.38, 0.37)
    paint(pen, palette.belly, palette.line, weight)
    // The spiral winds inwards in three shrinking half turns.
    pen.beginPath()
    pen.arc(-0.3, -0.47, 0.27, -0.4, Math.PI)
    pen.arc(-0.36, -0.47, 0.21, Math.PI, TAU)
    pen.arc(-0.29, -0.47, 0.14, 0, Math.PI)
    pen.arc(-0.345, -0.47, 0.085, Math.PI, TAU + 0.6)
    paint(pen, null, palette.dark, weight * 1.5)
    ellipse(pen, -0.47, -0.67, 0.07, 0.04, -0.6)
    paint(pen, '#ffffff66')
  } else if (body === 'puffer') {
    // The tail fin, then a ring of spikes that only show where they pass the outline.
    pen.beginPath()
    traceSmooth(pen, [[-0.46, -0.5], [-0.72, -0.68], [-0.68, -0.5], [-0.73, -0.32]])
    paint(pen, palette.dark, palette.line, weight)
    for (let spike = 0; spike < 11; spike += 1) {
      const angle = -Math.PI * 0.08 - (spike / 10) * Math.PI * 1.02 + (spike > 5 ? -0.12 : 0)
      const reach = (radius: number, turn: number): Point => [Math.cos(angle + turn) * 0.55 * radius, -0.5 + Math.sin(angle + turn) * 0.5 * radius]
      const [leftX, leftY] = reach(0.9, -0.13)
      const [tipX, tipY] = reach(1.19, 0)
      const [rightX, rightY] = reach(0.9, 0.13)
      pen.beginPath()
      pen.moveTo(leftX, leftY)
      pen.lineTo(tipX, tipY)
      pen.lineTo(rightX, rightY)
      pen.closePath()
      paint(pen, palette.light, palette.line, weight)
    }
  }
}

/** Gills, beaks and feelers: whatever sits on top of the body and its clothes. */
function drawInFront({ pen, weight, palette }: Ink, look: CreatureLook) {
  if (look.body === 'newt') {
    for (const side of [-1, 1]) {
      for (let frill = 0; frill < 3; frill += 1) {
        ellipse(pen, 0.015 + side * (0.36 + frill * 0.012), -0.86 + frill * 0.085, 0.075, 0.034, side * (-0.55 + frill * 0.45))
        paint(pen, palette.blush, palette.line, weight * 0.8)
      }
    }
  } else if (look.body === 'snail') {
    for (const [rootX, tipX] of [[0.07, -0.05], [0.3, 0.44]] as const) {
      pen.beginPath()
      pen.moveTo(rootX, -0.96)
      pen.quadraticCurveTo(rootX, -1.12, tipX, -1.2)
      paint(pen, null, palette.line, 0.075 + weight * 1.6)
      paint(pen, null, palette.body, 0.075)
      ellipse(pen, tipX, -1.21, 0.055, 0.055)
      paint(pen, palette.light, palette.line, weight)
    }
  } else if (look.body === 'puffer') {
    // Two little lips.
    ellipse(pen, 0.1, -0.41, 0.055, 0.03)
    paint(pen, palette.blush, palette.line, weight * 0.8)
  }
}

/** What hangs behind a creature and sways a little on its own: a cape, a tail, a shell. */
const hasBehind = (look: CreatureLook) => hasBackBehind(look) || look.body === 'newt' || look.body === 'tadpole' || look.body === 'snail'
function drawBehindLayer(ink: Ink, look: CreatureLook) {
  ink.pen.lineJoin = ink.pen.lineCap = 'round'
  // Wings, kites and parasols go behind a tail or shell; a pack or cape sits over it.
  const isOver = look.back === 'backpack' || look.back === 'cape'
  if (!isOver) drawBackBehind(ink, SPECS[look.body], look)
  if (look.body !== 'puffer') drawBehind(ink, look.body)
  if (isOver) drawBackBehind(ink, SPECS[look.body], look)
}

/** Everything else about a creature that stays still: body, clothes and hat. */
function drawStill(ink: Ink, look: CreatureLook) {
  const { pen, weight, palette } = ink
  const spec = SPECS[look.body]
  pen.lineJoin = pen.lineCap = 'round'
  drawOutfitBack(ink, spec, look)
  if (look.body === 'puffer') drawBehind(ink, look.body)

  traceBody(pen, spec)
  paint(pen, palette.body, palette.line, weight)
  // Paper-cut shading: a darker lower edge, a pale belly and a soft highlight, all kept inside the outline.
  pen.save()
  traceBody(pen, spec)
  pen.clip()
  const shadow = pen.createLinearGradient(0, -0.55, 0, 0.02)
  shadow.addColorStop(0, `${palette.dark}00`)
  shadow.addColorStop(1, palette.dark)
  pen.fillStyle = shadow
  pen.fillRect(-1, -1.1, 2, 1.2)
  ellipse(pen, spec.belly.x, spec.belly.y, spec.belly.radiusX, spec.belly.radiusY)
  paint(pen, palette.belly)
  ellipse(pen, spec.hat.x - spec.hat.width * 0.32, spec.hat.y + 0.2, spec.hat.width * 0.2, 0.1, -0.7)
  paint(pen, `${palette.light}aa`)
  pen.restore()

  drawOutfitFront(ink, spec, look)
  drawBackFront(ink, spec, look)
  drawInFront(ink, look)
  if (look.hat === 'none') drawTopknot(ink, spec, look.body)
  else drawHat(ink, spec, look)
}

// The still picture reaches this far around the feet, in unit space: room for tails, capes and tall hats.
const STILL = { left: -1.05, top: -1.9, width: 2.1, height: 2.1 }
const STILL_BUDGET = 14_000_000
/** Above this many device pixels tall, a creature is drawn fresh each frame instead: sharper, and rare. */
const STILL_LIMIT = 210
const stills = new Map<string, HTMLCanvasElement>()
let stillPixels = 0

function stillOf(look: CreatureLook, palette: Palette, pixels: number, isBehind: boolean): HTMLCanvasElement {
  // Sizes are rounded up to a few steps, so a creature walking into the distance reuses its picture.
  const step = 2 ** (Math.ceil(Math.log2(pixels) * 3) / 3)
  // Every slot and dye that shows in the picture is part of its name. Glasses are not: they are always drawn live.
  const { tints } = look
  const key = isBehind
    ? `behind|${look.body}|${look.colour}|${look.back}|${tints.back}|${step.toFixed(1)}`
    : `${look.body}|${look.colour}|${look.hat}|${tints.hat}|${look.outfit}|${tints.outfit}|${look.back}|${tints.back}|${step.toFixed(1)}`
  const known = stills.get(key)
  if (known) {
    // Moving it to the end keeps the least recently used at the front.
    stills.delete(key)
    stills.set(key, known)
    return known
  }
  const canvas = createCanvas(STILL.width * step, STILL.height * step)
  const pen = canvas.getContext('2d') as CanvasRenderingContext2D
  pen.scale(step, step)
  pen.translate(-STILL.left, -STILL.top)
  const ink: Ink = { pen, weight: Math.max(0.03, 1.15 / step), palette }
  if (isBehind) drawBehindLayer(ink, look)
  else drawStill(ink, look)
  stills.set(key, canvas)
  stillPixels += canvas.width * canvas.height
  for (const [oldKey, old] of stills) {
    if (stillPixels <= STILL_BUDGET || oldKey === key) break
    stillPixels -= old.width * old.height
    old.width = old.height = 1
    stills.delete(oldKey)
  }
  return canvas
}

type Eyes = 'open' | 'blink' | 'joy' | 'shock'
/** How a pose bends the creature this frame. Lengths are in unit space. */
interface Motion {
  lift: number
  drop: number
  stretchX: number
  stretchY: number
  tilt: number
  /** How far whatever hangs behind has swung, in radians. */
  sway: number
  /** Where the hands are, relative to the shoulders: [back hand, front hand]. */
  hands: readonly [Point, Point]
  isTyping: boolean
  feetLift: readonly [number, number]
  eyes: Eyes
  mouth: number
  gaze: number
  shadow: number
  /** How far below the feet line the creature is cut off, or null to show it all. */
  cut: number | null
}

function motionOf(pose: CreaturePose, phase: number, spec: BodySpec, look: CreatureLook, { isSteady, isCalm }: CreatureOptions): Motion {
  const time = pose.time + phase * 7
  const blinkEvery = 3.1 + phase * 2.3
  const isBlinking = !isSteady && look.face !== 'dizzy' && time % blinkEvery < (look.face === 'sleepy' ? 0.9 : 0.13)
  const breath = Math.sin(time * 2.3)
  const motion: Motion = {
    lift: 0, drop: 0, stretchX: 1 - breath * 0.018, stretchY: 1 + breath * 0.024, tilt: 0, sway: Math.sin(time * 1.7) * 0.045,
    hands: [[-0.05, 0.17 + breath * 0.01], [0.05, 0.17 + breath * 0.01]], isTyping: false, feetLift: [0, 0],
    eyes: isBlinking ? 'blink' : 'open', mouth: 0, gaze: 0, shadow: 1, cut: null,
  }
  if (pose.mood === 'walk') {
    const step = time * 9.5
    const bounce = Math.abs(Math.sin(step))
    const swing = Math.sin(step)
    motion.lift = bounce * 0.07
    motion.stretchY = 0.95 + bounce * 0.11
    motion.stretchX = 1.045 - bounce * 0.085
    motion.tilt = 0.07 + swing * 0.05
    motion.sway = -swing * 0.11
    motion.hands = [[-0.05 - swing * 0.1, 0.16 - Math.abs(swing) * 0.03], [0.05 - swing * 0.1, 0.16 - Math.abs(swing) * 0.03]]
    motion.feetLift = [Math.max(swing, 0) * 0.07, Math.max(-swing, 0) * 0.07]
    motion.shadow = 1 - bounce * 0.15
  } else if (pose.mood === 'cheer') {
    // For anyone who asks for calm, a cheer is a slow, small bounce with the arms held up.
    const hop = (time * (isCalm ? 1.1 : 2.3)) % 1
    const air = 4 * hop * (1 - hop) * (isCalm ? 0.22 : 1)
    const wave = isCalm ? 0 : Math.sin(time * 15)
    motion.lift = air * 0.3
    motion.stretchY = 0.9 + air * 0.2
    motion.stretchX = 1.08 - air * 0.15
    motion.hands = [[-0.15 - wave * 0.03, -0.2 - air * 0.05], [0.15 + wave * 0.03, -0.2 - air * 0.05]]
    motion.feetLift = [air * 0.3, air * 0.3]
    motion.sway = (0.5 - air) * (isCalm ? 0.1 : 0.2)
    motion.eyes = 'joy'
    motion.mouth = 1
    motion.shadow = 1 - air * 0.4
  } else if (pose.mood === 'type') {
    const tap = Math.sin(time * 19)
    motion.stretchY = 1 + Math.sin(time * 9.5) * 0.014
    motion.tilt = 0.05
    motion.hands = [[0, tap * 0.055], [0, -tap * 0.055]]
    motion.isTyping = true
    motion.gaze = 0.02
    motion.shadow = 0
  } else if (pose.mood === 'swim') {
    const paddle = Math.sin(time * 4.2)
    motion.drop = (look.outfit === 'floaty' ? 0.19 : spec.sink) + Math.sin(time * 2.6) * 0.025
    motion.tilt = Math.sin(time * 1.9) * 0.05
    motion.hands = [[-0.17, 0.03 + paddle * 0.05], [0.17, 0.03 - paddle * 0.05]]
    motion.shadow = 0
    motion.cut = 0
  } else if (pose.mood === 'fall') {
    // First a startled wobble with flailing arms, then down through the hole.
    const progress = clamp(pose.progress ?? 0, 0, 1)
    const sinking = clamp((progress - 0.34) / 0.66, 0, 1)
    const flail = Math.sin(time * 26)
    motion.lift = Math.sin(clamp(progress / 0.34, 0, 1) * Math.PI) * 0.1
    motion.drop = sinking * sinking * 1.5
    motion.stretchY = 1.07
    motion.stretchX = 0.95
    motion.tilt = Math.sin(time * 17) * 0.11 * (1 - sinking) - sinking * 0.5
    motion.hands = [[-0.16, -0.17 + flail * 0.07], [0.16, -0.17 - flail * 0.07]]
    motion.sway = flail * 0.12
    motion.eyes = 'shock'
    motion.mouth = 1
    motion.shadow = 1 - sinking
    motion.cut = 0.03
  }
  return motion
}

/** Eyes and mouth. Six faces, plus the looks every face shares: blinking, joy and shock. */
function drawFace({ pen, weight, palette }: Ink, spec: BodySpec, look: CreatureLook, motion: Motion, time: number) {
  const { x: faceX, y, scale, gap } = spec.face
  const faceY = y + motion.gaze
  const eyeLine = Math.max(0.03 * scale, weight * 1.2)
  const hasBeak = look.body === 'duckling'
  const arc = (centreX: number, centreY: number, radius: number, isSmile: boolean) => {
    pen.beginPath()
    pen.arc(centreX, centreY + (isSmile ? -radius : radius) * 0.5, radius, isSmile ? 0.2 : Math.PI + 0.2, isSmile ? Math.PI - 0.2 : TAU - 0.2)
    paint(pen, null, INK, eyeLine)
  }
  const shine = (centreX: number, centreY: number, radius: number) => {
    ellipse(pen, centreX, centreY, radius, radius)
    paint(pen, '#ffffff')
  }

  ;[-1, 1].forEach((side) => {
    const eyeX = faceX + side * gap * scale
    const isFront = side === 1
    if (motion.eyes === 'joy') return arc(eyeX, faceY, 0.062 * scale, false)
    if (motion.eyes === 'shock') {
      ellipse(pen, eyeX, faceY, 0.085 * scale, 0.095 * scale)
      paint(pen, '#ffffff', INK, eyeLine * 0.8)
      ellipse(pen, eyeX, faceY, 0.03 * scale, 0.03 * scale)
      return paint(pen, INK)
    }
    if (motion.eyes === 'blink' || (look.face === 'cheeky' && isFront)) return arc(eyeX, faceY, 0.06 * scale, look.face !== 'cheeky')
    if (look.face === 'dizzy') {
      // A spiral that slowly turns.
      pen.beginPath()
      for (let step = 0; step <= 22; step += 1) {
        const angle = step * 0.5 + time * 2.2 * side
        const radius = (step / 22) * 0.082 * scale
        pen.lineTo(eyeX + Math.cos(angle) * radius, faceY + Math.sin(angle) * radius)
      }
      return paint(pen, null, INK, eyeLine * 0.8)
    }
    if (look.face === 'sleepy') {
      // The lower half of an eye under a heavy lid.
      pen.beginPath()
      pen.arc(eyeX, faceY - 0.01 * scale, 0.07 * scale, 0, Math.PI)
      pen.closePath()
      paint(pen, INK)
      pen.beginPath()
      pen.moveTo(eyeX - 0.085 * scale, faceY - 0.01 * scale)
      pen.lineTo(eyeX + 0.085 * scale, faceY - 0.01 * scale)
      return paint(pen, null, INK, eyeLine)
    }
    const isStarry = look.face === 'starry'
    const radius = (isStarry ? 0.088 : 0.066) * scale
    ellipse(pen, eyeX, faceY, radius, radius * 1.12)
    paint(pen, INK)
    if (isStarry) {
      // A four-pointed glint.
      pen.beginPath()
      for (let corner = 0; corner < 8; corner += 1) {
        const reach = corner % 2 === 0 ? radius * 0.72 : radius * 0.22
        pen.lineTo(eyeX + Math.cos((corner * TAU) / 8) * reach, faceY - radius * 0.1 + Math.sin((corner * TAU) / 8) * reach)
      }
      pen.closePath()
      paint(pen, '#ffffff')
      shine(eyeX - radius * 0.45, faceY + radius * 0.6, radius * 0.16)
    } else {
      shine(eyeX + radius * 0.3, faceY - radius * 0.38, radius * 0.36)
    }
    if (look.face === 'grumpy') {
      // A heavy brow slanting down towards the middle, cutting off the top of the eye.
      pen.beginPath()
      pen.moveTo(eyeX - side * 0.1 * scale, faceY - 0.02 * scale)
      pen.lineTo(eyeX + side * 0.09 * scale, faceY - 0.125 * scale)
      pen.lineTo(eyeX + side * 0.1 * scale, faceY - 0.17 * scale)
      pen.lineTo(eyeX - side * 0.12 * scale, faceY - 0.1 * scale)
      pen.closePath()
      paint(pen, palette.body)
      pen.beginPath()
      pen.moveTo(eyeX - side * 0.1 * scale, faceY - 0.025 * scale)
      pen.lineTo(eyeX + side * 0.09 * scale, faceY - 0.125 * scale)
      paint(pen, null, INK, eyeLine * 1.25)
    }
  })

  if (look.face === 'happy' || look.face === 'starry' || look.face === 'cheeky' || motion.eyes === 'joy') {
    for (const side of [-1, 1]) {
      ellipse(pen, faceX + side * (gap + 0.085) * scale, faceY + 0.1 * scale, 0.06 * scale, 0.04 * scale)
      paint(pen, `${palette.blush}88`)
    }
  }
  if (hasBeak) return drawBeak({ pen, weight, palette }, look, motion)

  const mouthX = faceX + 0.015
  const mouthY = faceY + 0.13 * scale
  if (motion.mouth > 0) {
    // Wide open, for cheering and for falling in.
    ellipse(pen, mouthX, mouthY + 0.03 * scale, (motion.eyes === 'shock' ? 0.05 : 0.085) * scale, 0.07 * scale)
    paint(pen, shade('#b8405e', 0.35), INK, eyeLine * 0.7)
    return
  }
  if (look.face === 'happy' || look.face === 'starry') {
    const wide = (look.face === 'starry' ? 0.1 : 0.08) * scale
    pen.beginPath()
    pen.moveTo(mouthX - wide, mouthY)
    pen.quadraticCurveTo(mouthX, mouthY + wide * 1.9, mouthX + wide, mouthY)
    pen.closePath()
    paint(pen, shade('#b8405e', 0.3), INK, eyeLine * 0.75)
  } else if (look.face === 'cheeky') {
    arc(mouthX, mouthY + 0.02 * scale, 0.075 * scale, true)
    ellipse(pen, mouthX + 0.04 * scale, mouthY + 0.07 * scale, 0.034 * scale, 0.044 * scale)
    paint(pen, '#ff7d93', INK, eyeLine * 0.6)
  } else if (look.face === 'sleepy') {
    ellipse(pen, mouthX, mouthY + 0.03 * scale, 0.03 * scale, 0.036 * scale)
    paint(pen, shade('#b8405e', 0.3), INK, eyeLine * 0.6)
  } else if (look.face === 'grumpy') {
    arc(mouthX, mouthY + 0.04 * scale, 0.07 * scale, false)
  } else {
    // Dizzy: a wobbly line.
    pen.beginPath()
    pen.moveTo(mouthX - 0.09 * scale, mouthY + 0.03 * scale)
    pen.bezierCurveTo(mouthX - 0.05 * scale, mouthY - 0.03 * scale, mouthX - 0.03 * scale, mouthY + 0.09 * scale, mouthX, mouthY + 0.03 * scale)
    pen.bezierCurveTo(mouthX + 0.03 * scale, mouthY - 0.03 * scale, mouthX + 0.05 * scale, mouthY + 0.09 * scale, mouthX + 0.09 * scale, mouthY + 0.03 * scale)
    paint(pen, null, INK, eyeLine)
  }
}

const BEAK = '#f59b2f'
/** A duckling's beak stands in for its mouth, so it takes a shape for each face. Drawn around the middle of its root. */
function drawBeak({ pen, weight }: Ink, look: CreatureLook, motion: Motion) {
  const line = shade(BEAK, 0.5)
  const rootX = 0.27
  const rootY = -0.668 + motion.gaze
  // How far the lower bill hangs open, and which way the tip turns: up for glad, down for cross.
  const isWide = motion.mouth > 0
  const gape = isWide ? 0.085 : look.face === 'happy' ? 0.05 : look.face === 'starry' ? 0.07 : look.face === 'dizzy' ? 0.03 : 0
  const turn = isWide ? -0.02 : look.face === 'grumpy' ? 0.05 : look.face === 'sleepy' ? 0.02 : look.face === 'dizzy' ? 0 : -0.025
  const reach = look.face === 'sleepy' && !isWide ? 0.21 : 0.27
  if (gape > 0) {
    // The lower bill, and the inside of the mouth.
    pen.beginPath()
    traceSmooth(pen, [[rootX, rootY], [rootX + reach * 0.55, rootY + 0.01], [rootX + reach * 0.86, rootY + gape * 0.75], [rootX + reach * 0.5, rootY + gape + 0.035], [rootX, rootY + gape * 0.8 + 0.03]])
    paint(pen, shade(BEAK, 0.14), line, weight)
    pen.beginPath()
    pen.moveTo(rootX + 0.02, rootY + 0.01)
    pen.quadraticCurveTo(rootX + reach * 0.45, rootY + gape * 1.1, rootX + reach * 0.74, rootY + gape * 0.5)
    pen.closePath()
    paint(pen, shade('#b8405e', 0.3))
  }
  if (look.face === 'cheeky' && !isWide) {
    // A tongue poking out underneath.
    ellipse(pen, rootX + 0.13, rootY + 0.07, 0.04, 0.05)
    paint(pen, '#ff7d93', INK, weight * 0.7)
  }
  pen.beginPath()
  traceSmooth(pen, [[rootX - 0.01, rootY - 0.067], [rootX + reach * 0.6, rootY - 0.06 + turn * 0.3], [rootX + reach, rootY - 0.02 + turn], [rootX + reach * 0.98, rootY + 0.022 + turn], [rootX + reach * 0.6, rootY + 0.062 + turn * 0.4], [rootX - 0.01, rootY + 0.065]])
  paint(pen, BEAK, line, weight)
  // The line of the mouth along the bill: curling up, turning down, or wobbling.
  pen.beginPath()
  pen.moveTo(rootX + 0.03, rootY + 0.012)
  if (look.face === 'dizzy' && !isWide) pen.bezierCurveTo(rootX + reach * 0.35, rootY - 0.03, rootX + reach * 0.55, rootY + 0.05, rootX + reach * 0.9, rootY + 0.005)
  else pen.quadraticCurveTo(rootX + reach * 0.55, rootY + 0.03 - turn * 0.9, rootX + reach * 0.93, rootY + 0.002 + turn * 1.3)
  paint(pen, null, line, weight * 0.9)
}

/** Stubby arms: a thick line from each shoulder to its hand, outlined by a thicker one underneath. */
function drawArms({ pen, weight, palette }: Ink, spec: BodySpec, look: CreatureLook, motion: Motion) {
  const span = spanAt(spec, spec.shoulderY)
  const thickness = look.body === 'puffer' || look.body === 'duckling' ? 0.12 : 0.095
  const fill = sleeveOf(look) ?? (look.body === 'puffer' ? palette.light : palette.body)
  const shoulders = [span.left + 0.035, span.right - 0.035]
  const arms = motion.hands.map(([handX, handY], index) => {
    const shoulderX = shoulders[index] as number
    if (!motion.isTyping) return { shoulderX, shoulderY: spec.shoulderY, reachX: shoulderX + handX, reachY: spec.shoulderY + handY }
    // When typing, both hands patter away just in front of the chest.
    const side = index === 0 ? -1 : 1
    const reachX = spec.chestX + side * 0.13
    return { shoulderX: reachX + side * 0.075, shoulderY: spec.shoulderY + 0.07, reachX, reachY: spec.shoulderY + 0.17 + handY }
  })
  for (const [colour, width] of [[palette.line, thickness + weight * 2], [fill, thickness]] as const) {
    pen.beginPath()
    for (const { shoulderX, shoulderY, reachX, reachY } of arms) {
      pen.moveTo(shoulderX, shoulderY)
      pen.lineTo(reachX, reachY)
    }
    paint(pen, null, colour, width)
  }
}

export interface CreatureOptions {
  /** No blinking, so that two faces can be compared at any moment. */
  isSteady?: boolean
  /** Gentler movement, for visitors who ask for less motion. */
  isCalm?: boolean
}
const PLAIN: CreatureOptions = {}
let wantsCalm: boolean | null = null
/** Whether the visitor's device asks for less motion: the answer when nobody says either way. */
function prefersCalm() {
  wantsCalm ??= typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  return wantsCalm
}

export const drawCreature: DrawCreature = (pen, look, x, y, size, pose, seed = 0) => drawCreatureWith(PLAIN, pen, look, x, y, size, pose, seed)

/** `drawCreature`, with a few extra wishes. */
export function drawCreatureWith(options: CreatureOptions, pen: CanvasRenderingContext2D, look: CreatureLook, x: number, y: number, size: number, pose: CreaturePose, seed = 0) {
  const spec = SPECS[look.body]
  const palette = paletteOf(look.colour)
  const phase = seed - Math.floor(seed)
  const motion = motionOf(pose, phase, spec, look, options)
  const pixels = size * pixelScale(pen)
  const ink: Ink = { pen, weight: Math.max(0.03, 1.15 / Math.max(pixels, 1)), palette }
  const isSwimming = pose.mood === 'swim'
  const isCalm = options.isCalm ?? prefersCalm()
  const clock = pose.time + phase * 7

  pen.save()
  pen.translate(x, y)
  pen.lineJoin = pen.lineCap = 'round'
  if (motion.shadow > 0) {
    ellipse(pen, 0, size * 0.01, size * 0.37 * motion.shadow, size * 0.075 * motion.shadow)
    paint(pen, `${INK}38`)
  }
  if (isSwimming) drawRipples(pen, size, pose.time + phase * 7, false)
  pen.save()
  if (motion.cut !== null) {
    pen.beginPath()
    pen.rect(-size * 1.5, -size * 2.6, size * 3, size * (2.6 + motion.cut))
    pen.clip()
  }
  pen.scale(size * pose.facing, size)

  if (!isSwimming) {
    const footColour = spec.feet.colour ?? palette.dark
    spec.feet.offsets.forEach((offset, index) => {
      const raised = motion.feetLift[index % 2] ?? 0
      // A walking foot swings forward as it lifts; when both lift together it is a jump, straight up.
      const stride = motion.feetLift[0] === motion.feetLift[1] ? 0 : raised * 0.9
      ellipse(pen, offset + stride, -0.015 - raised + motion.drop, spec.feet.size * 1.15, spec.feet.size * 0.6)
      paint(pen, footColour, spec.feet.colour ? shade(spec.feet.colour, 0.5) : palette.line, ink.weight)
    })
  }
  pen.translate(0, motion.drop - motion.lift)
  pen.rotate(motion.tilt)
  pen.scale(motion.stretchX, motion.stretchY)
  const hasStillBehind = hasBehind(look)
  if (hasStillBehind || hasBackLive(look)) {
    // Tails, shells, capes and wings swing a touch behind the body, from where they join it.
    pen.save()
    pen.translate(-0.12, -0.3)
    pen.rotate(motion.sway)
    pen.translate(0.12, 0.3)
    if (!hasStillBehind) drawBackLive(ink, spec, look, clock, isCalm)
    else if (pixels > STILL_LIMIT) drawBehindLayer(ink, look)
    else pen.drawImage(stillOf(look, palette, pixels, true), STILL.left, STILL.top, STILL.width, STILL.height)
    if (hasStillBehind) drawBackLive(ink, spec, look, clock, isCalm)
    pen.restore()
  }
  if (pixels > STILL_LIMIT) drawStill(ink, look)
  else pen.drawImage(stillOf(look, palette, pixels, false), STILL.left, STILL.top, STILL.width, STILL.height)
  drawOutfitLive(ink, spec, look, clock, isCalm)
  drawFace(ink, spec, look, motion, clock)
  drawEyewear(ink, spec, look, motion.gaze, clock, isCalm)
  drawArms(ink, spec, look, motion)
  drawHatLive(ink, spec, look, clock, isCalm)
  pen.restore()
  if (isSwimming) drawRipples(pen, size, pose.time + phase * 7, true)
  pen.restore()
}

/** Rings spreading on the water around a swimmer: the far halves go behind it, the near halves in front. */
function drawRipples(pen: CanvasRenderingContext2D, size: number, time: number, isFront: boolean) {
  pen.lineWidth = Math.max(size * 0.03, 1)
  if (!isFront) {
    ellipse(pen, 0, 0, size * 0.56, size * 0.14)
    paint(pen, '#12384a55')
  }
  for (let ring = 0; ring < 2; ring += 1) {
    const spread = (time * 0.55 + ring * 0.5) % 1
    pen.beginPath()
    pen.ellipse(0, size * 0.01, size * (0.44 + spread * 0.42), size * (0.105 + spread * 0.1), 0, isFront ? 0.08 : Math.PI + 0.08, isFront ? Math.PI - 0.08 : TAU - 0.08)
    pen.strokeStyle = `rgba(236,250,255,${(0.75 * (1 - spread)).toFixed(3)})`
    pen.stroke()
  }
  if (isFront) {
    // A lip of foam hides the straight cut at the waterline.
    pen.beginPath()
    pen.ellipse(0, -size * 0.005, size * 0.4, size * 0.07, 0, 0.1, Math.PI - 0.1)
    pen.strokeStyle = 'rgba(240,252,255,0.9)'
    pen.lineWidth = Math.max(size * 0.045, 1.2)
    pen.stroke()
  }
}
