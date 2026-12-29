import type { CreatureLook } from '../game/creature.ts'
import { spanAt, traceBody, type BodySpec, type Ink } from './bodies.ts'
import { TAU, alpha, ellipse, mix, paint, shade, traceSmooth } from './shared.ts'
import { LIVE_BACKS, dyeOf, glow, printAlong, printOn, pulse, traceStar, type Dye } from './wardrobe.ts'

/**
 * Things worn on the back. Most hang behind the body in the layer that sways; straps and clasps
 * go on the front with the clothes; the rarest move by themselves and are drawn live.
 */
type Back = Exclude<CreatureLook['back'], 'none'>

export const BACK_CLASSICS: Record<Back, string> = {
  satchel: '#a9683a', backpack: '#4f9d8f', balloon: '#e2574c', kite: '#f28c38', cape: '#4d9f63', parasol: '#f6c15a',
  butterfly: '#f2a23a', dragonfly: '#7fe8d6', windup: '#e0b040', koi: '#f28c38', comet: '#8fe3ff',
}
const GOLD = '#ffd36e'
const line = (colour: string) => shade(colour, 0.55)
const backDye = (look: CreatureLook) => dyeOf(look, 'back', BACK_CLASSICS[look.back as Back])

/** Backwear with a still part behind the body. */
const BEHIND: ReadonlySet<CreatureLook['back']> = new Set(['backpack', 'balloon', 'kite', 'cape', 'parasol', 'butterfly', 'dragonfly'])
export const hasBackBehind = (look: CreatureLook) => BEHIND.has(look.back)
export const hasBackLive = (look: CreatureLook) => LIVE_BACKS.has(look.back)

/** Where things fasten on: the back of the shoulders. A snail carries its shell there, so they sit on that. */
function anchorOf(spec: BodySpec, body: CreatureLook['body']) {
  const shoulders = spanAt(spec, spec.shoulderY)
  return { x: body === 'snail' ? -0.56 : shoulders.left, y: spec.shoulderY, middle: (shoulders.left + shoulders.right) / 2 }
}

function drawWings({ pen, weight }: Ink, dye: Dye, middle: number, joinY: number, isDragonfly: boolean) {
  for (const side of [-1, 1]) {
    const reach = (acrossX: number, acrossY: number): [number, number] => [middle + side * acrossX, joinY + acrossY]
    if (isDragonfly) {
      // Two pairs of long glassy wings, veined like leaves.
      for (const [turn, long] of [[-0.5, 0.86], [0.12, 0.7]] as const) {
        pen.save()
        pen.translate(middle + side * 0.05, joinY)
        pen.rotate(side === 1 ? turn : Math.PI - turn)
        ellipse(pen, long / 2, 0, long / 2, 0.105)
        paint(pen, alpha(dye.main, dye.isMetal ? 0.9 : 0.8), dye.line, weight)
        pen.save()
        pen.clip()
        printOn(pen, dye, null, [0, -0.11, long, 0.22], 0.1)
        pen.restore()
        ellipse(pen, long * 0.58, -0.035 * side, long * 0.3, 0.035)
        paint(pen, alpha(dye.light(0.8), 0.6))
        pen.beginPath()
        pen.moveTo(0.04, 0)
        pen.lineTo(long - 0.05, 0)
        for (let vein = 1; vein <= 4; vein += 1) {
          pen.moveTo(long * vein * 0.2, -0.07)
          pen.lineTo(long * vein * 0.2 + 0.05, 0.07)
        }
        paint(pen, null, alpha(dye.shade(0.45), 0.7), weight * 0.8)
        ellipse(pen, long - 0.07, -0.03, 0.035, 0.022)
        paint(pen, dye.shade(0.45))
        pen.restore()
      }
      continue
    }
    const upper = [reach(0, 0.02), reach(0.2, -0.42), reach(0.62, -0.66), reach(0.9, -0.48), reach(0.82, -0.16), reach(0.45, 0.02)] as const
    const lower = [reach(0, 0), reach(0.5, 0.02), reach(0.74, 0.2), reach(0.6, 0.42), reach(0.3, 0.36), reach(0.08, 0.16)] as const
    for (const wing of [lower, upper]) {
      pen.beginPath()
      traceSmooth(pen, wing)
      paint(pen, dye.shade(0.5), dye.line, weight)
      // The colour sits inside a dark border, with paler cells and a row of dots.
      pen.save()
      pen.clip()
      const [centreX, centreY] = wing === upper ? reach(0.5, -0.33) : reach(0.42, 0.2)
      pen.translate(centreX, centreY)
      pen.scale(0.8, 0.8)
      pen.translate(-centreX, -centreY)
      pen.beginPath()
      traceSmooth(pen, wing)
      paint(pen, dye.main)
      if (dye.id === 'pink') {
        // Eye-spots, to startle anything hungry.
        for (const [ring, colour] of [[0.15, '#fff7e6'], [0.1, dye.shade(0.5)], [0.045, '#8fe3ff']] as const) {
          ellipse(pen, centreX + side * 0.08, centreY, ring, ring)
          paint(pen, colour)
        }
      } else if (dye.id === 'blue') {
        // Dark veins fanning out, and a pale flash near the body.
        pen.beginPath()
        for (const fan of [-0.5, -0.15, 0.2, 0.55]) {
          pen.moveTo(middle, joinY)
          pen.lineTo(centreX + side * 0.5, centreY + fan * 0.6)
        }
        paint(pen, null, dye.shade(0.5), weight * 1.6)
        ellipse(pen, centreX - side * 0.2, centreY + 0.05, 0.1, 0.07, side * -0.5)
        paint(pen, '#dff3ff')
      } else {
        ellipse(pen, centreX - side * 0.12, centreY + 0.04, 0.16, 0.1, side * -0.5)
        paint(pen, dye.soft)
      }
      pen.restore()
    }
    for (const [dotX, dotY] of [[0.78, -0.56], [0.9, -0.38], [0.86, -0.2], [0.68, 0.36]] as const) {
      ellipse(pen, ...reach(dotX, dotY), 0.022, 0.022)
      paint(pen, '#fff7e6')
    }
  }
}

/** The still part that hangs behind the body and sways with tails and shells. */
export function drawBackBehind(ink: Ink, spec: BodySpec, look: CreatureLook) {
  if (!hasBackBehind(look)) return
  const { pen, weight } = ink
  const dye = backDye(look)
  const anchor = anchorOf(spec, look.body)
  if (look.back === 'cape') {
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
    paint(pen, dye.main, dye.line, weight)
    printOn(pen, dye, leaf, [left - 0.35, spec.neckY - 0.1, right - left + 0.6, 0.2 - spec.neckY], 0.15)
    pen.save()
    leaf()
    pen.clip()
    pen.beginPath()
    for (const reach of [-0.5, -0.25, 0.25, 0.5]) {
      pen.moveTo((left + right) / 2, spec.neckY)
      pen.quadraticCurveTo((left + right) / 2 + reach, -0.25, (left + right) / 2 + reach * 1.7, 0.05)
    }
    paint(pen, null, dye.shade(0.25), weight)
    pen.restore()
    leaf()
    paint(pen, null, dye.line, weight)
  } else if (look.back === 'backpack') {
    const top = anchor.y - 0.2
    const tall = Math.max(spec.waistY + 0.08 - top, 0.36)
    // A bedroll on top, then the bag with a flap and a side pocket.
    pen.beginPath()
    pen.roundRect(anchor.x - 0.25, top - 0.1, 0.36, 0.13, 0.06)
    paint(pen, dye.trim('#f4c95d'), line('#f4c95d'), weight)
    ellipse(pen, anchor.x - 0.25 + 0.065, top - 0.035, 0.035, 0.04)
    paint(pen, null, line('#f4c95d'), weight * 0.9)
    pen.beginPath()
    pen.roundRect(anchor.x - 0.27, top, 0.42, tall, 0.1)
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    pen.clip()
    printOn(pen, dye, null, [anchor.x - 0.27, top, 0.42, tall], 0.12)
    pen.restore()
    pen.beginPath()
    pen.roundRect(anchor.x - 0.27, top, 0.42, tall * 0.42, [0.1, 0.1, 0.12, 0.12])
    paint(pen, dye.shade(0.16), dye.line, weight)
    pen.beginPath()
    pen.roundRect(anchor.x - 0.23, top + tall * 0.55, 0.2, tall * 0.34, 0.04)
    paint(pen, dye.soft, dye.line, weight)
    ellipse(pen, anchor.x - 0.13, top + tall * 0.42, 0.028, 0.028)
    paint(pen, dye.trim(GOLD), line(GOLD), weight * 0.8)
  } else if (look.back === 'balloon') {
    const balloonX = Math.max(anchor.x - 0.3, -0.78)
    pen.beginPath()
    pen.moveTo(anchor.x + 0.05, anchor.y + 0.08)
    pen.bezierCurveTo(anchor.x - 0.2, anchor.y - 0.1, balloonX + 0.12, -0.9, balloonX, -1.2)
    paint(pen, null, shade('#f7ecd6', 0.45), weight * 1.3)
    pen.beginPath()
    pen.moveTo(balloonX, -1.24)
    pen.lineTo(balloonX - 0.04, -1.17)
    pen.lineTo(balloonX + 0.04, -1.17)
    pen.closePath()
    paint(pen, dye.main, dye.line, weight)
    pen.beginPath()
    pen.moveTo(balloonX, -1.22)
    pen.bezierCurveTo(balloonX - 0.3, -1.36, balloonX - 0.27, -1.78, balloonX, -1.78)
    pen.bezierCurveTo(balloonX + 0.27, -1.78, balloonX + 0.3, -1.36, balloonX, -1.22)
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    pen.clip()
    printOn(pen, dye, null, [balloonX - 0.25, -1.8, 0.5, 0.6], 0.13)
    pen.restore()
    ellipse(pen, balloonX - 0.09, -1.62, 0.045, 0.085, 0.5)
    paint(pen, alpha(dye.light(0.8), 0.75))
  } else if (look.back === 'kite') {
    const kiteX = Math.max(anchor.x - 0.42, -0.74)
    const kiteY = -1.5
    pen.beginPath()
    pen.moveTo(anchor.x + 0.05, anchor.y + 0.08)
    pen.quadraticCurveTo(anchor.x - 0.1, -0.9, kiteX + 0.03, kiteY + 0.05)
    paint(pen, null, shade('#f7ecd6', 0.45), weight * 1.2)
    // A tail of bows.
    pen.beginPath()
    pen.moveTo(kiteX - 0.08, kiteY + 0.3)
    pen.bezierCurveTo(kiteX - 0.2, kiteY + 0.42, kiteX - 0.02, kiteY + 0.52, kiteX - 0.2, kiteY + 0.7)
    paint(pen, null, shade('#f7ecd6', 0.45), weight * 1.2)
    for (const [bowX, bowY, colour] of [[-0.13, 0.4, '#6fd0c0'], [-0.1, 0.54, GOLD], [-0.19, 0.68, '#f283b0']] as const) {
      for (const side of [-1, 1]) {
        pen.beginPath()
        pen.moveTo(kiteX + bowX, kiteY + bowY)
        pen.lineTo(kiteX + bowX + side * 0.07, kiteY + bowY - 0.035)
        pen.lineTo(kiteX + bowX + side * 0.07, kiteY + bowY + 0.035)
        pen.closePath()
        paint(pen, dye.trim(colour), line(colour), weight * 0.8)
      }
    }
    pen.save()
    pen.translate(kiteX, kiteY)
    pen.rotate(-0.3)
    const diamond = () => {
      pen.beginPath()
      pen.moveTo(0, -0.3)
      pen.lineTo(0.22, -0.06)
      pen.lineTo(0, 0.33)
      pen.lineTo(-0.22, -0.06)
      pen.closePath()
    }
    diamond()
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    diamond()
    pen.clip()
    if (!printOn(pen, dye, null, [-0.25, -0.32, 0.5, 0.68], 0.12, 0.6)) {
      pen.fillStyle = dye.soft
      pen.fillRect(0, -0.4, 0.3, 0.34)
      pen.fillRect(-0.3, -0.06, 0.3, 0.5)
    }
    pen.restore()
    pen.beginPath()
    pen.moveTo(0, -0.3)
    pen.lineTo(0, 0.33)
    pen.moveTo(-0.22, -0.06)
    pen.lineTo(0.22, -0.06)
    paint(pen, null, dye.line, weight)
    diamond()
    paint(pen, null, dye.line, weight)
    pen.restore()
  } else if (look.back === 'parasol') {
    // A paper parasol leaning back over the shoulder.
    const tipX = anchor.middle - 0.2
    const tipY = spec.hat.y - 0.34
    pen.beginPath()
    pen.moveTo(anchor.middle + 0.1, anchor.y + 0.1)
    pen.lineTo(tipX, tipY)
    paint(pen, null, '#4b3327', 0.035 + weight * 1.6)
    paint(pen, null, '#9a7148', 0.035)
    pen.save()
    pen.translate(tipX, tipY)
    pen.rotate(-0.42)
    const canopy = () => {
      pen.beginPath()
      pen.moveTo(-0.62, 0.2)
      pen.bezierCurveTo(-0.5, -0.24, 0.5, -0.24, 0.62, 0.2)
      for (let scallop = 0; scallop < 4; scallop += 1) pen.quadraticCurveTo(0.465 - scallop * 0.31, 0.11, 0.31 - scallop * 0.31, 0.2)
      pen.closePath()
    }
    canopy()
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    canopy()
    pen.clip()
    // Every other panel is paler; ribs run from the tip.
    for (const [from, to] of [[-0.62, -0.31], [0, 0.31]] as const) {
      pen.beginPath()
      pen.moveTo(0, -0.14)
      pen.quadraticCurveTo(from * 0.7, -0.08, from, 0.25)
      pen.lineTo(to, 0.25)
      pen.quadraticCurveTo(to * 0.7, -0.08, 0, -0.14)
      paint(pen, dye.pattern === 'stripes' ? (dye.accent as string) : dye.pattern ? alpha(dye.light(0.4), 0.5) : dye.soft)
    }
    if (dye.pattern !== 'stripes') printOn(pen, dye, null, [-0.65, -0.25, 1.3, 0.5], 0.15)
    pen.beginPath()
    for (const rib of [-0.31, 0, 0.31]) {
      pen.moveTo(0, -0.14)
      pen.quadraticCurveTo(rib * 0.7, -0.08, rib, 0.22)
    }
    paint(pen, null, dye.shade(0.4), weight)
    pen.restore()
    canopy()
    paint(pen, null, dye.line, weight)
    ellipse(pen, 0, -0.15, 0.035, 0.035)
    paint(pen, dye.trim('#d1495b'), line('#d1495b'), weight)
    pen.restore()
  } else {
    drawWings(ink, dye, anchor.middle, spec.shoulderY - 0.02, look.back === 'dragonfly')
  }
}

/** Straps, bags and clasps: what shows on the front. Part of the still picture, over the clothes. */
export function drawBackFront(ink: Ink, spec: BodySpec, look: CreatureLook) {
  if (look.back !== 'satchel' && look.back !== 'backpack' && look.back !== 'cape') return
  const { pen, weight } = ink
  const dye = backDye(look)
  const neck = spanAt(spec, spec.neckY)
  const inBody = (painter: () => void) => {
    pen.save()
    traceBody(pen, spec)
    pen.clip()
    painter()
    pen.restore()
  }
  if (look.back === 'cape') {
    // The cape's collar and an acorn-brown clasp.
    pen.beginPath()
    pen.moveTo(neck.left - 0.03, spec.neckY - 0.06)
    pen.quadraticCurveTo(spec.chestX, spec.neckY + 0.06, neck.right + 0.03, spec.neckY - 0.06)
    paint(pen, null, dye.line, 0.07 + weight * 2)
    paint(pen, null, dye.main, 0.07)
    ellipse(pen, spec.chestX + 0.02, spec.neckY + 0.005, 0.028, 0.028)
    paint(pen, dye.trim('#c98a45'), line('#c98a45'), weight * 0.7)
  } else if (look.back === 'backpack') {
    inBody(() => {
      pen.beginPath()
      for (const side of [-1, 1]) {
        pen.moveTo(spec.chestX + side * 0.2, spec.neckY - 0.14)
        pen.quadraticCurveTo(spec.chestX + side * 0.27, spec.neckY + 0.05, spec.chestX + side * 0.4, spec.waistY + 0.02)
      }
      paint(pen, null, dye.line, 0.05 + weight * 2)
      paint(pen, null, dye.shade(0.16), 0.05)
    })
  } else {
    // A strap from the front shoulder down to a bag on the back hip.
    const hip = spanAt(spec, spec.waistY)
    const bagX = hip.left + 0.04
    const bagY = spec.waistY - 0.02
    inBody(() => {
      pen.beginPath()
      pen.moveTo(neck.right - 0.01, spec.neckY - 0.1)
      pen.lineTo(bagX + 0.06, bagY - 0.05)
      paint(pen, null, dye.line, 0.045 + weight * 2)
      paint(pen, null, dye.shade(0.2), 0.045)
    })
    pen.beginPath()
    pen.roundRect(bagX - 0.14, bagY - 0.09, 0.28, 0.2, [0.03, 0.03, 0.07, 0.07])
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    pen.clip()
    printOn(pen, dye, null, [bagX - 0.14, bagY - 0.09, 0.28, 0.2], 0.09)
    pen.restore()
    pen.beginPath()
    pen.roundRect(bagX - 0.14, bagY - 0.09, 0.28, 0.11, [0.03, 0.03, 0.09, 0.09])
    paint(pen, dye.pattern ? alpha(dye.shade(0.5), 0.35) : dye.shade(0.18), dye.line, weight)
    pen.beginPath()
    pen.roundRect(bagX - 0.025, bagY - 0.01, 0.05, 0.055, 0.012)
    paint(pen, dye.trim(GOLD), line(GOLD), weight * 0.8)
  }
}

/** The moving back pieces: a turning key, a koi that swims in the air and a comet with its tail. */
export function drawBackLive(ink: Ink, spec: BodySpec, look: CreatureLook, time: number, isCalm: boolean) {
  if (!hasBackLive(look)) return
  const { pen, weight } = ink
  const dye = backDye(look)
  const clock = isCalm ? 0 : time
  const anchor = anchorOf(spec, look.body)
  if (look.back === 'windup') {
    // Seen from the side, the key's two loops grow and shrink as it turns.
    const keyY = anchor.y + 0.04
    const turn = Math.cos(clock * 1.7)
    const endX = anchor.x - 0.24
    pen.beginPath()
    pen.moveTo(anchor.x + 0.06, keyY)
    pen.lineTo(endX, keyY)
    paint(pen, null, dye.line, 0.055 + weight * 2)
    paint(pen, null, dye.shade(0.16), 0.055)
    // One big loop for a handle: seen from the side, it opens and narrows as it turns.
    ellipse(pen, endX - 0.03, keyY, 0.1, 0.035 + Math.abs(turn) * 0.17)
    paint(pen, null, dye.line, 0.055 + weight * 2)
    paint(pen, null, turn > 0 ? dye.main : dye.shade(0.12), 0.055)
    printAlong(pen, dye, 0.055)
    ellipse(pen, endX, keyY, 0.045, 0.045)
    paint(pen, dye.light(0.35), dye.line, weight)
    ellipse(pen, anchor.x + 0.03, keyY, 0.05, 0.065)
    paint(pen, dye.shade(0.3), dye.line, weight)
  } else if (look.back === 'koi') {
    // The koi swims a slow ring round its owner; the body hides it as it passes in front.
    const around = isCalm ? Math.PI * 0.8 : clock * 0.55
    const koiX = anchor.middle + Math.cos(around) * 0.8
    // Round the back it rises over the head, so it is only hidden for a moment as it passes in front.
    const koiY = spec.hat.y + 0.1 - Math.sin(around) * 0.24 + Math.sin(clock * 1.3) * 0.02
    const heading = -Math.sin(around) >= 0 ? 1 : -1
    const wag = Math.sin(clock * 5) * 0.3
    const isNight = !dye.isClassic
    const fins = isNight ? '#ffd36e' : dye.light(0.55)
    glow(pen, koiX, koiY, 0.3, isNight ? '#ffd36e' : dye.light(0.5), 0.22)
    pen.save()
    pen.translate(koiX, koiY)
    pen.scale(heading, 1)
    pen.rotate(Math.cos(around) * 0.25)
    pen.scale(1.25, 1.25)
    // Tail first, then the body, the patches and the fins.
    pen.save()
    pen.translate(-0.14, 0)
    pen.rotate(wag)
    pen.beginPath()
    pen.moveTo(0, 0)
    pen.quadraticCurveTo(-0.1, -0.03, -0.17, -0.11)
    pen.quadraticCurveTo(-0.12, 0, -0.17, 0.11)
    pen.quadraticCurveTo(-0.1, 0.03, 0, 0)
    paint(pen, alpha(fins, 0.9), dye.line, weight)
    pen.restore()
    const fish = () => {
      pen.beginPath()
      pen.moveTo(0.2, 0)
      pen.bezierCurveTo(0.14, -0.11, -0.08, -0.1, -0.17, 0)
      pen.bezierCurveTo(-0.08, 0.1, 0.14, 0.11, 0.2, 0)
    }
    fish()
    paint(pen, isNight ? dye.main : '#fff7e6', dye.line, weight)
    pen.save()
    fish()
    pen.clip()
    for (const [patchX, patchY, wide] of [[0.12, -0.05, 0.08], [-0.03, 0.02, 0.075], [-0.14, -0.03, 0.05]] as const) {
      ellipse(pen, patchX, patchY, wide, wide * 0.8)
      paint(pen, isNight ? '#ffd36e' : dye.main)
    }
    ellipse(pen, 0.03, -0.07, 0.03, 0.025)
    paint(pen, isNight ? '#fff7e6' : '#3b2a2a')
    pen.restore()
    pen.beginPath()
    pen.moveTo(0.03, 0.07)
    pen.quadraticCurveTo(-0.03, 0.16, -0.07, 0.1)
    paint(pen, alpha(fins, 0.9), dye.line, weight)
    ellipse(pen, 0.14, -0.015, 0.018, 0.018)
    paint(pen, isNight ? '#ffd36e' : '#2a1b3d')
    pen.restore()
  } else {
    // A comet keeps station behind one shoulder, its tail streaming up and back and shedding sparks.
    const headX = anchor.x - 0.2
    const headY = anchor.y - 0.38 + Math.sin(clock * 1.1) * 0.03
    const core = mix(dye.light(0.7), '#ffffff', 0.5)
    // A point `far` along the tail (0 at the head, 1 at the tip), `swing` to one side of its middle.
    const along = (far: number, swing = 0): [number, number] => {
      const wave = Math.sin(far * 5 - clock * 1.6) * 0.04 * far
      return [headX - far * 0.9 - swing * 0.05, headY - far * far * 0.5 + wave + swing * 0.13 * (0.25 + far)]
    }
    const isTwin = !dye.isClassic
    const tails: readonly (readonly [number, string, number, number])[] = isTwin ? [[0.5, dye.main, 0.7, -1.1], [0.5, '#f283b0', 0.6, 1.1], [0.25, core, 0.8, 0]] : [[1, dye.main, 0.55, 0], [0.45, core, 0.8, 0]]
    for (const [wide, colour, strength, lean] of tails) {
      const [endX, endY] = along(1, lean)
      const fade = pen.createLinearGradient(headX, headY, endX, endY)
      fade.addColorStop(0, alpha(colour, strength))
      fade.addColorStop(0.6, alpha(colour, strength * 0.5))
      fade.addColorStop(1, alpha(colour, 0))
      pen.beginPath()
      pen.moveTo(headX + 0.02, headY - 0.1 * wide)
      for (let step = 1; step <= 8; step += 1) pen.lineTo(...along(step / 8, lean * (step / 8) - wide))
      for (let step = 8; step >= 1; step -= 1) pen.lineTo(...along(step / 8, lean * (step / 8) + wide))
      pen.lineTo(headX + 0.02, headY + 0.1 * wide)
      pen.closePath()
      paint(pen, fade)
    }
    for (let spark = 0; spark < 9; spark += 1) {
      const far = (clock * 0.22 + spark / 9) % 1
      const [sparkX, sparkY] = along(far, Math.sin(spark * 2.4) * 1.5)
      traceStar(pen, sparkX, sparkY, (0.06 - far * 0.02) * pulse(clock + spark * 1.7, 2, 0.7), 4, 0.34, clock * 0.4 + spark)
      paint(pen, alpha(spark % 3 === 0 ? (isTwin ? '#ffb3d0' : GOLD) : core, Math.sin(Math.min(far * 1.15, 1) * Math.PI) * 0.95))
    }
    glow(pen, headX, headY, 0.36, dye.light(0.25), 0.7 * pulse(clock, 1.2, 0.8))
    ellipse(pen, headX, headY, 0.11, 0.11)
    paint(pen, core, dye.line, weight * 0.8)
    pen.beginPath()
    pen.arc(headX, headY, 0.06, TAU * 0.55, TAU * 0.8)
    paint(pen, null, '#ffffff', weight * 1.2)
  }
}
