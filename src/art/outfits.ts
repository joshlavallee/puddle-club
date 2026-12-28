import type { CreatureLook } from '../game/creature.ts'
import { spanAt, traceBody, type BodySpec, type Ink } from './bodies.ts'
import { ellipse, paint, shade, traceSmooth } from './shared.ts'

/**
 * Clothes fit every body because they are cut from the body itself: coats, jumpers and overalls are
 * painted inside the body's outline, and scarves and rings are as wide as the body is at that height.
 */

const RAIN = '#ffc526'
const DENIM = '#4b74ad'
const LEAF = '#4d9f63'
const WOOL = ['#f7ecd6', '#d1495b'] as const
const line = (colour: string) => shade(colour, 0.55)

/** The colour of the arms, for clothes with sleeves. */
export function sleeveOf(outfit: CreatureLook['outfit']): string | null {
  return outfit === 'raincoat' ? RAIN : outfit === 'jumper' ? WOOL[1] : null
}

/** One half of the swim ring: the far half goes behind the body, the near half in front. */
function drawRing({ pen, weight }: Ink, spec: BodySpec, isFront: boolean) {
  const span = spanAt(spec, spec.waistY)
  const middle = (span.left + span.right) / 2
  const reach = (span.right - span.left) / 2 + 0.1
  const from = isFront ? 0 : Math.PI
  const arc = (start: number, end: number) => {
    pen.beginPath()
    pen.ellipse(middle, spec.waistY, reach, 0.1, 0, start, end)
  }
  pen.lineCap = 'butt'
  arc(from - 0.02, from + Math.PI + 0.02)
  paint(pen, null, line('#ff8a7a'), 0.15 + weight * 2)
  arc(from, from + Math.PI)
  paint(pen, null, '#fff3df', 0.15)
  for (let band = 0; band < 3; band += 1) {
    arc(from + (band * 2 + 0.5) * (Math.PI / 6), from + (band * 2 + 1.5) * (Math.PI / 6))
    paint(pen, null, '#ff8a7a', 0.15)
  }
  pen.lineCap = 'round'
}

export function drawOutfitBack(ink: Ink, spec: BodySpec, look: CreatureLook) {
  const { pen, weight } = ink
  if (look.outfit === 'floaty') drawRing(ink, spec, false)
  if (look.outfit !== 'cape') return
  // A big leaf hanging from the shoulders, wider than the body, with a pointed tip trailing behind.
  const neck = spanAt(spec, spec.neckY)
  const waist = spanAt(spec, spec.waistY)
  const left = Math.min(neck.left, waist.left)
  const right = Math.max(neck.right, waist.right)
  const leaf = () => {
    pen.beginPath()
    traceSmooth(pen, [[neck.left - 0.02, spec.neckY - 0.06], [neck.right + 0.02, spec.neckY - 0.06], [right + 0.17, -0.3], [right + 0.12, -0.05], [left + 0.1, 0.02], [left - 0.3, 0.03], [left - 0.2, -0.1], [left - 0.17, -0.32]])
  }
  leaf()
  paint(pen, LEAF, line(LEAF), weight)
  pen.save()
  leaf()
  pen.clip()
  pen.beginPath()
  for (const reach of [-0.5, -0.25, 0.25, 0.5]) {
    pen.moveTo((left + right) / 2, spec.neckY)
    pen.quadraticCurveTo((left + right) / 2 + reach, -0.25, (left + right) / 2 + reach * 1.7, 0.05)
  }
  paint(pen, null, shade(LEAF, 0.25), weight)
  pen.restore()
}

export function drawOutfitFront(ink: Ink, spec: BodySpec, look: CreatureLook) {
  const { pen, weight } = ink
  const neck = spanAt(spec, spec.neckY)
  const chest = spec.chestX
  const inBody = (painter: () => void) => {
    pen.save()
    traceBody(pen, spec)
    pen.clip()
    painter()
    pen.restore()
    // The body's outline again, as the clothes have painted over its inner half.
    traceBody(pen, spec)
    paint(pen, null, ink.palette.line, weight)
  }
  const button = (buttonX: number, buttonY: number, colour: string) => {
    ellipse(pen, buttonX, buttonY, 0.028, 0.028)
    paint(pen, colour, line(colour), weight * 0.7)
  }

  if (look.outfit === 'scarf') {
    const red = '#e4572e'
    const band = () => {
      pen.beginPath()
      pen.moveTo(neck.left - 0.035, spec.neckY - 0.065)
      pen.quadraticCurveTo(chest, spec.neckY + 0.005, neck.right + 0.035, spec.neckY - 0.065)
      pen.lineTo(neck.right + 0.035, spec.neckY + 0.045)
      pen.quadraticCurveTo(chest, spec.neckY + 0.125, neck.left - 0.035, spec.neckY + 0.045)
      pen.closePath()
    }
    // The loose end hangs from a knot towards the front.
    const knotX = chest + (neck.right - chest) * 0.55
    pen.beginPath()
    pen.roundRect(knotX - 0.065, spec.neckY, 0.13, 0.27, 0.03)
    paint(pen, red, line(red), weight)
    pen.fillStyle = '#ffe9c4'
    pen.fillRect(knotX - 0.065 + weight / 2, spec.neckY + 0.17, 0.13 - weight, 0.04)
    band()
    paint(pen, red, line(red), weight)
    pen.save()
    band()
    pen.clip()
    pen.fillStyle = '#ffe9c4'
    for (let stripe = -5; stripe <= 5; stripe += 1) pen.fillRect(chest + stripe * 0.15 - 0.03, spec.neckY - 0.1, 0.055, 0.3)
    pen.restore()
    band()
    paint(pen, null, line(red), weight)
  } else if (look.outfit === 'bowtie') {
    const silk = '#27547a'
    const tieY = spec.neckY + 0.03
    for (const side of [-1, 1]) {
      pen.beginPath()
      pen.moveTo(chest, tieY)
      pen.lineTo(chest + side * 0.16, tieY - 0.085)
      pen.quadraticCurveTo(chest + side * 0.19, tieY, chest + side * 0.16, tieY + 0.085)
      pen.closePath()
      paint(pen, silk, line(silk), weight)
      ellipse(pen, chest + side * 0.115, tieY, 0.02, 0.02)
      paint(pen, '#ffd36e')
    }
    ellipse(pen, chest, tieY, 0.045, 0.05)
    paint(pen, '#ffd36e', line('#c9952e'), weight)
  } else if (look.outfit === 'raincoat') {
    inBody(() => {
      pen.fillStyle = RAIN
      pen.fillRect(-1, spec.neckY - 0.03, 2, 1)
      pen.fillStyle = '#e08a1e'
      pen.fillRect(-1, -0.085, 2, 0.045)
      pen.fillStyle = ink.palette.dark
      pen.fillRect(-1, -0.04, 2, 0.1)
      pen.beginPath()
      pen.moveTo(chest, spec.neckY)
      pen.lineTo(chest, -0.085)
      paint(pen, null, line(RAIN), weight)
      // A collar of two soft flaps.
      for (const side of [-1, 1]) {
        pen.beginPath()
        pen.moveTo(chest, spec.neckY - 0.04)
        pen.lineTo(chest + side * 0.2, spec.neckY - 0.05)
        pen.quadraticCurveTo(chest + side * 0.16, spec.neckY + 0.07, chest + side * 0.01, spec.neckY + 0.08)
        pen.closePath()
        paint(pen, '#ffdc6b', line(RAIN), weight)
      }
    })
    button(chest + 0.045, spec.neckY + 0.15, '#7a4b2a')
    if (spec.neckY < -0.36) button(chest + 0.045, spec.neckY + 0.27, '#7a4b2a')
  } else if (look.outfit === 'jumper') {
    inBody(() => {
      const top = spec.neckY - 0.03
      for (let stripe = 0; top + stripe * 0.075 < 0; stripe += 1) {
        pen.fillStyle = WOOL[stripe % 2] as string
        pen.fillRect(-1, top + stripe * 0.075, 2, 0.08)
      }
      pen.fillStyle = shade(WOOL[1], 0.2)
      pen.fillRect(-1, -0.075, 2, 0.04)
      pen.fillStyle = ink.palette.dark
      pen.fillRect(-1, -0.035, 2, 0.1)
      // A rolled collar.
      pen.beginPath()
      pen.moveTo(neck.left - 0.05, spec.neckY - 0.04)
      pen.quadraticCurveTo(chest, spec.neckY + 0.04, neck.right + 0.05, spec.neckY - 0.04)
      paint(pen, null, line(WOOL[1]), 0.075 + weight * 2)
      paint(pen, null, WOOL[1], 0.075)
    })
  } else if (look.outfit === 'overalls') {
    const bibTop = spec.neckY + 0.045
    const bibBottom = Math.max(spec.waistY - 0.02, bibTop + 0.1)
    inBody(() => {
      pen.fillStyle = DENIM
      pen.fillRect(-1, bibBottom, 2, 1)
      pen.fillStyle = ink.palette.dark
      pen.fillRect(-1, -0.04, 2, 0.1)
      // Straps run up and over the shoulders.
      pen.beginPath()
      for (const side of [-1, 1]) {
        pen.moveTo(chest + side * 0.13, bibTop + 0.03)
        pen.lineTo(chest + side * 0.26, spec.neckY - 0.16)
      }
      paint(pen, null, line(DENIM), 0.07 + weight * 2)
      paint(pen, null, DENIM, 0.07)
      pen.beginPath()
      pen.roundRect(chest - 0.17, bibTop, 0.34, bibBottom - bibTop + 0.05, 0.035)
      paint(pen, DENIM, line(DENIM), weight)
      pen.beginPath()
      pen.roundRect(chest - 0.075, bibTop + 0.045, 0.15, 0.085, 0.02)
      paint(pen, null, shade(DENIM, 0.3), weight * 0.9)
      pen.beginPath()
      pen.moveTo(-1, bibBottom)
      pen.lineTo(1, bibBottom)
      paint(pen, null, line(DENIM), weight)
    })
    button(chest - 0.13, bibTop + 0.035, '#ffd36e')
    button(chest + 0.13, bibTop + 0.035, '#ffd36e')
  } else if (look.outfit === 'floaty') {
    drawRing(ink, spec, true)
  } else if (look.outfit === 'cape') {
    // The cape's collar and an acorn-brown clasp.
    pen.beginPath()
    pen.moveTo(neck.left - 0.03, spec.neckY - 0.06)
    pen.quadraticCurveTo(chest, spec.neckY + 0.06, neck.right + 0.03, spec.neckY - 0.06)
    paint(pen, null, line(LEAF), 0.07 + weight * 2)
    paint(pen, null, LEAF, 0.07)
    button(chest + 0.02, spec.neckY + 0.005, '#c98a45')
  }
}
