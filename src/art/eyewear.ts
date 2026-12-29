import type { CreatureLook } from '../game/creature.ts'
import { spanAt, type BodySpec, type Ink } from './bodies.ts'
import { TAU, alpha, ellipse, mix, paint, shade } from './shared.ts'
import { dyeOf, glow, printAlong, printOn, pulse, traceStar, type Dye } from './wardrobe.ts'

/**
 * Glasses and masks are drawn in "face space": (0, 0) midway between the eyes, which sit at (-gap, 0) and
 * (gap, 0), scaled as the face is. They go on after the face each frame, so they follow every look and blink.
 */
type Eyewear = Exclude<CreatureLook['eyes'], 'none'>

export const EYEWEAR_CLASSICS: Record<Eyewear, string> = {
  specs: '#4a8f86', patch: '#5a3f33', sunglasses: '#5a3a6e', goggles: '#5a6ad6', hearts: '#e84a6f', monocle: '#d9a53a',
  stars: '#f2b72e', snorkel: '#3fb8c9', mothmask: '#d9c7a3', visor: '#6ff2e0', prism: '#e8c66a',
}

/** What the painters share: where the eyes are and how far the head reaches at eye level. */
interface FaceSpace { pen: CanvasRenderingContext2D; weight: number; dye: Dye; gap: number; back: number; front: number; clock: number }

/** A rim: the dye's colour over a darker outline. */
function rim({ pen, weight, dye }: FaceSpace, width: number, colour = dye.main) {
  paint(pen, null, dye.line, width + weight * 1.6)
  paint(pen, null, colour, width)
  // Tortoiseshell flecks, stripes or dots along the frame, or the bright edge of metal.
  printAlong(pen, dye, width)
}

function strap(space: FaceSpace, width: number, backY = -0.02, frontY = -0.02) {
  const { pen, back, front } = space
  pen.lineCap = 'butt'
  pen.beginPath()
  pen.moveTo(back, backY)
  pen.lineTo(front, frontY)
  rim(space, width, space.dye.shade(0.18))
  pen.lineCap = 'round'
}

/** A glint across a lens. */
function shine(pen: CanvasRenderingContext2D, x: number, y: number, size: number) {
  pen.beginPath()
  pen.moveTo(x - size * 0.5, y - size * 0.1)
  pen.lineTo(x - size * 0.1, y - size * 0.55)
  paint(pen, null, '#ffffffcc', size * 0.22)
}

function traceHeart(pen: CanvasRenderingContext2D, x: number, y: number, size: number) {
  pen.beginPath()
  pen.moveTo(x, y + size * 0.95)
  pen.bezierCurveTo(x - size * 1.7, y - size * 0.1, x - size * 0.75, y - size * 1.35, x, y - size * 0.45)
  pen.bezierCurveTo(x + size * 0.75, y - size * 1.35, x + size * 1.7, y - size * 0.1, x, y + size * 0.95)
  pen.closePath()
}

const PAINTERS: Record<Eyewear, (space: FaceSpace) => void> = {
  specs(space) {
    const { pen, gap, back } = space
    pen.beginPath()
    pen.moveTo(-gap - 0.115, -0.02)
    pen.lineTo(back, -0.05)
    pen.moveTo(-gap + 0.115, -0.03)
    pen.quadraticCurveTo(0, -0.09, gap - 0.115, -0.03)
    rim(space, 0.022)
    for (const side of [-1, 1]) {
      ellipse(pen, side * gap, 0, 0.115, 0.115)
      paint(pen, '#ffffff2e')
      rim(space, 0.026)
      shine(pen, side * gap, 0, 0.12)
    }
  },
  patch(space) {
    const { pen, weight, dye, gap } = space
    strap(space, 0.03, 0.06, -0.2)
    // A stitched patch over the far eye.
    pen.beginPath()
    pen.moveTo(-gap - 0.13, -0.09)
    pen.quadraticCurveTo(-gap, -0.15, -gap + 0.13, -0.09)
    pen.quadraticCurveTo(-gap + 0.14, 0.1, -gap, 0.15)
    pen.quadraticCurveTo(-gap - 0.14, 0.1, -gap - 0.13, -0.09)
    paint(pen, dye.main, dye.line, weight)
    pen.save()
    pen.clip()
    const isPrinted = printOn(pen, dye, null, [-gap - 0.15, -0.16, 0.3, 0.32], 0.085)
    pen.restore()
    if (isPrinted) return
    pen.setLineDash([0.025, 0.03])
    pen.beginPath()
    pen.moveTo(-gap - 0.09, -0.06)
    pen.quadraticCurveTo(-gap, -0.1, -gap + 0.09, -0.06)
    pen.quadraticCurveTo(-gap + 0.095, 0.07, -gap, 0.105)
    pen.quadraticCurveTo(-gap - 0.095, 0.07, -gap - 0.09, -0.06)
    paint(pen, null, dye.trim('#f7ecd6'), weight * 0.9)
    pen.setLineDash([])
  },
  sunglasses(space) {
    const { pen, weight, dye, gap, back } = space
    // The lens is a darker cousin of the frame.
    const lens = mix(dye.main, '#14101c', 0.66)
    pen.beginPath()
    pen.moveTo(-gap - 0.13, -0.06)
    pen.lineTo(back, -0.07)
    pen.moveTo(-gap, -0.08)
    pen.lineTo(gap, -0.08)
    rim(space, 0.04)
    for (const side of [-1, 1]) {
      pen.beginPath()
      pen.roundRect(side * gap - 0.135, -0.1, 0.27, 0.215, [0.05, 0.05, 0.1, 0.1])
      paint(pen, lens, dye.line, weight)
      rim(space, 0.032)
      pen.beginPath()
      pen.roundRect(side * gap - 0.1, -0.068, 0.2, 0.15, [0.03, 0.03, 0.075, 0.075])
      paint(pen, lens)
      shine(pen, side * gap + 0.02, 0.03, 0.15)
    }
  },
  goggles(space) {
    const { pen, dye, gap } = space
    strap(space, 0.075)
    pen.beginPath()
    pen.moveTo(-gap, 0)
    pen.lineTo(gap, 0)
    rim(space, 0.05)
    for (const side of [-1, 1]) {
      ellipse(pen, side * gap, 0, 0.12, 0.125)
      paint(pen, alpha(dye.trim('#a9e4ff'), 0.24))
      rim(space, 0.05)
      ellipse(pen, side * gap, 0, 0.12, 0.125)
      paint(pen, null, dye.light(0.5), 0.012)
      shine(pen, side * gap, 0, 0.11)
    }
  },
  hearts(space) {
    const { pen, dye, gap, back } = space
    pen.beginPath()
    pen.moveTo(-gap - 0.13, -0.04)
    pen.lineTo(back, -0.06)
    pen.moveTo(-gap + 0.1, -0.02)
    pen.lineTo(gap - 0.1, -0.02)
    rim(space, 0.024)
    for (const side of [-1, 1]) {
      traceHeart(pen, side * gap, 0.015, 0.125)
      paint(pen, alpha(dye.light(0.35), 0.42))
      rim(space, 0.034)
      shine(pen, side * gap - 0.02, -0.01, 0.1)
    }
  },
  monocle(space) {
    const { pen, weight, dye, gap } = space
    // A fine chain loops down from the rim to a bead.
    pen.beginPath()
    pen.moveTo(gap + 0.1, 0.08)
    pen.bezierCurveTo(gap + 0.2, 0.3, gap + 0.02, 0.36, gap + 0.09, 0.5)
    paint(pen, null, dye.line, weight * 1.5)
    pen.setLineDash([0.02, 0.022])
    paint(pen, null, dye.light(0.3), weight * 1.1)
    pen.setLineDash([])
    ellipse(pen, gap + 0.09, 0.52, 0.03, 0.03)
    paint(pen, dye.main, dye.line, weight * 0.8)
    ellipse(pen, gap, 0, 0.13, 0.13)
    paint(pen, '#ffffff33')
    rim(space, 0.036)
    ellipse(pen, gap, 0, 0.13, 0.13)
    paint(pen, null, dye.light(0.55), 0.01)
    shine(pen, gap, 0, 0.14)
  },
  stars(space) {
    const { pen, dye, gap, back } = space
    pen.beginPath()
    pen.moveTo(-gap - 0.14, -0.03)
    pen.lineTo(back, -0.06)
    pen.moveTo(-gap + 0.1, -0.02)
    pen.lineTo(gap - 0.1, -0.02)
    rim(space, 0.024)
    for (const side of [-1, 1]) {
      traceStar(pen, side * gap, 0.005, 0.175, 5, 0.6)
      paint(pen, alpha(dye.light(0.4), 0.42))
      rim(space, 0.034)
      shine(pen, side * gap - 0.01, -0.01, 0.1)
    }
  },
  snorkel(space) {
    const { pen, weight, dye, gap, back } = space
    strap(space, 0.06)
    // One wide window for both eyes.
    pen.beginPath()
    pen.roundRect(-gap - 0.15, -0.13, gap * 2 + 0.3, 0.25, 0.1)
    paint(pen, alpha(dye.trim('#a9e4ff'), 0.34))
    rim(space, 0.045)
    shine(pen, -gap, 0, 0.14)
    shine(pen, gap - 0.02, 0.01, 0.1)
    // The pipe runs from the mouth, round the cheek and up past the back of the head.
    const pipeX = Math.min(back + 0.04, -gap - 0.24)
    pen.beginPath()
    pen.moveTo(-0.02, 0.2)
    pen.bezierCurveTo(-gap * 0.6, 0.29, pipeX, 0.3, pipeX, 0.06)
    pen.lineTo(pipeX, -0.44)
    rim(space, 0.06)
    pen.lineCap = 'butt'
    pen.beginPath()
    pen.moveTo(pipeX, -0.33)
    pen.lineTo(pipeX, -0.44)
    paint(pen, null, dye.trim('#f2734f'), 0.06)
    pen.lineCap = 'round'
    ellipse(pen, -0.02, 0.2, 0.045, 0.035)
    paint(pen, dye.shade(0.3), dye.line, weight * 0.8)
  },
  mothmask(space) {
    const { pen, weight, dye, gap } = space
    // Feathery feelers first, then two soft wings with a window for each eye.
    for (const side of [-1, 1]) {
      pen.beginPath()
      pen.moveTo(side * 0.03, -0.1)
      pen.quadraticCurveTo(side * 0.05, -0.3, side * 0.2, -0.36)
      for (let barb = 0; barb < 4; barb += 1) {
        const along = 0.3 + barb * 0.2
        const barbX = side * (0.03 + along * 0.15)
        const barbY = -0.1 - along * 0.26
        pen.moveTo(barbX, barbY)
        pen.lineTo(barbX + side * 0.05, barbY + 0.015)
      }
      paint(pen, null, dye.line, weight * 1.6)
    }
    const wings = () => {
      pen.beginPath()
      for (const side of [-1, 1]) {
        pen.moveTo(0, -0.1)
        pen.bezierCurveTo(side * 0.1, -0.2, side * (gap + 0.16), -0.3, side * (gap + 0.3), -0.2)
        pen.bezierCurveTo(side * (gap + 0.3), -0.04, side * (gap + 0.24), 0.04, side * (gap + 0.17), 0.06)
        pen.bezierCurveTo(side * (gap + 0.22), 0.14, side * (gap + 0.1), 0.2, side * gap, 0.15)
        pen.quadraticCurveTo(side * 0.04, 0.14, 0, 0.07)
        pen.closePath()
        pen.moveTo(side * gap + 0.085, 0)
        pen.ellipse(side * gap, 0, 0.085, 0.09, 0, 0, TAU)
      }
    }
    pen.save()
    wings()
    pen.fillStyle = dye.main
    pen.fill('evenodd')
    pen.clip('evenodd')
    for (const side of [-1, 1]) {
      // A dusky band and an eye-spot on each wing.
      pen.beginPath()
      pen.moveTo(side * (gap + 0.02), -0.26)
      pen.quadraticCurveTo(side * (gap + 0.2), -0.1, side * (gap + 0.06), 0.2)
      paint(pen, null, dye.shade(0.24), 0.05)
      ellipse(pen, side * (gap + 0.2), -0.13, 0.045, 0.045)
      paint(pen, dye.trim('#f7ecd6'), dye.shade(0.45), weight)
      ellipse(pen, side * (gap + 0.2), -0.13, 0.016, 0.016)
      paint(pen, dye.trim('#d9648f'))
      ellipse(pen, side * (gap + 0.07), 0.13, 0.02, 0.02)
      paint(pen, dye.trim('#f7ecd6'))
    }
    pen.restore()
    if (dye.isMetal) {
      pen.save()
      wings()
      pen.clip('evenodd')
      printOn(pen, dye, null, [-gap - 0.3, -0.3, gap * 2 + 0.6, 0.5], 0.1)
      pen.restore()
    }
    wings()
    paint(pen, null, dye.line, weight)
    ellipse(pen, 0, -0.02, 0.03, 0.075)
    paint(pen, dye.shade(0.4), dye.line, weight * 0.8)
  },
  visor(space) {
    const { pen, weight, dye, gap, back, clock } = space
    const frame = '#3a3350'
    const left = -gap - 0.17
    const wide = gap * 2 + 0.34
    pen.beginPath()
    pen.moveTo(left, 0)
    pen.lineTo(back, -0.03)
    paint(pen, null, shade(frame, 0.5), 0.06 + weight * 1.6)
    paint(pen, null, frame, 0.06)
    glow(pen, 0, 0, wide * 0.75, dye.light(0.2), 0.3 * pulse(clock, 1.3, 0.75))
    const band = () => {
      pen.beginPath()
      pen.roundRect(left, -0.095, wide, 0.19, 0.09)
    }
    band()
    paint(pen, alpha(dye.main, 0.62), shade(frame, 0.5), weight)
    pen.save()
    band()
    pen.clip()
    // A soft bar of light slides slowly along the glass.
    if (!dye.isClassic) {
      pen.beginPath()
      for (let step = 0; step <= 24; step += 1) pen.lineTo(left + (step / 24) * wide, Math.sin(step * 0.75 - clock * 1.4) * 0.04 * Math.sin((step / 24) * Math.PI))
      paint(pen, null, alpha(dye.light(0.85), 0.9), 0.026)
      pen.restore()
      band()
      paint(pen, null, frame, 0.03)
      return
    }
    const sweep = left + ((clock * 0.22) % 1) * (wide + 0.4) - 0.2
    const light = pen.createLinearGradient(sweep - 0.16, 0, sweep + 0.16, 0)
    light.addColorStop(0, alpha(dye.light(0.8), 0))
    light.addColorStop(0.5, alpha(dye.light(0.8), 0.6))
    light.addColorStop(1, alpha(dye.light(0.8), 0))
    pen.fillStyle = light
    pen.fillRect(left, -0.1, wide, 0.2)
    pen.fillStyle = alpha(dye.light(0.85), 0.5)
    pen.fillRect(left, -0.075, wide, 0.022)
    pen.restore()
    band()
    paint(pen, null, frame, 0.03)
  },
  prism(space) {
    const { pen, weight, dye, gap, back, clock } = space
    // Black, white and classic split light into the whole rainbow; a dye keeps to its own part of it.
    const centre = dye.isClassic || dye.hue === null ? null : dye.hue
    const hueAt = (step: number) => (centre === null ? (step * 60 + clock * 14) % 360 : centre + Math.sin(step * 1.05 + clock * 0.5) * 38)
    // Soft patches of colour thrown onto the cheeks and out in front.
    for (let patch = 0; patch < 5; patch += 1) {
      const drift = clock * 0.45 + patch * 1.26
      const patchX = (patch - 1.6) * 0.17 + Math.sin(drift) * 0.05
      const patchY = 0.22 + (patch % 2) * 0.09 + Math.cos(drift * 0.8) * 0.03
      const light = pen.createRadialGradient(patchX, patchY, 0, patchX, patchY, 0.15)
      light.addColorStop(0, `hsla(${hueAt(patch * 1.3)},95%,70%,0.5)`)
      light.addColorStop(1, `hsla(${hueAt(patch * 1.3)},95%,70%,0)`)
      pen.fillStyle = light
      pen.fillRect(patchX - 0.15, patchY - 0.15, 0.3, 0.3)
    }
    pen.beginPath()
    pen.moveTo(-gap - 0.13, -0.03)
    pen.lineTo(back, -0.06)
    pen.moveTo(-gap + 0.11, -0.02)
    pen.lineTo(gap - 0.11, -0.02)
    rim(space, 0.024)
    for (const side of [-1, 1]) {
      // A six-sided crystal, each facet its own colour, clear enough for the eye to show.
      const corner = (index: number): [number, number] => [side * gap + Math.cos((index * TAU) / 6) * 0.14, Math.sin((index * TAU) / 6) * 0.14]
      for (let facet = 0; facet < 6; facet += 1) {
        pen.beginPath()
        pen.moveTo(side * gap, -0.02)
        pen.lineTo(...corner(facet))
        pen.lineTo(...corner(facet + 1))
        pen.closePath()
        paint(pen, `hsla(${hueAt(facet + (side + 1) * 1.5)},90%,${facet % 2 === 0 ? 72 : 64}%,0.5)`, '#ffffff66', weight * 0.6)
      }
      pen.beginPath()
      for (let index = 0; index < 6; index += 1) pen.lineTo(...corner(index))
      pen.closePath()
      rim(space, 0.03)
      shine(pen, side * gap - 0.01, -0.01, 0.12)
    }
  },
}

/** Draws what a creature wears over its eyes. `gaze` is how far the face has dropped to look down. */
export function drawEyewear(ink: Ink, spec: BodySpec, look: CreatureLook, gaze: number, time: number, isCalm: boolean) {
  if (look.eyes === 'none') return
  const { pen } = ink
  const { x: faceX, y: faceY, scale, gap } = spec.face
  const head = spanAt(spec, faceY)
  pen.save()
  pen.translate(faceX, faceY + gaze)
  pen.scale(scale, scale)
  PAINTERS[look.eyes]({
    pen, weight: ink.weight / scale, dye: dyeOf(look, 'eyes', EYEWEAR_CLASSICS[look.eyes]), gap,
    back: (head.left - faceX) / scale + 0.01, front: (head.right - faceX) / scale - 0.01, clock: isCalm ? 0 : time,
  })
  pen.restore()
}
