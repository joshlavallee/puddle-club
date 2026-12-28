import { createRandom, type Random } from '../game/random.ts'
import { FONT, INK, LANTERN, TAU, alpha, ellipse, paint, shade } from './shared.ts'

/** The dusk pond that every scene looks out on, and the splashes, name tags and markers they share. */

export const DUSK = {
  skyTop: '#2a2150', skyMid: '#5b3b78', skyLow: '#c66a80', glow: '#f7b486',
  waterTop: '#d98f7d', water: '#2f7f88', waterDeep: '#173f58',
  hillFar: '#6a4a85', hillMid: '#4d3670', hillNear: '#3a2a5c',
}

/** The sky from the top of the canvas down to the horizon, with a low moon and a few early stars. */
export function paintSky(pen: CanvasRenderingContext2D, width: number, horizon: number, random: Random, moonX: number | null = 0.8) {
  const sky = pen.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, DUSK.skyTop)
  sky.addColorStop(0.5, DUSK.skyMid)
  sky.addColorStop(0.86, DUSK.skyLow)
  sky.addColorStop(1, DUSK.glow)
  pen.fillStyle = sky
  pen.fillRect(0, 0, width, horizon + 1)
  for (let star = 0; star < Math.round(width / 26); star += 1) {
    const radius = 0.5 + random() * 1.1
    ellipse(pen, random() * width, random() ** 1.6 * horizon * 0.7, radius, radius)
    paint(pen, `rgba(255,244,214,${(0.25 + random() * 0.5).toFixed(2)})`)
  }
  if (moonX === null) return
  const moonY = horizon * 0.52
  const moonRadius = Math.max(Math.min(width, horizon * 3) * 0.035, 9)
  const halo = pen.createRadialGradient(width * moonX, moonY, moonRadius * 0.5, width * moonX, moonY, moonRadius * 4)
  halo.addColorStop(0, 'rgba(255,232,190,0.35)')
  halo.addColorStop(1, 'rgba(255,232,190,0)')
  pen.fillStyle = halo
  pen.fillRect(width * moonX - moonRadius * 4, moonY - moonRadius * 4, moonRadius * 8, moonRadius * 8)
  ellipse(pen, width * moonX, moonY, moonRadius, moonRadius)
  paint(pen, '#ffeccb')
  ellipse(pen, width * moonX - moonRadius * 0.3, moonY - moonRadius * 0.2, moonRadius * 0.22, moonRadius * 0.18)
  paint(pen, '#f3d6ae')
  ellipse(pen, width * moonX + moonRadius * 0.35, moonY + moonRadius * 0.3, moonRadius * 0.14, moonRadius * 0.12)
  paint(pen, '#f3d6ae')
}

/** Layered paper hills along the horizon, with a few lit windows on the far shore. */
export function paintShore(pen: CanvasRenderingContext2D, width: number, horizon: number, tall: number, random: Random) {
  const layers = [[DUSK.hillFar, 1, 0.9], [DUSK.hillMid, 0.7, 1.7], [DUSK.hillNear, 0.42, 2.9]] as const
  for (const [colour, rise, ripple] of layers) {
    const shift = random() * 10
    pen.beginPath()
    pen.moveTo(0, horizon + 1)
    for (let step = 0; step <= 48; step += 1) {
      const along = step / 48
      const bump = Math.sin(along * ripple * 5 + shift) * 0.5 + Math.sin(along * ripple * 11 + shift * 2) * 0.25 + 0.75
      pen.lineTo(along * width, horizon - tall * rise * (0.35 + bump * 0.45))
    }
    pen.lineTo(width, horizon + 1)
    pen.closePath()
    paint(pen, colour)
  }
  for (let light = 0; light < Math.max(Math.round(width / 150), 3); light += 1) {
    const lightX = random() * width
    pen.fillStyle = alpha(LANTERN, 0.85)
    pen.fillRect(lightX, horizon - tall * (0.08 + random() * 0.16), Math.max(tall * 0.05, 1.5), Math.max(tall * 0.05, 1.5))
  }
}

/** Water from `top` to `bottom`: the last of the sunset near the horizon, deep teal below, with glints. */
export function paintWater(pen: CanvasRenderingContext2D, width: number, top: number, bottom: number, random: Random) {
  const water = pen.createLinearGradient(0, top, 0, bottom)
  water.addColorStop(0, DUSK.waterTop)
  water.addColorStop(Math.min(14 / (bottom - top), 0.2), '#4f8f95')
  water.addColorStop(0.35, DUSK.water)
  water.addColorStop(1, DUSK.waterDeep)
  pen.fillStyle = water
  pen.fillRect(0, top, width, bottom - top + 1)
  const glints = Math.round((width * (bottom - top)) / 5200)
  for (let glint = 0; glint < glints; glint += 1) {
    const depth = random()
    const long = (8 + random() * 26) * (0.4 + depth)
    pen.beginPath()
    pen.roundRect(random() * width - long / 2, top + 3 + depth * depth * (bottom - top - 6), long, 1 + depth * 1.4, 1)
    paint(pen, `rgba(${depth < 0.25 ? '255,214,180' : '170,226,226'},${(0.1 + random() * 0.16).toFixed(2)})`)
  }
}

/** A clump of reeds and bulrushes rooted at (`rootX`, `rootY`). */
export function paintReeds(pen: CanvasRenderingContext2D, rootX: number, rootY: number, tall: number, random: Random, colour = '#2c3a55') {
  for (let blade = 0; blade < 7; blade += 1) {
    const lean = (random() - 0.5) * tall * 0.55
    const reach = tall * (0.45 + random() * 0.55)
    const baseX = rootX + (random() - 0.5) * tall * 0.4
    pen.beginPath()
    pen.moveTo(baseX - tall * 0.025, rootY)
    pen.quadraticCurveTo(baseX + lean * 0.2, rootY - reach * 0.6, baseX + lean, rootY - reach)
    pen.quadraticCurveTo(baseX + lean * 0.4 + tall * 0.03, rootY - reach * 0.5, baseX + tall * 0.025, rootY)
    paint(pen, colour)
    if (blade % 3 !== 0) continue
    pen.save()
    pen.translate(baseX + lean, rootY - reach)
    pen.rotate(lean / tall)
    pen.beginPath()
    pen.roundRect(-tall * 0.035, -tall * 0.02, tall * 0.07, tall * 0.2, tall * 0.035)
    paint(pen, shade('#7c4a2c', 0.35))
    pen.restore()
  }
}

/** A lily pad lying on the water. */
export function paintLilyPad(pen: CanvasRenderingContext2D, padX: number, padY: number, radius: number, turn: number) {
  pen.beginPath()
  pen.moveTo(padX, padY)
  pen.ellipse(padX, padY, radius, radius * 0.36, 0, turn, turn + TAU - 0.6)
  pen.closePath()
  paint(pen, '#3f8f6c', '#2a6a5a', 1)
}

interface Speck { kind: 'drop' | 'ring' | 'puff' | 'spark'; x: number; y: number; speedX: number; speedY: number; age: number; life: number; size: number; colour: string; floor: number }
/** Short-lived bits: water drops and rings for a splash, puffs of lost air, sparks of joy. */
export function createSpecks() {
  let specks: Speck[] = []
  const random = createRandom(77)
  const add = (speck: Speck) => {
    // A cap keeps a pile-up, such as a whole half of the ice falling in at once, cheap.
    if (specks.length < 420) specks.push(speck)
  }
  return {
    /** Water thrown up from (`x`, `y`), with rings spreading on the surface. When calm: a ring and a few low drops. */
    splash(x: number, y: number, size: number, isCalm = false) {
      for (let drop = 0; drop < (isCalm ? 3 : 9); drop += 1) {
        const angle = -Math.PI / 2 + (random() - 0.5) * 1.9
        const speed = size * (2.2 + random() * 2.6) * (isCalm ? 0.45 : 1)
        add({ kind: 'drop', x: x + (random() - 0.5) * size * 0.4, y, speedX: Math.cos(angle) * speed * 0.6, speedY: Math.sin(angle) * speed, age: 0, life: 0.55 + random() * 0.35, size: size * (0.05 + random() * 0.07), colour: '#e6f8fb', floor: y })
      }
      for (let ring = 0; ring < (isCalm ? 1 : 2); ring += 1) add({ kind: 'ring', x, y, speedX: 0, speedY: 0, age: -ring * 0.18, life: 0.9, size: size * 0.5, colour: '#e6f8fb', floor: y })
    },
    ring(x: number, y: number, size: number) {
      add({ kind: 'ring', x, y, speedX: 0, speedY: 0, age: 0, life: 1.1, size, colour: '#e6f8fb', floor: y })
    },
    /** Round puffs drifting off in one direction. */
    puff(x: number, y: number, size: number, towards: number, colour = '#f3e9f5') {
      for (let cloud = 0; cloud < 5; cloud += 1) {
        add({ kind: 'puff', x, y: y + (random() - 0.5) * size * 0.3, speedX: towards * size * (1.4 + random() * 1.8), speedY: -size * (0.2 + random() * 0.9), age: -cloud * 0.03, life: 0.7 + random() * 0.4, size: size * (0.16 + random() * 0.16), colour, floor: Infinity })
      }
    },
    sparks(x: number, y: number, size: number, isCalm = false) {
      const speed = size * (isCalm ? 0.8 : 2.2)
      for (let spark = 0; spark < (isCalm ? 4 : 10); spark += 1) {
        const angle = random() * TAU
        add({ kind: 'spark', x, y, speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed - speed * 0.45, age: 0, life: 0.6 + random() * 0.5, size: size * (0.07 + random() * 0.07), colour: spark % 2 === 0 ? LANTERN : '#fff4d6', floor: Infinity })
      }
    },
    draw(pen: CanvasRenderingContext2D, delta: number) {
      for (const speck of specks) {
        speck.age += delta
        if (speck.age < 0) continue
        const spent = speck.age / speck.life
        if (speck.kind === 'ring') {
          pen.beginPath()
          pen.ellipse(speck.x, speck.y, speck.size * (0.5 + spent * 1.5), speck.size * (0.14 + spent * 0.4), 0, 0, TAU)
          paint(pen, null, alpha(speck.colour, 0.7 * (1 - spent)), Math.max(speck.size * 0.07, 1))
          continue
        }
        speck.x += speck.speedX * delta
        speck.y += speck.speedY * delta
        if (speck.kind === 'drop') speck.speedY += speck.size * 150 * delta
        if (speck.kind === 'puff') {
          speck.speedX *= 1 - 2.2 * delta
          ellipse(pen, speck.x, speck.y, speck.size * (0.6 + spent), speck.size * (0.6 + spent) * 0.85)
          paint(pen, alpha(speck.colour, 0.8 * (1 - spent)))
        } else if (speck.y <= speck.floor + 1) {
          const radius = speck.size * (speck.kind === 'spark' ? 1 - spent : 1)
          ellipse(pen, speck.x, speck.y, radius, radius * (speck.kind === 'drop' ? 1.25 : 1))
          paint(pen, alpha(speck.colour, speck.kind === 'drop' ? 0.9 : 1 - spent * 0.6))
        }
      }
      specks = specks.filter((speck) => speck.age < speck.life)
    },
  }
}

const widths = new Map<string, number>()
export interface Tag { name: string; x: number; y: number; isPlayer: boolean }
/**
 * Writes names on little plaques centred under (x, y). The player's goes first; any that would cover
 * one already written is left out, so a crowd stays readable.
 */
export function drawTags(pen: CanvasRenderingContext2D, tags: Tag[], fontSize: number, canvasWidth: number) {
  const font = `${Math.round(fontSize)}px ${FONT}`
  pen.font = font
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  const taken: { left: number; right: number; top: number; bottom: number }[] = []
  const tall = fontSize * 1.5
  const ordered = [...tags].sort((first, second) => Number(second.isPlayer) - Number(first.isPlayer) || second.y - first.y)
  for (const tag of ordered) {
    const key = `${font}|${tag.name}`
    let wide = widths.get(key)
    if (wide === undefined) {
      wide = pen.measureText(tag.name).width
      widths.set(key, wide)
    }
    const half = wide / 2 + fontSize * 0.55
    const middle = Math.min(Math.max(tag.x, half + 2), canvasWidth - half - 2)
    const box = { left: middle - half, right: middle + half, top: tag.y, bottom: tag.y + tall }
    if (taken.some((other) => box.left < other.right + 2 && box.right > other.left - 2 && box.top < other.bottom + 1 && box.bottom > other.top - 1)) continue
    taken.push(box)
    pen.beginPath()
    pen.roundRect(box.left, box.top, half * 2, tall, tall / 2)
    paint(pen, tag.isPlayer ? LANTERN : alpha(INK, 0.62), tag.isPlayer ? INK : null, 1.5)
    pen.fillStyle = tag.isPlayer ? INK : '#fff4e2'
    pen.fillText(tag.name, middle, tag.y + tall / 2 + fontSize * 0.06)
  }
}

/** A glowing ring on the ground under the player's own creature. Drawn before the creature. */
export function drawPlayerRing(pen: CanvasRenderingContext2D, x: number, y: number, size: number, time: number, isCalm: boolean) {
  const pulse = isCalm ? 0.5 : 0.5 + Math.sin(time * 4) * 0.5
  ellipse(pen, x, y, size * (0.5 + pulse * 0.04), size * (0.15 + pulse * 0.012))
  paint(pen, alpha(LANTERN, 0.28), LANTERN, Math.max(size * 0.045, 1.5))
}

/** A bobbing arrow above the player's own creature. Drawn after everything else. */
export function drawPlayerArrow(pen: CanvasRenderingContext2D, x: number, y: number, size: number, time: number, isCalm: boolean) {
  const tipY = y - (isCalm ? 0 : Math.abs(Math.sin(time * 3.2)) * size * 0.25)
  pen.beginPath()
  pen.moveTo(x, tipY)
  pen.lineTo(x - size * 0.5, tipY - size * 0.62)
  pen.quadraticCurveTo(x, tipY - size * 0.46, x + size * 0.5, tipY - size * 0.62)
  pen.closePath()
  pen.lineJoin = 'round'
  paint(pen, LANTERN, INK, Math.max(size * 0.1, 1.5))
}

/** A tick or a cross in a round badge. */
export function drawBadge(pen: CanvasRenderingContext2D, badgeX: number, badgeY: number, radius: number, isRight: boolean) {
  ellipse(pen, badgeX, badgeY, radius, radius)
  paint(pen, isRight ? '#2fae82' : '#e0577c', INK, Math.max(radius * 0.12, 1.2))
  pen.beginPath()
  if (isRight) {
    pen.moveTo(badgeX - radius * 0.48, badgeY + radius * 0.02)
    pen.lineTo(badgeX - radius * 0.14, badgeY + radius * 0.36)
    pen.lineTo(badgeX + radius * 0.5, badgeY - radius * 0.36)
  } else {
    pen.moveTo(badgeX - radius * 0.38, badgeY - radius * 0.38)
    pen.lineTo(badgeX + radius * 0.38, badgeY + radius * 0.38)
    pen.moveTo(badgeX + radius * 0.38, badgeY - radius * 0.38)
    pen.lineTo(badgeX - radius * 0.38, badgeY + radius * 0.38)
  }
  paint(pen, null, '#ffffff', radius * 0.26)
}
