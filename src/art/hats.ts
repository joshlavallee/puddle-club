import type { CreatureLook } from '../game/creature.ts'
import type { BodySpec, Ink } from './bodies.ts'
import { TAU, ellipse, paint, shade, traceSmooth } from './shared.ts'

/**
 * Hats are drawn for a head 0.6 wide with (0, 0) at the crown and y pointing down, then scaled and
 * tilted to suit each body. None reaches lower than 0.1, so a hat never covers the eyes.
 */
type HatPainter = (pen: CanvasRenderingContext2D, weight: number) => void

const line = (colour: string) => shade(colour, 0.55)

const HATS: Record<Exclude<CreatureLook['hat'], 'none'>, HatPainter> = {
  lilypad(pen, weight) {
    const green = '#6cc070'
    pen.rotate(-0.08)
    ellipse(pen, 0.01, 0.045, 0.45, 0.13)
    paint(pen, shade(green, 0.3), line(green), weight)
    // The pad, with its notch at the front.
    pen.beginPath()
    pen.moveTo(0.06, 0)
    pen.ellipse(0, 0, 0.45, 0.13, 0, 0.5, TAU + 0.12)
    pen.closePath()
    paint(pen, green, line(green), weight)
    pen.beginPath()
    for (const angle of [1.6, 2.6, 3.5, 4.4, 5.3]) {
      pen.moveTo(0.04, 0)
      pen.lineTo(Math.cos(angle) * 0.36, Math.sin(angle) * 0.1)
    }
    paint(pen, null, shade(green, 0.22), weight * 0.8)
    // A lily bud.
    for (const [turn, colour] of [[-0.6, '#f48fb1'], [0.6, '#f48fb1'], [0, '#ffc1d6']] as const) {
      ellipse(pen, -0.15 + turn * 0.07, -0.1, 0.05, 0.095, turn)
      paint(pen, colour, line('#f48fb1'), weight * 0.8)
    }
  },
  acorn(pen, weight) {
    const brown = '#a9743f'
    pen.beginPath()
    pen.moveTo(0.02, -0.27)
    pen.quadraticCurveTo(0.03, -0.4, 0.13, -0.43)
    paint(pen, null, line(brown), 0.06 + weight * 2)
    paint(pen, null, shade(brown, 0.25), 0.06)
    const dome = () => {
      pen.beginPath()
      pen.moveTo(-0.36, 0.05)
      pen.bezierCurveTo(-0.36, -0.4, 0.36, -0.4, 0.36, 0.05)
      pen.quadraticCurveTo(0, 0.15, -0.36, 0.05)
    }
    dome()
    paint(pen, brown, line(brown), weight)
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
    paint(pen, null, shade(brown, 0.28), weight * 0.9)
    pen.restore()
    pen.beginPath()
    pen.moveTo(-0.36, 0.04)
    pen.quadraticCurveTo(0, 0.15, 0.36, 0.04)
    paint(pen, null, line(brown), 0.07 + weight * 2)
    paint(pen, null, '#d3a268', 0.07)
  },
  beanie(pen, weight) {
    const wool = '#8a4f9e'
    const dome = () => {
      pen.beginPath()
      pen.moveTo(-0.33, 0.03)
      pen.bezierCurveTo(-0.34, -0.46, 0.34, -0.46, 0.33, 0.03)
      pen.closePath()
    }
    dome()
    paint(pen, wool, line(wool), weight)
    pen.save()
    dome()
    pen.clip()
    pen.fillStyle = '#f4c95d'
    pen.fillRect(-0.4, -0.2, 0.8, 0.055)
    pen.fillStyle = '#6fd0c0'
    pen.fillRect(-0.4, -0.29, 0.8, 0.04)
    pen.restore()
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
  bucket(pen, weight) {
    const tin = '#a9c6d8'
    const side = () => {
      pen.beginPath()
      pen.moveTo(-0.38, 0.05)
      pen.lineTo(-0.27, -0.37)
      pen.quadraticCurveTo(0, -0.44, 0.27, -0.37)
      pen.lineTo(0.38, 0.05)
      pen.quadraticCurveTo(0, 0.15, -0.38, 0.05)
    }
    side()
    paint(pen, tin, line(tin), weight)
    pen.save()
    side()
    pen.clip()
    pen.fillStyle = '#ffffff66'
    pen.fillRect(-0.24, -0.5, 0.09, 0.7)
    pen.fillStyle = shade(tin, 0.16)
    pen.fillRect(0.14, -0.5, 0.3, 0.7)
    // A painted rim.
    pen.beginPath()
    pen.moveTo(-0.4, -0.03)
    pen.quadraticCurveTo(0, 0.07, 0.4, -0.03)
    pen.lineTo(0.4, 0.2)
    pen.lineTo(-0.4, 0.2)
    paint(pen, '#d9604c')
    pen.restore()
    side()
    paint(pen, null, line(tin), weight)
    // The wire handle, flipped up over the front.
    pen.beginPath()
    pen.moveTo(-0.34, -0.06)
    pen.quadraticCurveTo(0, -0.32, 0.34, -0.06)
    paint(pen, null, shade(tin, 0.5), weight * 1.5)
    for (const lug of [-0.34, 0.34]) {
      ellipse(pen, lug, -0.06, 0.03, 0.03)
      paint(pen, shade(tin, 0.5))
    }
  },
  mushroom(pen, weight) {
    const red = '#e2574c'
    ellipse(pen, 0, 0.055, 0.44, 0.075)
    paint(pen, '#f7e9cc', line('#c9b48f'), weight)
    const cap = () => {
      pen.beginPath()
      pen.moveTo(-0.48, 0.05)
      pen.bezierCurveTo(-0.46, -0.44, 0.46, -0.44, 0.48, 0.05)
      pen.quadraticCurveTo(0, -0.03, -0.48, 0.05)
    }
    cap()
    paint(pen, red, line(red), weight)
    pen.save()
    cap()
    pen.clip()
    for (const [spotX, spotY, radius] of [[-0.2, -0.15, 0.085], [0.09, -0.24, 0.07], [0.29, -0.08, 0.065], [-0.01, -0.05, 0.045], [-0.39, -0.02, 0.05], [0.13, 0.03, 0.035]] as const) {
      ellipse(pen, spotX, spotY, radius, radius * 0.85)
      paint(pen, '#fff3dc')
    }
    pen.restore()
  },
  teapot(pen, weight) {
    const china = '#f8ead0'
    const glaze = '#5f97bd'
    // Handle behind, spout in front.
    ellipse(pen, -0.29, -0.2, 0.11, 0.12)
    paint(pen, null, line(china), 0.06 + weight * 2)
    paint(pen, null, china, 0.06)
    pen.beginPath()
    traceSmooth(pen, [[0.2, -0.05], [0.36, -0.14], [0.43, -0.36], [0.53, -0.4], [0.5, -0.3], [0.44, -0.12], [0.3, 0]])
    paint(pen, china, line(china), weight)
    ellipse(pen, 0, 0.03, 0.2, 0.045)
    paint(pen, shade(china, 0.15), line(china), weight)
    ellipse(pen, 0, -0.19, 0.31, 0.23)
    paint(pen, china, line(china), weight)
    pen.save()
    pen.clip()
    pen.fillStyle = glaze
    pen.fillRect(-0.4, -0.25, 0.8, 0.1)
    for (let dot = -3; dot <= 3; dot += 1) {
      ellipse(pen, dot * 0.1, -0.2, 0.022, 0.022)
      paint(pen, china)
    }
    pen.restore()
    ellipse(pen, 0, -0.4, 0.17, 0.05)
    paint(pen, glaze, line(glaze), weight)
    ellipse(pen, 0, -0.47, 0.05, 0.05)
    paint(pen, '#e2574c', line('#e2574c'), weight)
  },
  lantern(pen, weight) {
    const cap = '#6b4152'
    const halo = pen.createRadialGradient(0, -0.3, 0.05, 0, -0.3, 0.62)
    halo.addColorStop(0, 'rgba(255,214,120,0.5)')
    halo.addColorStop(1, 'rgba(255,214,120,0)')
    pen.fillStyle = halo
    pen.fillRect(-0.7, -0.95, 1.4, 1.3)
    pen.beginPath()
    pen.arc(0, -0.6, 0.07, Math.PI, TAU)
    paint(pen, null, line(cap), weight * 1.6)
    const glow = pen.createRadialGradient(0, -0.3, 0.02, 0, -0.3, 0.3)
    glow.addColorStop(0, '#fff8cf')
    glow.addColorStop(0.55, '#ffc85a')
    glow.addColorStop(1, '#f0903f')
    ellipse(pen, 0, -0.3, 0.26, 0.25)
    paint(pen, glow, line('#f0903f'), weight)
    // Paper ribs.
    pen.beginPath()
    for (const squeeze of [0.45, 0.8]) {
      pen.moveTo(0, -0.55)
      pen.ellipse(0, -0.3, 0.26 * squeeze, 0.25, 0, -Math.PI / 2, Math.PI / 2)
      pen.ellipse(0, -0.3, 0.26 * squeeze, 0.25, 0, Math.PI / 2, Math.PI * 1.5)
    }
    paint(pen, null, 'rgba(214,112,40,0.55)', weight * 0.8)
    for (const capY of [-0.6, -0.08]) {
      pen.beginPath()
      pen.roundRect(-0.14, capY, 0.28, 0.08, 0.025)
      paint(pen, cap, line(cap), weight)
    }
  },
  crown(pen, weight) {
    const straw = '#e0bd5e'
    const reed = '#74b062'
    // Reed leaves, then bulrushes, standing up from a woven band.
    for (const [rootX, lean] of [[-0.19, -0.2], [0.19, 0.2], [-0.06, -0.05], [0.07, 0.07]] as const) {
      pen.beginPath()
      pen.moveTo(rootX - 0.04, 0)
      pen.quadraticCurveTo(rootX + lean * 0.3, -0.2, rootX + lean, -0.36)
      pen.quadraticCurveTo(rootX + lean * 0.5 + 0.04, -0.18, rootX + 0.04, 0)
      pen.closePath()
      paint(pen, reed, line(reed), weight)
    }
    for (const [rootX, tall] of [[-0.27, 0.3], [-0.13, 0.43], [0.01, 0.52], [0.14, 0.43], [0.27, 0.3]] as const) {
      const topX = rootX * 1.25
      pen.beginPath()
      pen.moveTo(rootX, 0)
      pen.lineTo(topX, -tall - 0.07)
      paint(pen, null, line(reed), weight * 1.6)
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
}

export function drawHat({ pen, weight }: Ink, spec: BodySpec, hat: Exclude<CreatureLook['hat'], 'none'>) {
  const scale = spec.hat.width / 0.6
  pen.save()
  pen.translate(spec.hat.x, spec.hat.y)
  pen.rotate(spec.hat.tilt)
  pen.scale(scale, scale)
  HATS[hat](pen, weight / scale)
  pen.restore()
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
