import type { CreatureLook } from '../game/creature.ts'
import { spanAt, traceBody, type BodySpec, type Ink } from './bodies.ts'
import { alpha, ellipse, mix, paint, shade, smoothStep } from './shared.ts'
import { LIVE_OUTFITS, dyeOf, printAlong, printOn, pulse, traceStar, type Box, type Dye } from './wardrobe.ts'

/**
 * Clothes fit every body because they are cut from the body itself: coats, jumpers and overalls are
 * painted inside the body's outline, and scarves, rings, robes and skirts are as wide as the body is
 * at that height.
 */
type Outfit = Exclude<CreatureLook['outfit'], 'none'>

export const OUTFIT_CLASSICS: Record<Outfit, string> = {
  scarf: '#e4572e', bowtie: '#27547a', apron: '#7fb7a3', raincoat: '#ffc526', pyjamas: '#9db7e8', jumper: '#d1495b', floaty: '#ff8a7a',
  holiday: '#f2734f', overalls: '#4b74ad', waistcoat: '#8a3f4f', tutu: '#f59bbd', sailor: '#2f4f8f', poncho: '#d98c4a', diver: '#5f7f9e',
  armour: '#b9c7d1', aurora: '#6ff2c8', starcoat: '#3b2a6e',
}
const CREAM = '#f7ecd6'
const GOLD = '#ffd36e'
const line = (colour: string) => shade(colour, 0.55)
const outfitDye = (look: CreatureLook) => dyeOf(look, 'outfit', OUTFIT_CLASSICS[look.outfit as Outfit])

/** The night-dark cloth of the northern lights robe. Black and white dye the cloth; any other dye colours the lights. */
const robeCloth = (dye: Dye) => (dye.isClassic ? '#1d2a4d' : '#3f2247')
/** Its lights: green, blue and violet, or the pinks and golds of dawn. */
const robeLights = (dye: Dye) => (dye.isClassic ? ['#6ff2c8', '#7fb6ff', '#d59bff'] : ['#ffb3a0', '#ffd98a', '#f59bd0'])

/** The colour of the arms, for clothes with sleeves. */
export function sleeveOf(look: CreatureLook): string | null {
  if (look.outfit === 'none') return null
  const dye = outfitDye(look)
  switch (look.outfit) {
    case 'raincoat': case 'jumper': case 'pyjamas': case 'holiday': case 'diver': case 'starcoat': return dye.main
    case 'sailor': return dye.trim('#f6f1e4')
    case 'aurora': return robeCloth(dye)
    default: return null
  }
}

/** One half of the swim ring: the far half goes behind the body, the near half in front. */
function drawRing({ pen, weight }: Ink, spec: BodySpec, dye: Dye, isFront: boolean) {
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
  paint(pen, null, dye.line, 0.15 + weight * 2)
  arc(from, from + Math.PI)
  if (dye.pattern && dye.pattern !== 'stripes') {
    // Spotted and tortoiseshell rings are one colour, flecked all the way round.
    paint(pen, null, dye.main, 0.15)
    printAlong(pen, dye, 0.1)
    pen.lineCap = 'round'
    return
  }
  paint(pen, null, dye.accent ?? dye.trim('#fff3df'), 0.15)
  for (let band = 0; band < 3; band += 1) {
    arc(from + (band * 2 + 0.5) * (Math.PI / 6), from + (band * 2 + 1.5) * (Math.PI / 6))
    paint(pen, null, dye.main, 0.15)
  }
  pen.lineCap = 'round'
}

/** The widest the body gets between its neck and its waist: what a can or a robe must fit round. */
function torsoOf(spec: BodySpec) {
  const spans = [spec.neckY, (spec.neckY + spec.waistY) / 2, spec.waistY, spec.waistY / 2].map((height) => spanAt(spec, height))
  return { left: Math.min(...spans.map((span) => span.left)), right: Math.max(...spans.map((span) => span.right)) }
}

/** A robe or long coat: from the neck it widens past the body and hangs to the floor. */
function traceRobe(pen: CanvasRenderingContext2D, spec: BodySpec, flare: number) {
  const neck = spanAt(spec, spec.neckY)
  const torso = torsoOf(spec)
  const top = spec.neckY - 0.07
  pen.beginPath()
  pen.moveTo(neck.left - 0.03, top)
  pen.lineTo(neck.right + 0.03, top)
  pen.bezierCurveTo(torso.right + 0.04, top + 0.12, torso.right + flare, -0.2, torso.right + flare + 0.03, -0.01)
  // A hem in three soft folds.
  const wide = torso.right - torso.left + flare * 2 + 0.06
  for (let fold = 1; fold <= 3; fold += 1) pen.quadraticCurveTo(torso.right + flare + 0.03 - wide * ((fold - 0.5) / 3), 0.05, torso.right + flare + 0.03 - wide * (fold / 3), -0.01)
  pen.bezierCurveTo(torso.left - flare, -0.2, torso.left - 0.04, top + 0.12, neck.left - 0.03, top)
  pen.closePath()
}

/** The tin can of the armour, a little wider than the body. */
function canOf(spec: BodySpec) {
  const torso = torsoOf(spec)
  return { left: torso.left - 0.05, right: torso.right + 0.05, top: spec.neckY + 0.02, bottom: -0.07 }
}
function traceCan(pen: CanvasRenderingContext2D, spec: BodySpec) {
  const { left, right, top, bottom } = canOf(spec)
  const middle = (left + right) / 2
  pen.beginPath()
  pen.moveTo(left, top)
  pen.quadraticCurveTo(middle, top + 0.07, right, top)
  pen.lineTo(right, bottom)
  pen.quadraticCurveTo(middle, bottom + 0.08, left, bottom)
  pen.closePath()
}

/** A ring of petals round the waist; the far half is drawn before the body, the near half after. */
function drawPetals({ pen, weight }: Ink, spec: BodySpec, dye: Dye, isFront: boolean) {
  const span = spanAt(spec, spec.waistY)
  const middle = (span.left + span.right) / 2
  const reach = (span.right - span.left) / 2
  const count = isFront ? 6 : 5
  for (let petal = 0; petal < count; petal += 1) {
    const across = (petal / (count - 1)) * 2 - 1
    pen.save()
    pen.translate(middle + across * reach * (isFront ? 0.86 : 1.02), spec.waistY - (isFront ? 0 : 0.035))
    pen.rotate(-across * (isFront ? 0.95 : 1.15))
    ellipse(pen, 0, 0.1, 0.085, isFront ? 0.14 : 0.16)
    paint(pen, isFront ? (petal % 2 === 0 ? dye.main : dye.soft) : dye.shade(0.2), dye.line, weight)
    if (isFront) {
      pen.beginPath()
      pen.moveTo(0, 0.04)
      pen.lineTo(0, 0.17)
      paint(pen, null, dye.shade(0.18), weight * 0.8)
    }
    pen.restore()
  }
}

/** What goes behind the body: the far half of a ring or a skirt. */
export function drawOutfitBack(ink: Ink, spec: BodySpec, look: CreatureLook) {
  if (look.outfit === 'floaty') drawRing(ink, spec, outfitDye(look), false)
  else if (look.outfit === 'tutu') drawPetals(ink, spec, outfitDye(look), false)
}

export function drawOutfitFront(ink: Ink, spec: BodySpec, look: CreatureLook) {
  if (look.outfit === 'none') return
  const { pen, weight } = ink
  const dye = outfitDye(look)
  const neck = spanAt(spec, spec.neckY)
  const chest = spec.chestX
  /** Roughly the clothed part of the body, for patterns to cover. */
  const cloth: Box = [chest - 0.7, spec.neckY - 0.03, 1.4, 0.1 - spec.neckY]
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
  /** The bare strip at the bottom of a coat, where the legs begin. */
  const hem = (trim: string) => {
    pen.fillStyle = trim
    pen.fillRect(-1, -0.085, 2, 0.045)
    pen.fillStyle = ink.palette.dark
    pen.fillRect(-1, -0.04, 2, 0.1)
  }
  /** Two soft flaps at the neck. */
  const collar = (fill: string, reach: number) => {
    for (const side of [-1, 1]) {
      pen.beginPath()
      pen.moveTo(chest, spec.neckY - 0.04)
      pen.lineTo(chest + side * reach, spec.neckY - 0.05)
      pen.quadraticCurveTo(chest + side * reach * 0.8, spec.neckY + 0.07, chest + side * 0.01, spec.neckY + 0.08)
      pen.closePath()
      paint(pen, fill, dye.line, weight)
    }
  }

  if (look.outfit === 'scarf') {
    const stripe = dye.accent ?? dye.trim('#ffe9c4')
    const isWoven = dye.pattern !== null && dye.pattern !== 'stripes'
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
    paint(pen, dye.main, dye.line, weight)
    if (isWoven) {
      printOn(pen, dye, () => {
        pen.beginPath()
        pen.rect(knotX - 0.065 + weight / 2, spec.neckY, 0.13 - weight, 0.27 - weight / 2)
      }, [chest - 0.7, spec.neckY - 0.12, 1.4, 0.45], 0.085)
    } else {
      pen.fillStyle = stripe
      pen.fillRect(knotX - 0.065 + weight / 2, spec.neckY + 0.17, 0.13 - weight, 0.04)
    }
    band()
    paint(pen, dye.main, dye.line, weight)
    if (isWoven) printOn(pen, dye, band, [chest - 0.7, spec.neckY - 0.12, 1.4, 0.45], 0.085)
    else {
      pen.save()
      band()
      pen.clip()
      pen.fillStyle = stripe
      for (let bar = -5; bar <= 5; bar += 1) pen.fillRect(chest + bar * 0.15 - 0.03, spec.neckY - 0.1, 0.055, 0.3)
      pen.restore()
    }
    band()
    paint(pen, null, dye.line, weight)
  } else if (look.outfit === 'bowtie') {
    const knot = dye.trim(GOLD)
    const tieY = spec.neckY + 0.03
    for (const side of [-1, 1]) {
      pen.beginPath()
      pen.moveTo(chest, tieY)
      pen.lineTo(chest + side * 0.16, tieY - 0.085)
      pen.quadraticCurveTo(chest + side * 0.19, tieY, chest + side * 0.16, tieY + 0.085)
      pen.closePath()
      paint(pen, dye.main, dye.line, weight)
      pen.save()
      pen.clip()
      const isPrinted = printOn(pen, dye, null, [chest - 0.2, tieY - 0.1, 0.4, 0.2], 0.065, 0.6)
      pen.restore()
      if (isPrinted) continue
      ellipse(pen, chest + side * 0.115, tieY, 0.02, 0.02)
      paint(pen, knot)
    }
    ellipse(pen, chest, tieY, 0.045, 0.05)
    paint(pen, knot, dye.isClassic ? line('#c9952e') : dye.line, weight)
  } else if (look.outfit === 'apron') {
    const bibTop = spec.neckY + 0.04
    const tie = dye.trim(CREAM)
    inBody(() => {
      // A strap round the neck, a bib, and a skirt gathered at the waist.
      pen.beginPath()
      for (const side of [-1, 1]) {
        pen.moveTo(chest + side * 0.1, bibTop + 0.02)
        pen.lineTo(chest + side * 0.22, spec.neckY - 0.14)
      }
      paint(pen, null, line(tie), 0.04 + weight * 2)
      paint(pen, null, tie, 0.04)
      pen.beginPath()
      pen.moveTo(chest - 0.17, bibTop)
      pen.lineTo(chest + 0.17, bibTop)
      pen.lineTo(chest + 0.2, spec.waistY)
      pen.quadraticCurveTo(chest + 0.36, spec.waistY + 0.02, chest + 0.34, -0.05)
      pen.quadraticCurveTo(chest, 0.01, chest - 0.34, -0.05)
      pen.quadraticCurveTo(chest - 0.36, spec.waistY + 0.02, chest - 0.2, spec.waistY)
      pen.closePath()
      paint(pen, dye.main, dye.line, weight)
      pen.save()
      pen.clip()
      printOn(pen, dye, null, cloth, 0.1)
      pen.restore()
      pen.beginPath()
      pen.moveTo(-1, spec.waistY)
      pen.lineTo(1, spec.waistY)
      paint(pen, null, line(tie), 0.035 + weight * 2)
      paint(pen, null, tie, 0.035)
      pen.beginPath()
      pen.roundRect(chest - 0.07, spec.waistY + 0.045, 0.16, 0.085, [0.01, 0.01, 0.04, 0.04])
      paint(pen, dye.soft, dye.line, weight * 0.9)
    })
  } else if (look.outfit === 'raincoat') {
    inBody(() => {
      pen.fillStyle = dye.main
      pen.fillRect(-1, spec.neckY - 0.03, 2, 1)
      printOn(pen, dye, null, cloth, 0.13)
      hem(dye.isClassic ? '#e08a1e' : dye.shade(0.25))
      pen.beginPath()
      pen.moveTo(chest, spec.neckY)
      pen.lineTo(chest, -0.085)
      paint(pen, null, dye.line, weight)
      collar(dye.isClassic ? '#ffdc6b' : dye.soft, 0.2)
    })
    button(chest + 0.045, spec.neckY + 0.15, dye.trim('#7a4b2a'))
    if (spec.neckY < -0.36) button(chest + 0.045, spec.neckY + 0.27, dye.trim('#7a4b2a'))
  } else if (look.outfit === 'pyjamas') {
    inBody(() => {
      pen.fillStyle = dye.main
      pen.fillRect(-1, spec.neckY - 0.03, 2, 1)
      if (dye.pattern === null || dye.pattern === 'stripes') {
        // Stripes down the cloth: fine for plain colours, broad for the stripy styles.
        pen.beginPath()
        for (let stripe = -7; stripe <= 7; stripe += 1) {
          pen.moveTo(chest + stripe * 0.085 + 0.04, spec.neckY - 0.05)
          pen.lineTo(chest + stripe * 0.085 + 0.04, 0.05)
        }
        paint(pen, null, dye.accent ?? dye.soft, dye.accent ? 0.042 : 0.026)
      } else printOn(pen, dye, null, cloth, 0.115)
      hem(dye.shade(0.2))
      pen.beginPath()
      pen.moveTo(chest, spec.neckY)
      pen.lineTo(chest, -0.085)
      paint(pen, null, dye.line, weight)
      collar(dye.accent ?? dye.soft, 0.15)
      // A pocket for a biscuit.
      pen.beginPath()
      pen.roundRect(chest - 0.2, spec.neckY + 0.15, 0.11, 0.09, [0.01, 0.01, 0.03, 0.03])
      paint(pen, dye.accent ?? dye.soft, dye.line, weight * 0.9)
    })
    for (let row = 0; spec.neckY + 0.14 + row * 0.11 < -0.1; row += 1) button(chest + 0.04, spec.neckY + 0.14 + row * 0.11, dye.trim(CREAM))
  } else if (look.outfit === 'jumper') {
    const stripes = [dye.accent ?? dye.trim(CREAM), dye.main]
    inBody(() => {
      const top = spec.neckY - 0.03
      if (dye.pattern === null || dye.pattern === 'stripes') {
        for (let stripe = 0; top + stripe * 0.075 < 0; stripe += 1) {
          pen.fillStyle = stripes[stripe % 2] as string
          pen.fillRect(-1, top + stripe * 0.075, 2, 0.08)
        }
      } else {
        // Knitted-in checks or leaves, with rows of purl stitches so it still looks like wool.
        pen.fillStyle = dye.main
        pen.fillRect(-1, top, 2, 1)
        printOn(pen, dye, null, cloth, 0.16)
        pen.setLineDash([0.012, 0.028])
        pen.beginPath()
        for (let row = 0; top + row * 0.05 < 0; row += 1) {
          pen.moveTo(-1, top + row * 0.05)
          pen.lineTo(1, top + row * 0.05)
        }
        paint(pen, null, alpha(dye.shade(0.5), 0.3), weight)
        pen.setLineDash([])
      }
      hem(dye.shade(0.2))
      // A rolled collar.
      pen.beginPath()
      pen.moveTo(neck.left - 0.05, spec.neckY - 0.04)
      pen.quadraticCurveTo(chest, spec.neckY + 0.04, neck.right + 0.05, spec.neckY - 0.04)
      paint(pen, null, dye.line, 0.075 + weight * 2)
      paint(pen, null, dye.main, 0.075)
    })
  } else if (look.outfit === 'holiday') {
    inBody(() => {
      pen.fillStyle = dye.main
      pen.fillRect(-1, spec.neckY - 0.03, 2, 1)
      // A print of leaves and blossoms, or the style's own print, writ large.
      for (let motif = 0; motif < (printOn(pen, dye, null, cloth, 0.15, 0.2) ? 0 : 16); motif += 1) {
        const motifX = chest - 0.5 + (motif % 4) * 0.27 + (Math.floor(motif / 4) % 2) * 0.13
        const motifY = spec.neckY + 0.06 + Math.floor(motif / 4) * ((-0.14 - spec.neckY) / 3) + (motif % 2) * 0.03
        if (motif % 2 === 0) {
          ellipse(pen, motifX, motifY, 0.06, 0.024, motif * 1.3)
          paint(pen, dye.trim('#2f9fb3'))
        } else {
          for (let petal = 0; petal < 5; petal += 1) {
            ellipse(pen, motifX + Math.cos(petal * 1.257) * 0.026, motifY + Math.sin(petal * 1.257) * 0.026, 0.02, 0.02)
            paint(pen, dye.trim('#fff3c4'))
          }
          ellipse(pen, motifX, motifY, 0.013, 0.013)
          paint(pen, dye.trim('#f6cb3c'))
        }
      }
      hem(dye.shade(0.2))
      pen.beginPath()
      pen.moveTo(chest, spec.neckY)
      pen.lineTo(chest, -0.085)
      paint(pen, null, dye.line, weight)
      collar(dye.pattern ? dye.light(0.25) : dye.soft, 0.19)
    })
    button(chest + 0.04, spec.neckY + 0.16, dye.trim(CREAM))
  } else if (look.outfit === 'overalls') {
    const bibTop = spec.neckY + 0.045
    const bibBottom = Math.max(spec.waistY - 0.02, bibTop + 0.1)
    inBody(() => {
      pen.fillStyle = dye.main
      pen.fillRect(-1, bibBottom, 2, 1)
      // Ticking stripes run up and down the legs and the bib.
      printOn(pen, dye, null, [chest - 0.7, bibBottom, 1.4, 0.3 - bibBottom], 0.07, Math.PI / 2)
      pen.fillStyle = ink.palette.dark
      pen.fillRect(-1, -0.04, 2, 0.1)
      // Straps run up and over the shoulders.
      pen.beginPath()
      for (const side of [-1, 1]) {
        pen.moveTo(chest + side * 0.13, bibTop + 0.03)
        pen.lineTo(chest + side * 0.26, spec.neckY - 0.16)
      }
      paint(pen, null, dye.line, 0.07 + weight * 2)
      paint(pen, null, dye.main, 0.07)
      pen.beginPath()
      pen.roundRect(chest - 0.17, bibTop, 0.34, bibBottom - bibTop + 0.05, 0.035)
      paint(pen, dye.main, dye.line, weight)
      pen.save()
      pen.clip()
      printOn(pen, dye, null, [chest - 0.2, bibTop, 0.4, 0.4], 0.07, Math.PI / 2)
      pen.restore()
      pen.beginPath()
      pen.roundRect(chest - 0.075, bibTop + 0.045, 0.15, 0.085, 0.02)
      paint(pen, null, dye.shade(0.3), weight * 0.9)
      pen.beginPath()
      pen.moveTo(-1, bibBottom)
      pen.lineTo(1, bibBottom)
      paint(pen, null, dye.line, weight)
    })
    button(chest - 0.13, bibTop + 0.035, dye.trim(GOLD))
    button(chest + 0.13, bibTop + 0.035, dye.trim(GOLD))
  } else if (look.outfit === 'floaty') {
    drawRing(ink, spec, dye, true)
  } else if (look.outfit === 'waistcoat') {
    const top = spec.neckY - 0.06
    const bottom = Math.min(spec.waistY + 0.08, -0.08)
    inBody(() => {
      // Two panels that meet below a deep V, with points at the bottom.
      for (const side of [-1, 1]) {
        pen.beginPath()
        pen.moveTo(chest + side * 0.2, top)
        pen.lineTo(chest + side * 0.012, top + 0.19)
        pen.lineTo(chest + side * 0.012, bottom)
        pen.lineTo(chest + side * 0.13, bottom + 0.06)
        pen.lineTo(chest + side * 0.3, bottom)
        pen.lineTo(chest + side, bottom)
        pen.lineTo(chest + side, top)
        pen.closePath()
        paint(pen, dye.main, dye.line, weight)
        pen.save()
        pen.clip()
        printOn(pen, dye, null, cloth, 0.12, 0.35 * side)
        pen.restore()
        pen.beginPath()
        pen.moveTo(chest + side * 0.2, top)
        pen.lineTo(chest + side * 0.012, top + 0.19)
        paint(pen, null, dye.pattern ? dye.shade(0.3) : dye.soft, 0.03)
      }
      // A watch chain.
      pen.beginPath()
      pen.moveTo(chest + 0.02, top + 0.26)
      pen.quadraticCurveTo(chest + 0.1, top + 0.34, chest + 0.2, top + 0.25)
      paint(pen, null, dye.trim(GOLD), weight * 1.6)
    })
    for (let row = 0; top + 0.24 + row * 0.085 < bottom + 0.01; row += 1) button(chest - 0.03, top + 0.24 + row * 0.085, dye.trim(GOLD))
  } else if (look.outfit === 'tutu') {
    const waist = spanAt(spec, spec.waistY)
    drawPetals(ink, spec, dye, true)
    // Green sepals hold the petals at the waist.
    inBody(() => {
      pen.beginPath()
      pen.moveTo(-1, spec.waistY - 0.015)
      pen.lineTo(1, spec.waistY - 0.015)
      paint(pen, null, '#3f7a48', 0.06 + weight * 2)
      paint(pen, null, '#7cc470', 0.06)
    })
    ellipse(pen, (waist.left + waist.right) / 2 + 0.05, spec.waistY - 0.015, 0.035, 0.035)
    paint(pen, dye.soft, dye.line, weight * 0.8)
  } else if (look.outfit === 'sailor') {
    const cloth = dye.trim('#f6f1e4')
    inBody(() => {
      pen.fillStyle = cloth
      pen.fillRect(-1, spec.neckY - 0.03, 2, 1)
      pen.fillStyle = dye.main
      pen.fillRect(-1, -0.15, 2, 0.022)
      hem(dye.main)
      // A deep collar with a pale stripe, tied with a knot at the point.
      const flap = () => {
        pen.beginPath()
        pen.moveTo(neck.left - 0.02, spec.neckY - 0.08)
        pen.lineTo(chest, spec.neckY + 0.15)
        pen.lineTo(neck.right + 0.02, spec.neckY - 0.08)
      }
      flap()
      paint(pen, null, dye.line, 0.12 + weight * 2)
      paint(pen, null, dye.main, 0.12)
      flap()
      paint(pen, null, cloth, 0.018)
    })
    const knot = dye.trim('#e2574c')
    for (const side of [-1, 1]) {
      pen.beginPath()
      pen.moveTo(chest, spec.neckY + 0.16)
      pen.lineTo(chest + side * 0.07, spec.neckY + 0.29)
      pen.lineTo(chest + side * 0.005, spec.neckY + 0.27)
      pen.closePath()
      paint(pen, knot, line(knot), weight)
    }
    ellipse(pen, chest, spec.neckY + 0.165, 0.04, 0.035)
    paint(pen, knot, line(knot), weight)
  } else if (look.outfit === 'poncho') {
    const torso = torsoOf(spec)
    const low = Math.min(spec.waistY + 0.03, -0.12)
    const drape = () => {
      pen.beginPath()
      pen.moveTo(neck.left - 0.02, spec.neckY - 0.08)
      pen.quadraticCurveTo(chest, spec.neckY - 0.01, neck.right + 0.02, spec.neckY - 0.08)
      pen.quadraticCurveTo(torso.right + 0.1, spec.neckY + 0.02, torso.right + 0.16, low - 0.02)
      pen.lineTo(chest, low + 0.13)
      pen.lineTo(torso.left - 0.16, low - 0.02)
      pen.quadraticCurveTo(torso.left - 0.1, spec.neckY + 0.02, neck.left - 0.02, spec.neckY - 0.08)
      pen.closePath()
    }
    // A fringe along the two bottom edges.
    pen.beginPath()
    for (let tassel = 0; tassel <= 12; tassel += 1) {
      const along = tassel / 12
      const edgeX = torso.left - 0.14 + along * (torso.right - torso.left + 0.28)
      const edgeY = low - 0.01 + (1 - Math.abs(edgeX - chest) / (torso.right + 0.16 - chest)) * 0.13
      pen.moveTo(edgeX, edgeY - 0.02)
      pen.lineTo(edgeX, edgeY + 0.05)
    }
    paint(pen, null, dye.line, weight * 2.4)
    paint(pen, null, dye.trim(CREAM), weight * 1.2)
    drape()
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    drape()
    pen.clip()
    const isWoven = printOn(pen, dye, null, cloth, 0.14)
    // Patches of whatever cloth was to hand, each stitched on.
    const patches = [[-0.3, 0.07, 0.2, '#5f97bd'], [-0.07, 0.2, -0.15, '#d1495b'], [0.17, 0.06, 0.3, '#6cc070'], [0.34, 0.2, -0.25, '#f4c95d'], [-0.4, 0.26, 0.1, '#8f62cf'], [0.1, 0.33, 0.12, '#5f97bd']] as const
    for (const [patchX, patchY, turn, colour] of isWoven ? patches.slice(0, 3) : patches) {
      pen.save()
      pen.translate(chest + patchX, spec.neckY + patchY)
      pen.rotate(turn)
      pen.beginPath()
      pen.rect(-0.085, -0.065, 0.17, 0.13)
      paint(pen, dye.trim(colour), dye.shade(0.3), weight * 0.8)
      pen.setLineDash([0.02, 0.02])
      pen.beginPath()
      pen.rect(-0.065, -0.045, 0.13, 0.09)
      paint(pen, null, '#fff7e6cc', weight * 0.8)
      pen.setLineDash([])
      pen.restore()
    }
    pen.restore()
    drape()
    paint(pen, null, dye.line, weight)
    pen.beginPath()
    pen.moveTo(neck.left - 0.02, spec.neckY - 0.075)
    pen.quadraticCurveTo(chest, spec.neckY, neck.right + 0.02, spec.neckY - 0.075)
    paint(pen, null, dye.line, 0.05 + weight * 2)
    paint(pen, null, dye.soft, 0.05)
  } else if (look.outfit === 'diver') {
    const brass = dye.isMetal ? '#8fb7a8' : '#e0b040'
    inBody(() => {
      pen.fillStyle = dye.main
      pen.fillRect(-1, spec.neckY - 0.03, 2, 1)
      pen.fillStyle = dye.shade(0.16)
      pen.fillRect(-1, -0.2, 2, 0.3)
      if (dye.isMetal) {
        // The copper suit is made of beaten plates, riveted where they overlap.
        printOn(pen, dye, null, cloth, 0.1)
        for (let plate = 1; spec.neckY + plate * 0.13 < -0.25; plate += 1) {
          pen.beginPath()
          pen.moveTo(-1, spec.neckY + plate * 0.13)
          pen.lineTo(1, spec.neckY + plate * 0.13)
          paint(pen, null, dye.shade(0.4), weight)
          for (let rivet = -5; rivet <= 5; rivet += 1) {
            ellipse(pen, chest + rivet * 0.11, spec.neckY + plate * 0.13 + 0.03, 0.012, 0.012)
            paint(pen, dye.light(0.5))
          }
        }
      }
      hem(dye.shade(0.34))
      // Seams, and a belt hung with lead weights.
      pen.beginPath()
      pen.moveTo(chest, spec.neckY + 0.1)
      pen.lineTo(chest, -0.2)
      paint(pen, null, dye.shade(0.3), weight)
      pen.fillStyle = shade('#7a4b2a', 0.1)
      pen.fillRect(-1, -0.235, 2, 0.045)
      for (let lead = -3; lead <= 3; lead += 1) {
        pen.beginPath()
        pen.roundRect(chest + lead * 0.13 - 0.04, -0.25, 0.08, 0.075, 0.015)
        paint(pen, '#8d99a6', '#4a5260', weight * 0.8)
      }
    })
    // A brass collar bolted on at the shoulders, with a dial on the chest.
    ellipse(pen, (neck.left + neck.right) / 2, spec.neckY - 0.005, (neck.right - neck.left) / 2 + 0.07, 0.085)
    paint(pen, brass, line(brass), weight)
    ellipse(pen, (neck.left + neck.right) / 2, spec.neckY - 0.03, (neck.right - neck.left) / 2 + 0.02, 0.045)
    paint(pen, null, shade(brass, 0.3), weight)
    for (const along of [-0.8, -0.3, 0.3, 0.8]) button((neck.left + neck.right) / 2 + along * ((neck.right - neck.left) / 2 + 0.04), spec.neckY + 0.03 - Math.abs(along) * 0.035, shade(brass, 0.12))
    ellipse(pen, chest + 0.02, spec.neckY + 0.19, 0.06, 0.06)
    paint(pen, '#f7f3ea', line(brass), weight * 1.4)
    pen.beginPath()
    pen.moveTo(chest + 0.02, spec.neckY + 0.19)
    pen.lineTo(chest + 0.05, spec.neckY + 0.16)
    paint(pen, null, '#d1344b', weight * 1.2)
  } else if (look.outfit === 'armour') {
    const { left, right, top, bottom } = canOf(spec)
    const label = dye.trim('#f7ecd6')
    traceCan(pen, spec)
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    traceCan(pen, spec)
    pen.clip()
    // Tin shines down one side and darkens down the other.
    if (!printOn(pen, dye, null, [left, top - 0.1, right - left, 0.2 - top], 0.1)) {
      pen.fillStyle = alpha(dye.light(0.7), 0.55)
      pen.fillRect(left + (right - left) * 0.16, -1, (right - left) * 0.1, 1.2)
      pen.fillStyle = alpha(dye.shade(0.4), 0.3)
      pen.fillRect(left + (right - left) * 0.72, -1, right - left, 1.2)
    }
    // A paper label with a pea pod on it.
    const labelTop = top + (bottom - top) * 0.34
    const labelTall = (bottom - top) * 0.42
    pen.fillStyle = label
    pen.fillRect(left, labelTop, right - left, labelTall)
    pen.fillStyle = dye.isClassic ? '#d1495b' : '#2f6f9f'
    pen.fillRect(left, labelTop, right - left, labelTall * 0.14)
    pen.fillRect(left, labelTop + labelTall * 0.86, right - left, labelTall * 0.14)
    if (dye.isClassic) {
      ellipse(pen, spec.chestX, labelTop + labelTall / 2, 0.1, labelTall * 0.2, -0.25)
      paint(pen, '#7cc470', '#3f7a48', weight * 0.8)
      for (const pea of [-0.05, 0, 0.05]) {
        ellipse(pen, spec.chestX + pea, labelTop + labelTall / 2 - pea * 0.25, 0.02, 0.02)
        paint(pen, '#b8e39a')
      }
    } else {
      // The copper can held sardines.
      const fishY = labelTop + labelTall / 2
      pen.beginPath()
      pen.moveTo(spec.chestX - 0.07, fishY)
      pen.lineTo(spec.chestX - 0.13, fishY - 0.04)
      pen.lineTo(spec.chestX - 0.13, fishY + 0.04)
      pen.closePath()
      paint(pen, '#5f97bd', '#2f4f6f', weight * 0.8)
      ellipse(pen, spec.chestX + 0.01, fishY, 0.09, labelTall * 0.17)
      paint(pen, '#8fc3e0', '#2f4f6f', weight * 0.8)
      ellipse(pen, spec.chestX + 0.06, fishY - 0.008, 0.012, 0.012)
      paint(pen, '#2a1b3d')
    }
    // Ridges pressed into the tin.
    pen.beginPath()
    for (const ridge of [0.12, 0.22, 0.86, 0.94]) {
      const ridgeY = top + (bottom - top) * ridge
      pen.moveTo(left, ridgeY)
      pen.quadraticCurveTo((left + right) / 2, ridgeY + 0.07, right, ridgeY)
    }
    paint(pen, null, dye.shade(0.3), weight)
    pen.restore()
    traceCan(pen, spec)
    paint(pen, null, dye.line, weight)
    // The rim, and a ring-pull standing up at the front.
    pen.beginPath()
    pen.moveTo(left, top)
    pen.quadraticCurveTo((left + right) / 2, top + 0.07, right, top)
    paint(pen, null, dye.line, 0.045 + weight * 2)
    paint(pen, null, dye.light(0.4), 0.045)
    ellipse(pen, right - 0.1, top + 0.005, 0.045, 0.04)
    paint(pen, null, dye.line, 0.022 + weight * 2)
    paint(pen, null, dye.light(0.3), 0.022)
  } else if (look.outfit === 'aurora') {
    const cloth = robeCloth(dye)
    traceRobe(pen, spec, 0.13)
    const night = pen.createLinearGradient(0, spec.neckY, 0, 0)
    night.addColorStop(0, cloth)
    night.addColorStop(1, mix(cloth, dye.isClassic ? '#3a2a6b' : '#8a3f5c', 0.5))
    paint(pen, night, line(cloth), weight)
    // A collar like fresh snow.
    pen.beginPath()
    pen.moveTo(neck.left - 0.03, spec.neckY - 0.06)
    pen.quadraticCurveTo(chest, spec.neckY + 0.03, neck.right + 0.03, spec.neckY - 0.06)
    paint(pen, null, dye.isClassic ? '#8fa3c7' : '#b98a6a', 0.085 + weight * 2)
    paint(pen, null, dye.isClassic ? '#eef8ff' : '#ffe9d2', 0.085)
  } else if (look.outfit === 'starcoat') {
    const trim = dye.trim(GOLD)
    traceRobe(pen, spec, 0.07)
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    traceRobe(pen, spec, 0.07)
    pen.clip()
    const dusk = pen.createLinearGradient(0, spec.neckY, 0, 0)
    dusk.addColorStop(0, alpha(dye.light(0.5), 0))
    dusk.addColorStop(1, alpha(dye.light(0.5), 0.3))
    pen.fillStyle = dusk
    pen.fillRect(-1.2, -1, 2.4, 1.1)
    // Gold braid down the front and round the hem.
    pen.beginPath()
    pen.moveTo(chest + 0.03, spec.neckY)
    pen.lineTo(chest + 0.03, 0.05)
    pen.moveTo(-1.2, -0.05)
    pen.lineTo(1.2, -0.05)
    paint(pen, null, trim, 0.026)
    pen.restore()
    traceRobe(pen, spec, 0.07)
    paint(pen, null, dye.line, weight)
    // A tall collar turned up against the night air.
    for (const side of [-1, 1]) {
      pen.beginPath()
      pen.moveTo(chest + 0.03, spec.neckY + 0.05)
      pen.lineTo(chest + 0.03 + side * ((neck.right - neck.left) / 2 + 0.06), spec.neckY - 0.13)
      pen.lineTo(chest + 0.03 + side * ((neck.right - neck.left) / 2 + 0.02), spec.neckY + 0.04)
      pen.closePath()
      paint(pen, dye.shade(0.2), trim, weight)
    }
    traceStar(pen, chest + 0.03, spec.neckY + 0.07, 0.05, 4, 0.4)
    paint(pen, trim, line(trim), weight * 0.8)
  }
}

/** The moving parts of the rarest clothes: bubbles, a glint on tin, northern lights and twinkling stars. */
export function drawOutfitLive(ink: Ink, spec: BodySpec, look: CreatureLook, time: number, isCalm: boolean) {
  if (!LIVE_OUTFITS.has(look.outfit)) return
  const { pen, weight } = ink
  const dye = outfitDye(look)
  const clock = isCalm ? 0 : time
  if (look.outfit === 'diver') {
    // Bubbles wobble up from a valve at the back of the collar.
    const neck = spanAt(spec, spec.neckY)
    for (let bubble = 0; bubble < 4; bubble += 1) {
      const rise = (clock * 0.3 + bubble * 0.27) % 1
      const fade = Math.sin(rise * Math.PI)
      ellipse(pen, neck.left - 0.07 + Math.sin(clock * 2 + bubble * 2) * 0.03 - rise * 0.08, spec.neckY - 0.06 - rise * 0.55, 0.02 + rise * 0.025, 0.02 + rise * 0.025)
      paint(pen, alpha('#c8f0ff', fade * 0.4), alpha('#ffffff', fade * 0.9), weight * 1.2)
    }
  } else if (look.outfit === 'armour') {
    // Now and then a soft glint slides across the tin.
    const { left, right } = canOf(spec)
    const pass = (clock * 0.2) % 1
    const glintX = left - 0.2 + smoothStep(0, 0.5, pass) * (right - left + 0.4)
    const strength = Math.sin(Math.min(pass * 2, 1) * Math.PI) * (isCalm ? 0 : 0.5)
    if (strength < 0.01) return
    pen.save()
    traceCan(pen, spec)
    pen.clip()
    const glint = pen.createLinearGradient(glintX - 0.12, 0, glintX + 0.12, 0.08)
    glint.addColorStop(0, 'rgba(255,255,255,0)')
    glint.addColorStop(0.5, `rgba(255,255,255,${strength.toFixed(3)})`)
    glint.addColorStop(1, 'rgba(255,255,255,0)')
    pen.fillStyle = glint
    pen.fillRect(glintX - 0.14, -1, 0.28, 1.1)
    pen.restore()
  } else if (look.outfit === 'aurora') {
    // Curtains of light drift across the robe, each a little out of step with the next.
    const torso = torsoOf(spec)
    const left = torso.left - 0.2
    const wide = torso.right - torso.left + 0.4
    const lights = robeLights(dye)
    pen.save()
    traceRobe(pen, spec, 0.13)
    pen.clip()
    lights.forEach((colour, band) => {
      const bandY = spec.neckY + 0.1 + band * ((-0.06 - spec.neckY) / 3.2) + Math.sin(clock * 0.5 + band * 2.1) * 0.03
      const curtain = pen.createLinearGradient(0, bandY - 0.07, 0, bandY + 0.2)
      curtain.addColorStop(0, alpha(colour, 0))
      curtain.addColorStop(0.35, alpha(colour, 0.85 * pulse(clock + band * 1.7, 0.7, 0.7)))
      curtain.addColorStop(1, alpha(colour, 0))
      pen.beginPath()
      for (let step = 0; step <= 10; step += 1) pen.lineTo(left + (step / 10) * wide, bandY - 0.07 + Math.sin(step * 0.9 + clock * 0.9 + band * 1.9) * 0.045)
      for (let step = 10; step >= 0; step -= 1) pen.lineTo(left + (step / 10) * wide, bandY + 0.2 + Math.sin(step * 0.7 - clock * 0.6 + band) * 0.04)
      pen.closePath()
      paint(pen, curtain)
    })
    for (let star = 0; star < 5; star += 1) {
      ellipse(pen, left + ((star * 0.618 + 0.2) % 1) * wide, spec.neckY + 0.08 + ((star * 0.37) % 1) * (-0.1 - spec.neckY), 0.012, 0.012)
      paint(pen, alpha('#ffffff', pulse(clock + star * 1.9, 1.1, 0.35)))
    }
    pen.restore()
  } else {
    // Stars come and go all over the coat.
    const torso = torsoOf(spec)
    const left = torso.left - 0.05
    const wide = torso.right - torso.left + 0.1
    const gold = dye.trim(GOLD)
    pen.save()
    traceRobe(pen, spec, 0.07)
    pen.clip()
    for (let star = 0; star < 11; star += 1) {
      const starX = left + ((star * 0.618 + 0.11) % 1) * wide
      const starY = spec.neckY + 0.12 + ((star * 0.447 + 0.3) % 1) * (-0.12 - spec.neckY)
      const bright = pulse(clock * (0.8 + (star % 4) * 0.2) + star * 2.4, 1.5, 0.15)
      traceStar(pen, starX, starY, (0.022 + (star % 3) * 0.012) * (0.75 + bright * 0.25), 4, 0.32)
      paint(pen, alpha(star % 3 === 0 ? '#ffffff' : gold, bright))
    }
    pen.restore()
  }
}
