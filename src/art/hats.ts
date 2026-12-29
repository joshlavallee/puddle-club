import type { CreatureLook } from '../game/creature.ts'
import type { BodySpec, Ink } from './bodies.ts'
import { TAU, alpha, ellipse, mix, paint, shade, traceSmooth } from './shared.ts'
import { LIVE_HATS, dyeOf, glow, printOn, pulse, traceStar, type Dye } from './wardrobe.ts'

/**
 * Hats are drawn for a head 0.6 wide with (0, 0) at the crown and y pointing down, then scaled and
 * tilted to suit each body. None reaches lower than 0.1, so a hat never covers the eyes.
 */
type HatPainter = (pen: CanvasRenderingContext2D, weight: number, dye: Dye) => void

const line = (colour: string) => shade(colour, 0.55)

const HATS: Record<Exclude<CreatureLook['hat'], 'none'>, HatPainter> = {
  lilypad(pen, weight, dye) {
    pen.rotate(-0.08)
    ellipse(pen, 0.01, 0.045, 0.45, 0.13)
    paint(pen, dye.shade(0.3), dye.line, weight)
    // The pad, with its notch at the front.
    pen.beginPath()
    pen.moveTo(0.06, 0)
    pen.ellipse(0, 0, 0.45, 0.13, 0, 0.5, TAU + 0.12)
    pen.closePath()
    paint(pen, dye.main, dye.line, weight)
    printOn(pen, dye, () => ellipse(pen, 0, 0, 0.44, 0.12), [-0.45, -0.13, 0.9, 0.26], 0.13)
    pen.beginPath()
    for (const angle of [1.6, 2.6, 3.5, 4.4, 5.3]) {
      pen.moveTo(0.04, 0)
      pen.lineTo(Math.cos(angle) * 0.36, Math.sin(angle) * 0.1)
    }
    paint(pen, null, dye.shade(0.22), weight * 0.8)
    // A lily bud.
    for (const [turn, colour] of [[-0.6, dye.trim('#f48fb1')], [0.6, dye.trim('#f48fb1')], [0, dye.trim('#ffc1d6')]] as const) {
      ellipse(pen, -0.15 + turn * 0.07, -0.1, 0.05, 0.095, turn)
      paint(pen, colour, line('#f48fb1'), weight * 0.8)
    }
  },
  acorn(pen, weight, dye) {
    pen.beginPath()
    pen.moveTo(0.02, -0.27)
    pen.quadraticCurveTo(0.03, -0.4, 0.13, -0.43)
    paint(pen, null, dye.line, 0.06 + weight * 2)
    paint(pen, null, dye.shade(0.25), 0.06)
    const dome = () => {
      pen.beginPath()
      pen.moveTo(-0.36, 0.05)
      pen.bezierCurveTo(-0.36, -0.4, 0.36, -0.4, 0.36, 0.05)
      pen.quadraticCurveTo(0, 0.15, -0.36, 0.05)
    }
    dome()
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    dome()
    pen.clip()
    // Criss-cross scales.
    pen.beginPath()
    for (let row = -6; row <= 6; row += 1) {
      pen.moveTo(row * 0.11 - 0.3, 0.2)
      pen.lineTo(row * 0.11 + 0.3, -0.4)
      pen.moveTo(row * 0.11 + 0.3, 0.2)
      pen.lineTo(row * 0.11 - 0.3, -0.4)
    }
    paint(pen, null, dye.shade(0.28), weight * 0.9)
    pen.restore()
    pen.beginPath()
    pen.moveTo(-0.36, 0.04)
    pen.quadraticCurveTo(0, 0.15, 0.36, 0.04)
    paint(pen, null, dye.line, 0.07 + weight * 2)
    paint(pen, null, dye.isClassic ? '#d3a268' : dye.soft, 0.07)
  },
  beanie(pen, weight, dye) {
    const dome = () => {
      pen.beginPath()
      pen.moveTo(-0.33, 0.03)
      pen.bezierCurveTo(-0.34, -0.46, 0.34, -0.46, 0.33, 0.03)
      pen.closePath()
    }
    dome()
    paint(pen, dye.main, dye.line, weight)
    // Knitted in the style's pattern, or with two bright bands.
    if (!printOn(pen, dye, dome, [-0.4, -0.4, 0.8, 0.45], 0.12)) {
      pen.save()
      dome()
      pen.clip()
      pen.fillStyle = dye.trim('#f4c95d')
      pen.fillRect(-0.4, -0.2, 0.8, 0.055)
      pen.fillStyle = dye.trim('#6fd0c0')
      pen.fillRect(-0.4, -0.29, 0.8, 0.04)
      pen.restore()
    }
    dome()
    paint(pen, null, dye.line, weight)
    pen.beginPath()
    pen.roundRect(-0.37, -0.06, 0.74, 0.14, 0.06)
    paint(pen, '#f7ecd6', line('#c9b48f'), weight)
    pen.beginPath()
    for (let rib = -3; rib <= 3; rib += 1) {
      pen.moveTo(rib * 0.095, -0.035)
      pen.lineTo(rib * 0.095, 0.055)
    }
    paint(pen, null, '#d6c4a2', weight * 0.8)
    // A bobble, lumpy round the edge.
    pen.beginPath()
    for (let lump = 0; lump < 7; lump += 1) {
      const angle = (lump / 7) * TAU
      pen.moveTo(Math.cos(angle) * 0.065 + 0.075, -0.4 + Math.sin(angle) * 0.065)
      pen.arc(Math.cos(angle) * 0.065, -0.4 + Math.sin(angle) * 0.065, 0.075, 0, TAU)
    }
    paint(pen, '#f7ecd6', line('#c9b48f'), weight * 2)
    ellipse(pen, 0, -0.4, 0.11, 0.11)
    paint(pen, '#f7ecd6')
  },
  bucket(pen, weight, dye) {
    const side = () => {
      pen.beginPath()
      pen.moveTo(-0.38, 0.05)
      pen.lineTo(-0.27, -0.37)
      pen.quadraticCurveTo(0, -0.44, 0.27, -0.37)
      pen.lineTo(0.38, 0.05)
      pen.quadraticCurveTo(0, 0.15, -0.38, 0.05)
    }
    side()
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    side()
    pen.clip()
    printOn(pen, dye, null, [-0.4, -0.45, 0.8, 0.6], 0.13)
    pen.fillStyle = '#ffffff66'
    pen.fillRect(-0.24, -0.5, 0.09, 0.7)
    pen.fillStyle = dye.shade(0.16)
    pen.fillRect(0.14, -0.5, 0.3, 0.7)
    // A painted rim.
    pen.beginPath()
    pen.moveTo(-0.4, -0.03)
    pen.quadraticCurveTo(0, 0.07, 0.4, -0.03)
    pen.lineTo(0.4, 0.2)
    pen.lineTo(-0.4, 0.2)
    paint(pen, dye.trim('#d9604c'))
    pen.restore()
    side()
    paint(pen, null, dye.line, weight)
    // The wire handle, flipped up over the front.
    pen.beginPath()
    pen.moveTo(-0.34, -0.06)
    pen.quadraticCurveTo(0, -0.32, 0.34, -0.06)
    paint(pen, null, dye.shade(0.5), weight * 1.5)
    for (const lug of [-0.34, 0.34]) {
      ellipse(pen, lug, -0.06, 0.03, 0.03)
      paint(pen, dye.shade(0.5))
    }
  },
  mushroom(pen, weight, dye) {
    ellipse(pen, 0, 0.055, 0.44, 0.075)
    paint(pen, '#f7e9cc', line('#c9b48f'), weight)
    const cap = () => {
      pen.beginPath()
      pen.moveTo(-0.48, 0.05)
      pen.bezierCurveTo(-0.46, -0.44, 0.46, -0.44, 0.48, 0.05)
      pen.quadraticCurveTo(0, -0.03, -0.48, 0.05)
    }
    cap()
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    cap()
    pen.clip()
    for (const [spotX, spotY, radius] of [[-0.2, -0.15, 0.085], [0.09, -0.24, 0.07], [0.29, -0.08, 0.065], [-0.01, -0.05, 0.045], [-0.39, -0.02, 0.05], [0.13, 0.03, 0.035]] as const) {
      ellipse(pen, spotX, spotY, radius, radius * 0.85)
      paint(pen, dye.trim('#fff3dc'))
    }
    pen.restore()
  },
  teapot(pen, weight, dye) {
    const glaze = dye.isClassic ? '#5f97bd' : dye.shade(0.34)
    const dots = dye.isClassic ? dye.main : dye.trim('#f8ead0')
    // Handle behind, spout in front.
    ellipse(pen, -0.29, -0.2, 0.11, 0.12)
    paint(pen, null, dye.line, 0.06 + weight * 2)
    paint(pen, null, dye.main, 0.06)
    pen.beginPath()
    traceSmooth(pen, [[0.2, -0.05], [0.36, -0.14], [0.43, -0.36], [0.53, -0.4], [0.5, -0.3], [0.44, -0.12], [0.3, 0]])
    paint(pen, dye.main, dye.line, weight)
    ellipse(pen, 0, 0.03, 0.2, 0.045)
    paint(pen, dye.shade(0.15), dye.line, weight)
    ellipse(pen, 0, -0.19, 0.31, 0.23)
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    pen.clip()
    if (!printOn(pen, dye, null, [-0.32, -0.42, 0.64, 0.46], 0.14)) {
      pen.fillStyle = glaze
      pen.fillRect(-0.4, -0.25, 0.8, 0.1)
      for (let dot = -3; dot <= 3; dot += 1) {
        ellipse(pen, dot * 0.1, -0.2, 0.022, 0.022)
        paint(pen, dots)
      }
    }
    ellipse(pen, -0.12, -0.3, 0.09, 0.04, -0.5)
    if (!dye.isClassic) paint(pen, '#ffffff66')
    pen.restore()
    ellipse(pen, 0, -0.4, 0.17, 0.05)
    paint(pen, glaze, dye.line, weight)
    ellipse(pen, 0, -0.47, 0.05, 0.05)
    paint(pen, dye.trim('#e2574c'), line('#e2574c'), weight)
  },
  lantern(pen, weight, dye) {
    const cap = '#6b4152'
    const halo = pen.createRadialGradient(0, -0.3, 0.05, 0, -0.3, 0.62)
    halo.addColorStop(0, alpha(dye.isClassic ? '#ffd678' : dye.light(0.25), 0.5))
    halo.addColorStop(1, alpha(dye.isClassic ? '#ffd678' : dye.light(0.25), 0))
    pen.fillStyle = halo
    pen.fillRect(-0.7, -0.95, 1.4, 1.3)
    pen.beginPath()
    pen.arc(0, -0.6, 0.07, Math.PI, TAU)
    paint(pen, null, line(cap), weight * 1.6)
    const light = pen.createRadialGradient(0, -0.3, 0.02, 0, -0.3, 0.3)
    light.addColorStop(0, dye.isClassic ? '#fff8cf' : dye.light(0.8))
    light.addColorStop(0.55, dye.isClassic ? '#ffc85a' : dye.light(0.15))
    light.addColorStop(1, dye.isClassic ? '#f0903f' : dye.shade(0.22))
    ellipse(pen, 0, -0.3, 0.26, 0.25)
    paint(pen, light, dye.isClassic ? line('#f0903f') : dye.line, weight)
    pen.save()
    pen.globalAlpha = 0.8
    printOn(pen, dye, () => ellipse(pen, 0, -0.3, 0.25, 0.24), [-0.26, -0.55, 0.52, 0.5], 0.13)
    pen.restore()
    // Paper ribs.
    pen.beginPath()
    for (const squeeze of [0.45, 0.8]) {
      pen.moveTo(0, -0.55)
      pen.ellipse(0, -0.3, 0.26 * squeeze, 0.25, 0, -Math.PI / 2, Math.PI / 2)
      pen.ellipse(0, -0.3, 0.26 * squeeze, 0.25, 0, Math.PI / 2, Math.PI * 1.5)
    }
    paint(pen, null, alpha(dye.isClassic ? '#d67028' : dye.shade(0.3), 0.55), weight * 0.8)
    for (const capY of [-0.6, -0.08]) {
      pen.beginPath()
      pen.roundRect(-0.14, capY, 0.28, 0.08, 0.025)
      paint(pen, cap, line(cap), weight)
    }
  },
  crown(pen, weight, dye) {
    const straw = dye.trim('#e0bd5e')
    // Reed leaves, then bulrushes, standing up from a woven band.
    for (const [rootX, lean] of [[-0.19, -0.2], [0.19, 0.2], [-0.06, -0.05], [0.07, 0.07]] as const) {
      pen.beginPath()
      pen.moveTo(rootX - 0.04, 0)
      pen.quadraticCurveTo(rootX + lean * 0.3, -0.2, rootX + lean, -0.36)
      pen.quadraticCurveTo(rootX + lean * 0.5 + 0.04, -0.18, rootX + 0.04, 0)
      pen.closePath()
      paint(pen, dye.main, dye.line, weight)
      if (dye.isMetal || dye.accent) {
        pen.beginPath()
        pen.moveTo(rootX, -0.03)
        pen.quadraticCurveTo(rootX + lean * 0.4, -0.2, rootX + lean * 0.9, -0.32)
        paint(pen, null, dye.isMetal ? '#ffffffcc' : (dye.accent as string), weight * (dye.isMetal ? 1.3 : 0.8))
      }
    }
    for (const [rootX, tall] of [[-0.27, 0.3], [-0.13, 0.43], [0.01, 0.52], [0.14, 0.43], [0.27, 0.3]] as const) {
      const topX = rootX * 1.25
      pen.beginPath()
      pen.moveTo(rootX, 0)
      pen.lineTo(topX, -tall - 0.07)
      paint(pen, null, dye.line, weight * 1.6)
      pen.save()
      pen.translate(topX - (topX - rootX) * 0.12, -tall + 0.03)
      pen.rotate((topX - rootX) * 2)
      pen.beginPath()
      pen.roundRect(-0.035, -0.08, 0.07, 0.16, 0.035)
      paint(pen, '#7c4a2c', line('#7c4a2c'), weight)
      pen.restore()
    }
    const band = () => {
      pen.beginPath()
      pen.moveTo(-0.35, -0.07)
      pen.quadraticCurveTo(0, 0.03, 0.35, -0.07)
      pen.lineTo(0.35, 0.04)
      pen.quadraticCurveTo(0, 0.15, -0.35, 0.04)
      pen.closePath()
    }
    band()
    paint(pen, straw, line(straw), weight)
    pen.save()
    band()
    pen.clip()
    pen.beginPath()
    for (let weave = -8; weave <= 8; weave += 1) {
      pen.moveTo(weave * 0.07 - 0.06, 0.16)
      pen.lineTo(weave * 0.07 + 0.06, -0.1)
    }
    paint(pen, null, shade(straw, 0.3), weight * 0.9)
    pen.restore()
  },
  paperboat(pen, weight, dye) {
    // A sail folded from one sheet, standing in a paper hull.
    pen.beginPath()
    pen.moveTo(-0.25, -0.08)
    pen.lineTo(0.02, -0.47)
    pen.lineTo(0.27, -0.08)
    pen.closePath()
    paint(pen, dye.main, dye.line, weight)
    // Folded from printed paper, when the style has a print.
    pen.save()
    pen.clip()
    const isPrinted = printOn(pen, dye, null, [-0.3, -0.5, 0.6, 0.45], 0.11, 0.5)
    pen.restore()
    pen.beginPath()
    pen.moveTo(0.02, -0.47)
    pen.lineTo(0.27, -0.08)
    pen.lineTo(0.02, -0.08)
    pen.closePath()
    paint(pen, alpha(dye.shade(0.5), 0.2))
    const hull = () => {
      pen.beginPath()
      pen.moveTo(-0.52, -0.13)
      pen.lineTo(0.52, -0.13)
      pen.lineTo(0.33, 0.06)
      pen.quadraticCurveTo(0, 0.12, -0.33, 0.06)
      pen.closePath()
    }
    hull()
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    hull()
    pen.clip()
    if (isPrinted) printOn(pen, dye, null, [-0.55, -0.15, 1.1, 0.3], 0.11)
    else {
      pen.fillStyle = dye.trim('#e2574c')
      pen.fillRect(-0.6, -0.065, 1.2, 0.04)
    }
    pen.fillStyle = alpha(dye.shade(0.5), 0.18)
    pen.fillRect(0.02, -0.2, 0.6, 0.4)
    pen.restore()
    hull()
    paint(pen, null, dye.line, weight)
  },
  sunhat(pen, weight, dye) {
    pen.rotate(-0.05)
    ellipse(pen, 0, 0, 0.58, 0.105)
    paint(pen, dye.main, dye.line, weight)
    const isPrinted = printOn(pen, dye, () => ellipse(pen, 0, 0, 0.57, 0.095), [-0.6, -0.12, 1.2, 0.24], 0.12)
    ellipse(pen, 0, -0.005, 0.47, 0.075)
    paint(pen, null, dye.shade(0.2), weight * 0.8)
    const dome = () => {
      pen.beginPath()
      pen.moveTo(-0.31, 0)
      pen.bezierCurveTo(-0.31, -0.42, 0.31, -0.42, 0.31, 0)
      pen.quadraticCurveTo(0, 0.07, -0.31, 0)
    }
    dome()
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    dome()
    pen.clip()
    if (isPrinted) printOn(pen, dye, null, [-0.35, -0.4, 0.7, 0.45], 0.12)
    pen.beginPath()
    for (let row = 0; row < 4; row += 1) {
      pen.moveTo(-0.34, -0.14 - row * 0.07)
      pen.quadraticCurveTo(0, -0.07 - row * 0.07, 0.34, -0.14 - row * 0.07)
    }
    if (!isPrinted) paint(pen, null, dye.shade(0.16), weight * 0.8)
    // A ribbon round the crown.
    pen.beginPath()
    pen.moveTo(-0.34, -0.07)
    pen.quadraticCurveTo(0, 0.01, 0.34, -0.07)
    paint(pen, null, dye.trim('#d9604c'), 0.075)
    pen.restore()
    dome()
    paint(pen, null, dye.line, weight)
    // A daisy tucked into the ribbon.
    for (let petal = 0; petal < 6; petal += 1) {
      ellipse(pen, 0.2 + Math.cos(petal * 1.047) * 0.05, -0.05 + Math.sin(petal * 1.047) * 0.05, 0.035, 0.035)
      paint(pen, '#fff7e6', '#c9b48f', weight * 0.6)
    }
    ellipse(pen, 0.2, -0.05, 0.032, 0.032)
    paint(pen, '#f6cb3c')
  },
  beret(pen, weight, dye) {
    pen.beginPath()
    pen.moveTo(0.02, -0.31)
    pen.lineTo(0.05, -0.41)
    paint(pen, null, dye.line, 0.04 + weight * 2)
    paint(pen, null, dye.main, 0.04)
    // A soft disc that slouches to the back.
    const felt = () => {
      pen.beginPath()
      traceSmooth(pen, [[-0.5, -0.1], [-0.36, -0.28], [0, -0.34], [0.33, -0.26], [0.42, -0.08], [0.24, 0.04], [-0.26, 0.05]])
    }
    felt()
    paint(pen, dye.main, dye.line, weight)
    printOn(pen, dye, felt, [-0.52, -0.36, 0.96, 0.44], 0.13, 0.3)
    felt()
    paint(pen, null, dye.line, weight)
    ellipse(pen, -0.2, -0.2, 0.16, 0.06, -0.25)
    paint(pen, alpha(dye.light(0.5), 0.5))
    pen.beginPath()
    pen.moveTo(-0.3, 0.035)
    pen.quadraticCurveTo(0, 0.11, 0.29, 0.02)
    paint(pen, null, dye.line, 0.06 + weight * 2)
    paint(pen, null, dye.shade(0.3), 0.06)
  },
  nightcap(pen, weight, dye) {
    // A long cone that flops over to the back, ending in a bobble.
    const cone = () => {
      pen.beginPath()
      pen.moveTo(-0.33, 0.03)
      pen.bezierCurveTo(-0.3, -0.3, -0.05, -0.5, 0.12, -0.44)
      pen.bezierCurveTo(0.3, -0.38, 0.34, -0.2, 0.33, 0.03)
      pen.closePath()
      pen.moveTo(0.16, -0.42)
      pen.bezierCurveTo(-0.2, -0.62, -0.62, -0.5, -0.7, -0.16)
      pen.lineTo(-0.58, -0.14)
      pen.bezierCurveTo(-0.52, -0.34, -0.3, -0.36, -0.1, -0.25)
      pen.closePath()
    }
    cone()
    paint(pen, dye.main, dye.line, weight * 2)
    cone()
    paint(pen, dye.main)
    if (!printOn(pen, dye, cone, [-0.72, -0.6, 1.08, 0.66], 0.12, -1.1)) {
      pen.save()
      cone()
      pen.clip()
      pen.beginPath()
      for (let stripe = -6; stripe <= 6; stripe += 1) {
        pen.moveTo(stripe * 0.15 - 0.2, 0.1)
        pen.lineTo(stripe * 0.15 + 0.2, -0.7)
      }
      paint(pen, null, dye.soft, 0.05)
      pen.restore()
    }
    pen.beginPath()
    pen.roundRect(-0.37, -0.05, 0.74, 0.13, 0.06)
    paint(pen, '#f7ecd6', line('#c9b48f'), weight)
    ellipse(pen, -0.65, -0.12, 0.09, 0.09)
    paint(pen, '#f7ecd6', line('#c9b48f'), weight)
  },
  chef(pen, weight, dye) {
    // Three puffs of cloth above a pleated band.
    const puffs = [[-0.21, -0.4, 0.17], [0.23, -0.39, 0.17], [0.01, -0.47, 0.21]] as const
    for (const [puffX, puffY, radius] of puffs) {
      ellipse(pen, puffX, puffY, radius, radius * 0.92)
      paint(pen, null, dye.line, weight * 2)
    }
    const cloth = () => {
      pen.beginPath()
      for (const [puffX, puffY, radius] of puffs) {
        pen.moveTo(puffX + radius, puffY)
        pen.ellipse(puffX, puffY, radius, radius * 0.92, 0, 0, TAU)
      }
    }
    cloth()
    paint(pen, dye.main)
    printOn(pen, dye, cloth, [-0.4, -0.7, 0.8, 0.5], 0.12)
    pen.beginPath()
    pen.arc(-0.08, -0.4, 0.12, 0.3, 1.5)
    pen.moveTo(0.2, -0.3)
    pen.arc(0.1, -0.38, 0.13, 0.5, 1.4)
    paint(pen, null, dye.shade(0.2), weight)
    pen.beginPath()
    pen.moveTo(-0.3, -0.3)
    pen.lineTo(0.3, -0.3)
    pen.lineTo(0.33, 0.03)
    pen.quadraticCurveTo(0, 0.11, -0.33, 0.03)
    pen.closePath()
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    pen.clip()
    printOn(pen, dye, null, [-0.35, -0.3, 0.7, 0.42], 0.12)
    pen.restore()
    pen.beginPath()
    for (let pleat = -2; pleat <= 2; pleat += 1) {
      pen.moveTo(pleat * 0.11, -0.25)
      pen.lineTo(pleat * 0.115, 0.03)
    }
    paint(pen, null, dye.shade(0.2), weight * 0.9)
  },
  propeller(pen, weight, dye) {
    const other = dye.trim('#f6cb3c')
    const dome = () => {
      pen.beginPath()
      pen.moveTo(-0.33, 0.04)
      pen.bezierCurveTo(-0.33, -0.42, 0.33, -0.42, 0.33, 0.04)
      pen.quadraticCurveTo(0, 0.12, -0.33, 0.04)
    }
    // A stubby peak at the front.
    ellipse(pen, 0.33, 0.03, 0.2, 0.055, 0.12)
    paint(pen, other, line(other), weight)
    dome()
    paint(pen, dye.main, dye.line, weight)
    if (!printOn(pen, dye, dome, [-0.35, -0.4, 0.7, 0.55], 0.11, Math.PI / 2)) {
      pen.save()
      dome()
      pen.clip()
      // Panels, sewn in turn.
      pen.beginPath()
      pen.moveTo(-0.11, 0.2)
      pen.quadraticCurveTo(-0.16, -0.2, 0, -0.34)
      pen.quadraticCurveTo(0.2, -0.2, 0.15, 0.2)
      pen.closePath()
      paint(pen, other, dye.line, weight * 0.8)
      pen.restore()
    }
    dome()
    paint(pen, null, dye.line, weight)
    pen.beginPath()
    pen.moveTo(0, -0.33)
    pen.lineTo(0, -0.45)
    paint(pen, null, dye.line, weight * 2)
  },
  cupcake(pen, weight, dye) {
    const paper = dye.trim('#e9c58a')
    pen.beginPath()
    pen.moveTo(-0.37, -0.16)
    pen.lineTo(0.37, -0.16)
    pen.lineTo(0.3, 0.05)
    pen.quadraticCurveTo(0, 0.12, -0.3, 0.05)
    pen.closePath()
    paint(pen, paper, line(paper), weight)
    pen.beginPath()
    for (let pleat = -3; pleat <= 3; pleat += 1) {
      pen.moveTo(pleat * 0.1, -0.14)
      pen.lineTo(pleat * 0.085, 0.07)
    }
    paint(pen, null, shade(paper, 0.3), weight * 0.9)
    // Icing piped in three rounds.
    for (const [icingY, wide, tall] of [[-0.2, 0.43, 0.115], [-0.33, 0.31, 0.1], [-0.44, 0.18, 0.085]] as const) {
      ellipse(pen, 0, icingY, wide, tall)
      paint(pen, dye.main, dye.line, weight)
      ellipse(pen, -wide * 0.35, icingY - tall * 0.3, wide * 0.3, tall * 0.25, -0.2)
      paint(pen, alpha(dye.light(0.6), 0.6))
    }
    const sprinkles = [[-0.3, -0.2, 0.5, '#6fd0c0'], [-0.1, -0.16, -0.6, '#f6cb3c'], [0.14, -0.2, 0.9, '#8f62cf'], [0.31, -0.17, -0.3, '#6fd0c0'], [-0.15, -0.32, 1.1, '#8f62cf'], [0.1, -0.3, 0.2, '#f6cb3c'], [0.02, -0.42, -0.8, '#6fd0c0']] as const
    for (const [sprinkleX, sprinkleY, turn, colour] of sprinkles) {
      pen.beginPath()
      pen.moveTo(sprinkleX - Math.cos(turn) * 0.025, sprinkleY - Math.sin(turn) * 0.025)
      pen.lineTo(sprinkleX + Math.cos(turn) * 0.025, sprinkleY + Math.sin(turn) * 0.025)
      paint(pen, null, dye.trim(colour), 0.026)
    }
    pen.beginPath()
    pen.moveTo(0.02, -0.56)
    pen.quadraticCurveTo(0.04, -0.66, 0.12, -0.68)
    paint(pen, null, '#5d7a3a', weight * 1.6)
    ellipse(pen, 0.01, -0.54, 0.07, 0.068)
    paint(pen, '#d1344b', line('#d1344b'), weight)
    ellipse(pen, -0.015, -0.565, 0.02, 0.014)
    paint(pen, '#ffffffaa')
  },
  stargazer(pen, weight, dye) {
    const gold = dye.trim('#ffd36e')
    // A tall soft cone, its tip nodding forwards with a star on a thread.
    const cone = () => {
      pen.beginPath()
      pen.moveTo(-0.36, 0.04)
      pen.quadraticCurveTo(-0.14, -0.34, 0.07, -0.72)
      pen.quadraticCurveTo(0.2, -0.79, 0.3, -0.63)
      pen.quadraticCurveTo(0.21, -0.67, 0.17, -0.58)
      pen.quadraticCurveTo(0.3, -0.25, 0.36, 0.04)
      pen.quadraticCurveTo(0, 0.13, -0.36, 0.04)
    }
    pen.beginPath()
    pen.moveTo(0.29, -0.63)
    pen.lineTo(0.31, -0.5)
    paint(pen, null, dye.line, weight)
    traceStar(pen, 0.31, -0.46, 0.055, 5, 0.5)
    paint(pen, gold, line(gold), weight * 0.8)
    cone()
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    cone()
    pen.clip()
    pen.fillStyle = alpha(dye.light(0.5), 0.22)
    pen.fillRect(-0.4, -0.8, 0.36, 1)
    for (const [starX, starY, radius] of [[-0.12, -0.12, 0.05], [0.12, -0.3, 0.04], [0.2, -0.08, 0.03], [0.02, -0.5, 0.032], [-0.02, -0.26, 0.022]] as const) {
      traceStar(pen, starX, starY, radius, 4, 0.36)
      paint(pen, gold)
    }
    // A sliver of moon.
    pen.beginPath()
    pen.arc(-0.2, -0.02, 0.05, 0.6, 4.4)
    pen.arc(-0.175, -0.035, 0.04, 4.2, 0.9, true)
    paint(pen, gold)
    pen.restore()
    pen.beginPath()
    pen.moveTo(-0.36, 0.035)
    pen.quadraticCurveTo(0, 0.13, 0.36, 0.035)
    paint(pen, null, line(gold), 0.06 + weight * 2)
    paint(pen, null, gold, 0.06)
  },
  raincloud(pen, weight, dye) {
    // A small cloud that follows its owner about. The rain is drawn live.
    const lumps = [[-0.36, -0.3, 0.11], [-0.2, -0.37, 0.16], [0.03, -0.43, 0.2], [0.25, -0.37, 0.15], [0.39, -0.3, 0.1]] as const
    const cloud = () => {
      pen.beginPath()
      for (const [lumpX, lumpY, radius] of lumps) {
        pen.moveTo(lumpX + radius, lumpY)
        pen.arc(lumpX, lumpY, radius, 0, TAU)
      }
      pen.roundRect(-0.44, -0.33, 0.9, 0.13, 0.06)
    }
    cloud()
    paint(pen, null, dye.line, weight * 2)
    cloud()
    paint(pen, dye.main)
    pen.save()
    cloud()
    pen.clip()
    if (dye.isClassic) {
      pen.fillStyle = dye.shade(0.2)
      pen.fillRect(-0.5, -0.27, 1, 0.1)
    } else {
      // The sunset cloud: lit gold from above, glowing peach underneath.
      const sunset = pen.createLinearGradient(0, -0.62, 0, -0.2)
      sunset.addColorStop(0, '#ffe08a')
      sunset.addColorStop(0.45, alpha(dye.main, 0))
      sunset.addColorStop(1, '#f28c38cc')
      pen.fillStyle = sunset
      pen.fillRect(-0.5, -0.65, 1, 0.5)
    }
    ellipse(pen, -0.1, -0.5, 0.17, 0.07, -0.2)
    paint(pen, alpha(dye.light(0.7), 0.55))
    pen.restore()
  },
  jellyfish(pen, weight, dye) {
    glow(pen, 0, -0.2, 0.62, dye.light(0.3), 0.3)
    const bell = () => {
      pen.beginPath()
      pen.moveTo(-0.4, 0.02)
      pen.bezierCurveTo(-0.44, -0.52, 0.44, -0.52, 0.4, 0.02)
      // A scalloped hem.
      for (let scallop = 0; scallop < 5; scallop += 1) pen.quadraticCurveTo(0.32 - scallop * 0.16, 0.1, 0.24 - scallop * 0.16, 0.02)
      pen.closePath()
    }
    bell()
    const jelly = pen.createLinearGradient(0, -0.4, 0, 0.08)
    jelly.addColorStop(0, alpha(dye.light(0.5), 0.92))
    jelly.addColorStop(1, alpha(dye.main, 0.88))
    paint(pen, jelly, dye.line, weight)
    for (const [ringX, ringY] of [[-0.11, -0.2], [0.11, -0.2], [-0.11, -0.08], [0.11, -0.08]] as const) {
      if (dye.isClassic) {
        // Four pale petals show through the jelly, like a clover.
        ellipse(pen, ringX * 0.62, ringY * 0.5 - 0.1, 0.085, 0.05, ringX * ringY > 0 ? -0.7 : 0.7)
        paint(pen, alpha(dye.light(0.85), 0.75))
      } else {
        for (const [freckleX, freckleY] of [[0, 0], [0.05, -0.045], [-0.06, -0.03], [0.02, 0.05]] as const) {
          ellipse(pen, ringX * 1.6 + freckleX, ringY - 0.03 + freckleY, 0.02, 0.02)
          paint(pen, alpha('#fff7e6', 0.85))
        }
      }
    }
    ellipse(pen, -0.2, -0.28, 0.1, 0.04, -0.5)
    paint(pen, '#ffffff99')
  },
  fireflies(pen, weight, dye) {
    // A ring of woven twigs floating just over the head. The fireflies are drawn live.
    for (const [colour, width] of [['#4b3327', 0.045 + weight * 2], ['#9a7148', 0.045]] as const) {
      ellipse(pen, 0, -0.15, 0.36, 0.085)
      paint(pen, null, colour, width)
    }
    pen.beginPath()
    for (let twist = 0; twist < 12; twist += 1) {
      const angle = (twist / 12) * TAU
      pen.moveTo(Math.cos(angle) * 0.36 - 0.012, -0.15 + Math.sin(angle) * 0.085 - 0.02)
      pen.lineTo(Math.cos(angle) * 0.36 + 0.012, -0.15 + Math.sin(angle) * 0.085 + 0.02)
    }
    paint(pen, null, '#6b4a32', weight * 0.9)
    for (const [leafX, leafY, turn] of [[-0.3, -0.21, -0.9], [0.24, -0.1, 0.5], [0.33, -0.2, -0.4]] as const) {
      ellipse(pen, leafX, leafY, 0.065, 0.03, turn)
      paint(pen, '#7cc470', '#3f7a48', weight * 0.8)
    }
    glow(pen, 0, -0.15, 0.5, dye.light(0.2), 0.16)
  },
  // The moon moves all the time, so every bit of it is drawn live.
  moon() {},
}

export const HAT_CLASSICS: Record<Exclude<CreatureLook['hat'], 'none'>, string> = {
  lilypad: '#6cc070', acorn: '#a9743f', beanie: '#8a4f9e', paperboat: '#f6efdc', sunhat: '#ecd08a', beret: '#d9a53a', bucket: '#a9c6d8',
  mushroom: '#e2574c', nightcap: '#6f8fd6', teapot: '#f8ead0', chef: '#f7f3ea', lantern: '#ffc85a', crown: '#74b062', propeller: '#3fa7a0',
  cupcake: '#f6a6c1', stargazer: '#34417f', raincloud: '#97a3c0', jellyfish: '#c79df2', fireflies: '#ffe27a', moon: '#fff1b8',
}

type Hat = Exclude<CreatureLook['hat'], 'none'>
function inHatSpace({ pen, weight }: Ink, spec: BodySpec, painter: (weight: number) => void) {
  const scale = spec.hat.width / 0.6
  pen.save()
  pen.translate(spec.hat.x, spec.hat.y)
  pen.rotate(spec.hat.tilt)
  pen.scale(scale, scale)
  painter(weight / scale)
  pen.restore()
}

/** The part of a hat that never moves. */
export function drawHat(ink: Ink, spec: BodySpec, look: CreatureLook) {
  const hat = look.hat as Hat
  inHatSpace(ink, spec, (weight) => HATS[hat](ink.pen, weight, dyeOf(look, 'hat', HAT_CLASSICS[hat])))
}

/** The moving parts of the rarest hats: rain, tentacles, fireflies and a turning moon. With `isCalm` they hold still. */
export function drawHatLive(ink: Ink, spec: BodySpec, look: CreatureLook, time: number, isCalm: boolean) {
  if (!LIVE_HATS.has(look.hat)) return
  const hat = look.hat as Hat
  const dye = dyeOf(look, 'hat', HAT_CLASSICS[hat])
  const clock = isCalm ? 0 : time
  inHatSpace(ink, spec, (weight) => {
    const { pen } = ink
    if (hat === 'propeller') {
      // Seen side-on, turning blades grow and shrink.
      const spin = Math.cos(clock * 5)
      const blade = dye.trim('#e2574c')
      for (const side of [-1, 1]) {
        ellipse(pen, side * spin * 0.13, -0.47, Math.abs(spin) * 0.13 + 0.02, 0.04)
        paint(pen, side * spin > 0 ? blade : shade(blade, 0.18), line(blade), weight)
      }
      ellipse(pen, 0, -0.47, 0.035, 0.035)
      paint(pen, '#ffd36e', line('#ffd36e'), weight)
    } else if (hat === 'raincloud') {
      // Drops fall from the cloud and fade out before they reach the eyes.
      for (let drop = 0; drop < 6; drop += 1) {
        const fall = (clock * 0.7 + drop * 0.37) % 1
        const dropX = -0.32 + ((drop * 0.618) % 1) * 0.66
        const dropY = -0.2 + fall * 0.26
        pen.beginPath()
        pen.moveTo(dropX, dropY - 0.04)
        pen.quadraticCurveTo(dropX + 0.035, dropY + 0.02, dropX, dropY + 0.03)
        pen.quadraticCurveTo(dropX - 0.035, dropY + 0.02, dropX, dropY - 0.04)
        paint(pen, alpha(dye.isClassic ? '#a9e4ff' : '#ffe08a', Math.sin(fall * Math.PI) * 0.95), alpha(dye.isClassic ? '#3f86d6' : '#e08a1e', Math.sin(fall * Math.PI) * 0.8), weight * 0.7)
      }
    } else if (hat === 'jellyfish') {
      // Tentacles trail down the back of the head, swaying like weed.
      for (let strand = 0; strand < 3; strand += 1) {
        const rootX = -0.4 + strand * 0.1
        const long = 0.44 - strand * 0.1
        const wave = (depth: number) => Math.sin(clock * 1.6 + strand * 1.3 + depth * 5) * 0.045 * depth
        pen.beginPath()
        pen.moveTo(rootX, 0.04)
        pen.bezierCurveTo(rootX - 0.05 + wave(0.4), 0.04 + long * 0.35, rootX - 0.04 + wave(0.7), 0.04 + long * 0.7, rootX - 0.1 + wave(1), 0.04 + long)
        paint(pen, null, dye.line, 0.04 + weight * 1.4)
        paint(pen, null, strand % 2 === 0 ? dye.light(0.45) : dye.main, 0.04)
      }
      glow(pen, 0, -0.2, 0.34, dye.light(0.7), 0.16 * pulse(clock, 1.1, 0.4))
    } else if (hat === 'fireflies') {
      for (let fly = 0; fly < 6; fly += 1) {
        // Each wanders its own loop round the ring.
        const angle = clock * (0.5 + (fly % 3) * 0.13) * (fly % 2 === 0 ? 1 : -1) + fly * 1.9
        const flyX = Math.cos(angle) * (0.36 + (fly % 3) * 0.1) + Math.sin(clock * 0.9 + fly) * 0.04
        const flyY = -0.3 + Math.sin(angle * 1.3 + fly) * 0.2 - (fly % 2) * 0.16
        const bright = pulse(clock + fly * 2.1, 1.4, 0.55)
        glow(pen, flyX, flyY, 0.17, dye.light(0.15), 0.75 * bright)
        ellipse(pen, flyX, flyY, 0.03, 0.03)
        paint(pen, dye.light(0.75))
        ellipse(pen, flyX + 0.022, flyY - 0.016, 0.018, 0.014)
        paint(pen, '#3b2a2a')
      }
    } else {
      // A little moon on a thread, turning slowly so its craters drift across.
      const moonY = -0.46 + Math.sin(clock * 1.2) * 0.02
      const radius = 0.25
      pen.beginPath()
      pen.moveTo(-0.07, 0.02)
      pen.quadraticCurveTo(0, -0.08, 0, moonY + radius)
      pen.quadraticCurveTo(0, -0.08, 0.07, 0.02)
      paint(pen, null, '#8a6a4a', weight * 1.2)
      glow(pen, 0, moonY, 0.72, dye.light(0.2), 0.42 * pulse(clock, 0.8, 0.8))
      if (!dye.isClassic) {
        // The other moon: a crescent of polished metal that rocks like a cradle.
        pen.save()
        pen.translate(0, moonY)
        pen.rotate(-0.5 + Math.sin(clock * 0.7) * 0.16)
        const crescent = () => {
          pen.beginPath()
          pen.arc(0, 0, radius, 0.45, TAU - 0.45)
          pen.arc(radius * 0.62, 0, radius * 0.78, TAU - 0.95, 0.95, true)
          pen.closePath()
        }
        crescent()
        paint(pen, dye.main, dye.line, weight)
        printOn(pen, dye, crescent, [-radius, -radius, radius * 2, radius * 2], 0.1)
        pen.restore()
        for (let star = 0; star < 4; star += 1) {
          const around = clock * 0.5 + star * 1.57
          traceStar(pen, Math.cos(around) * 0.4 + 0.06, moonY + Math.sin(around) * 0.16 - 0.02, 0.04 * pulse(clock + star, 1.7, 0.7), 4, 0.35)
          paint(pen, mix(dye.light(0.6), '#ffffff', 0.4))
        }
        return
      }
      ellipse(pen, 0, moonY, radius, radius)
      paint(pen, dye.light(0.35), dye.line, weight)
      pen.save()
      pen.clip()
      for (let crater = 0; crater < 6; crater += 1) {
        const around = clock * 0.35 + crater * 1.05
        const facing = Math.cos(around)
        if (facing <= 0.05) continue
        const size = 0.035 + (crater % 3) * 0.018
        ellipse(pen, Math.sin(around) * radius * 0.9, moonY + ((crater * 0.37) % 1 - 0.5) * radius * 1.3, size * facing, size)
        paint(pen, dye.shade(0.2), dye.shade(0.4), weight * 0.8)
      }
      // The dark side never moves.
      ellipse(pen, 0.19, moonY + 0.06, radius * 1.05, radius * 1.1)
      pen.lineWidth = 0.1
      pen.strokeStyle = alpha(dye.shade(0.5), 0.3)
      pen.stroke()
      pen.restore()
      // A loop of thread holds it, tied in a bow underneath.
      pen.beginPath()
      pen.ellipse(0, moonY + 0.05, radius * 0.98, radius * 0.3, 0, 0.05, Math.PI - 0.05)
      paint(pen, null, '#8a6a4a', weight * 1.2)
      for (const side of [-1, 1]) {
        ellipse(pen, side * 0.045, moonY + radius + 0.01, 0.04, 0.022, side * 0.5)
        paint(pen, '#d9604c', '#7a2f2a', weight * 0.7)
      }
      for (let star = 0; star < 3; star += 1) {
        const around = clock * 0.6 + star * 2.1
        traceStar(pen, Math.cos(around) * 0.42, moonY + Math.sin(around) * 0.14 - 0.05, 0.035 * pulse(clock + star, 1.7, 0.7), 4, 0.35)
        paint(pen, mix(dye.light(0.6), '#ffffff', 0.4))
      }
    }
  })
}

/** What a bare head has instead of a hat: a curl, a tuft or a fin. */
export function drawTopknot({ pen, weight, palette }: Ink, spec: BodySpec, body: CreatureLook['body']) {
  const { x: crownX, y: crownY } = spec.hat
  if (body === 'blob') {
    pen.beginPath()
    pen.moveTo(crownX - 0.02, crownY - 0.03)
    pen.bezierCurveTo(crownX - 0.04, crownY - 0.2, crownX + 0.14, crownY - 0.2, crownX + 0.1, crownY - 0.1)
    paint(pen, null, palette.line, 0.055 + weight * 2)
    paint(pen, null, palette.body, 0.055)
  } else if (body === 'duckling' || body === 'tadpole') {
    for (const lean of body === 'duckling' ? [-0.5, 0, 0.5] : [0.25]) {
      pen.beginPath()
      pen.moveTo(crownX - 0.035, crownY + 0.01)
      pen.quadraticCurveTo(crownX + lean * 0.12 - 0.05, crownY - 0.12, crownX + lean * 0.2, crownY - 0.17)
      pen.quadraticCurveTo(crownX + lean * 0.12 + 0.05, crownY - 0.1, crownX + 0.035, crownY + 0.01)
      paint(pen, body === 'duckling' ? palette.light : palette.dark, palette.line, weight)
    }
  } else if (body === 'puffer') {
    pen.beginPath()
    pen.moveTo(crownX - 0.12, crownY + 0.02)
    pen.quadraticCurveTo(crownX - 0.08, crownY - 0.15, crownX + 0.02, crownY - 0.17)
    pen.quadraticCurveTo(crownX + 0.04, crownY - 0.05, crownX + 0.12, crownY + 0.02)
    paint(pen, palette.dark, palette.line, weight)
  }
}
