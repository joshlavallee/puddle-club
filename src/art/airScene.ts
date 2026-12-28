import { CLOUDS, type AirView } from '../game/hotAir.ts'
import { createRandom } from '../game/random.ts'
import type { Seat } from '../game/rules.ts'
import { drawCreatureWith } from './creature.ts'
import { createSpecks, drawPlayerArrow, drawTags, paintReeds, paintShore, paintSky, paintWater, type Tag } from './scenery.ts'
import {
  FONT, INK, LANTERN, TAU, clamp, createLayer, createStamps, drawLayer, drawStamp, easeOut, ellipse, follow, hashText, lerp, paint, pixelScale, shade,
  tint, traceSmooth, type Point,
} from './shared.ts'
import type { Mood, Scene } from './types.ts'

/** Where everything sits for one canvas size. `unit` is the radius of a balloon. */
interface Layout {
  width: number; height: number; horizon: number; waterY: number; cloudY: number; unit: number; spacing: number
  /** On a narrow screen the balloons overlap in two rows, near and far, and are squatter, so the pilots stay big. */
  isPacked: boolean
  /** How tall the envelope is drawn: 1 is full height. */
  squat: number
}
function layoutOf(width: number, height: number): Layout {
  // Side by side, a whole balloon fits above the cloud bank. If that would make the pilots tiny, pack them instead.
  const roomy = Math.min((width / 8.2) * 0.43, height * 0.059)
  const isPacked = roomy * PILOT < 32
  const unit = isPacked ? 32 / PILOT : roomy
  const squat = isPacked ? 0.8 : 1
  const tallest = unit * topOf(squat) * OWN_SCALE
  return {
    width, height, unit, isPacked, squat, horizon: height * 0.64, waterY: height * 0.72,
    // When packed, the top of a balloon that has arrived pokes off the canvas, to leave more sky to climb through.
    cloudY: Math.max(height * 0.2, isPacked ? tallest * 0.7 : tallest + 5), spacing: Math.min(width / 8, unit * 3.9),
  }
}

/** The player's own balloon is a little bigger than the rest. */
const OWN_SCALE = 1.16

// A balloon is drawn in units of its radius, with (0, 0) at the bottom of the basket.
const ENVELOPE: readonly Point[] = [[0, -3.8], [0.62, -3.66], [0.97, -3.2], [1, -2.72], [0.8, -2.2], [0.46, -1.76], [0.3, -1.5], [-0.3, -1.5], [-0.46, -1.76], [-0.8, -2.2], [-1, -2.72], [-0.97, -3.2], [-0.62, -3.66]]
const BOX = { left: -1.3, top: -4.15, width: 2.6, height: 4.35 }
/** The basket is shallow, so the pilot shows from the waist up; the ropes are long, to clear the tallest hat. */
const RIM = -0.3
const MOUTH = -1.64
const PILOT = 0.86
/** How far above the basket's foot the top of the envelope is, in units. */
const topOf = (squat: number) => -MOUTH + 2.3 * squat

type Pattern = (pen: CanvasRenderingContext2D, accent: string, other: string) => void
/** Eight balloons, each its own colour and pattern. The pattern is painted inside the envelope's outline. */
const BALLOONS: readonly { base: string; accent: string; other: string; pattern: Pattern }[] = [
  // Tall gores, like slices of an orange.
  { base: '#f0705a', accent: '#fde6c2', other: '#f6b03c', pattern(pen, accent) {
    for (const [reach, colour] of [[0.78, accent], [0.52, '#f0705a'], [0.26, accent]] as const) {
      ellipse(pen, 0, -2.75, reach, 1.5)
      paint(pen, colour)
    }
  } },
  // Two hoops.
  { base: '#2fa8a0', accent: '#fde6c2', other: '#1c7f84', pattern(pen, accent, other) {
    for (const [bandY, colour, wide] of [[-3.1, accent, 0.3], [-2.4, other, 0.2]] as const) {
      pen.beginPath()
      pen.moveTo(-1.2, bandY - 0.1)
      pen.quadraticCurveTo(0, bandY + 0.25, 1.2, bandY - 0.1)
      paint(pen, null, colour, wide)
    }
  } },
  // A zigzag belt.
  { base: '#f4c24d', accent: '#8d4f9e', other: '#fff1cf', pattern(pen, accent, other) {
    for (const [shift, colour, wide] of [[0, accent, 0.2], [0.38, other, 0.11]] as const) {
      pen.beginPath()
      for (let point = 0; point <= 8; point += 1) pen.lineTo(-1.2 + point * 0.3, -2.95 + shift + (point % 2) * 0.36)
      pen.lineJoin = 'miter'
      paint(pen, null, colour, wide)
      pen.lineJoin = 'round'
    }
  } },
  // Polka dots.
  { base: '#8d5bb5', accent: '#fde6c2', other: '#f29bb8', pattern(pen, accent, other) {
    for (let row = 0; row < 6; row += 1) {
      for (let column = -2; column <= 2; column += 1) {
        ellipse(pen, column * 0.52 + (row % 2) * 0.26, -3.6 + row * 0.4, 0.12, 0.12)
        paint(pen, (row + column) % 3 === 0 ? other : accent)
      }
    }
  } },
  // Patchwork, stitched.
  { base: '#77b85c', accent: '#f6b03c', other: '#3f8f6c', pattern(pen, accent, other) {
    const patches = [accent, other, '#fde6c2', '#e36a94', other, accent, '#fde6c2', other, accent]
    patches.forEach((colour, index) => {
      const patchX = -0.95 + (index % 3) * 0.66 + (Math.floor(index / 3) % 2) * 0.2
      const patchY = -3.7 + Math.floor(index / 3) * 0.66
      pen.beginPath()
      pen.roundRect(patchX, patchY, 0.5, 0.5, 0.06)
      paint(pen, colour)
      pen.setLineDash([0.08, 0.07])
      paint(pen, null, shade(colour, 0.35), 0.03)
      pen.setLineDash([])
    })
  } },
  // Rows of scallops, like scales.
  { base: '#5fa8dd', accent: '#d5ecfb', other: '#3b7fc0', pattern(pen, accent, other) {
    for (let row = 0; row < 7; row += 1) {
      pen.beginPath()
      for (let column = -3; column <= 3; column += 1) {
        const scaleX = column * 0.4 + (row % 2) * 0.2
        pen.moveTo(scaleX - 0.2, -3.65 + row * 0.32)
        pen.arc(scaleX, -3.65 + row * 0.32, 0.2, Math.PI, 0, true)
      }
      paint(pen, null, row % 2 === 0 ? accent : other, 0.06)
    }
  } },
  // Harlequin diamonds.
  { base: '#e36a94', accent: '#fde6c2', other: '#b8437a', pattern(pen, accent, other) {
    for (let row = 0; row < 5; row += 1) {
      for (let column = -2; column <= 2; column += 1) {
        const middleX = column * 0.5 + (row % 2) * 0.25
        const middleY = -3.55 + row * 0.46
        pen.beginPath()
        pen.moveTo(middleX, middleY - 0.23)
        pen.lineTo(middleX + 0.125, middleY)
        pen.lineTo(middleX, middleY + 0.23)
        pen.lineTo(middleX - 0.125, middleY)
        pen.closePath()
        paint(pen, row % 2 === 0 ? accent : other)
      }
    }
  } },
  // Slanting candy stripes.
  { base: '#f7ead2', accent: '#d9604c', other: '#2fa8a0', pattern(pen, accent, other) {
    for (let stripe = 0; stripe < 7; stripe += 1) {
      pen.beginPath()
      pen.moveTo(-1.3, -3.9 + stripe * 0.5)
      pen.lineTo(1.3, -4.6 + stripe * 0.5)
      paint(pen, null, stripe % 2 === 0 ? accent : other, stripe % 2 === 0 ? 0.17 : 0.07)
    }
  } },
]

const WICKER = '#b9803f'
/** The envelope, ropes and the inside of the basket: everything that goes behind the pilot. */
function paintBalloon(pen: CanvasRenderingContext2D, index: number, weight: number, squat: number) {
  const { base, accent, other, pattern } = BALLOONS[index % BALLOONS.length] as (typeof BALLOONS)[number]
  const line = shade(base, 0.55)
  pen.beginPath()
  for (const side of [-1, 1]) {
    pen.moveTo(side * 0.4, RIM)
    pen.lineTo(side * 0.27, MOUTH)
    pen.moveTo(side * 0.14, RIM)
    pen.lineTo(side * 0.1, MOUTH)
  }
  paint(pen, null, shade(WICKER, 0.45), weight * 0.9)
  pen.beginPath()
  pen.roundRect(-0.45, RIM - 0.02, 0.9, 0.26, 0.06)
  paint(pen, shade(WICKER, 0.55))
  // The envelope is drawn with its mouth at -1.5, then lifted onto the ropes and squashed if need be.
  pen.translate(0, MOUTH)
  pen.scale(1, squat)
  pen.translate(0, 1.5)

  const outline = () => {
    pen.beginPath()
    traceSmooth(pen, ENVELOPE)
  }
  outline()
  paint(pen, base, line, weight)
  pen.save()
  outline()
  pen.clip()
  pattern(pen, accent, other)
  // Paper-cut shading: a darker far side and foot, and a pale glint.
  const shadow = pen.createLinearGradient(-1, 0, 1, 0)
  shadow.addColorStop(0.45, 'rgba(42,27,61,0)')
  shadow.addColorStop(1, 'rgba(42,27,61,0.34)')
  pen.fillStyle = shadow
  pen.fillRect(-1.2, -4, 2.4, 2.6)
  const foot = pen.createLinearGradient(0, -2.3, 0, -1.5)
  foot.addColorStop(0, 'rgba(42,27,61,0)')
  foot.addColorStop(1, 'rgba(42,27,61,0.3)')
  pen.fillStyle = foot
  pen.fillRect(-1.2, -2.3, 2.4, 0.9)
  ellipse(pen, -0.48, -3.15, 0.17, 0.36, 0.45)
  paint(pen, 'rgba(255,255,255,0.3)')
  pen.restore()
  outline()
  paint(pen, null, line, weight)
  // The mouth of the balloon.
  pen.beginPath()
  pen.roundRect(-0.33, -1.56, 0.66, 0.13, 0.05)
  paint(pen, shade(base, 0.35), line, weight)
}

/** The front of the basket, which goes over the pilot's feet. */
function paintBasket(pen: CanvasRenderingContext2D, weight: number) {
  const front = () => {
    pen.beginPath()
    pen.moveTo(-0.47, RIM)
    pen.lineTo(0.47, RIM)
    pen.quadraticCurveTo(0.45, -0.06, 0.36, 0)
    pen.lineTo(-0.36, 0)
    pen.quadraticCurveTo(-0.45, -0.06, -0.47, RIM)
    pen.closePath()
  }
  front()
  paint(pen, WICKER, shade(WICKER, 0.55), weight)
  pen.save()
  front()
  pen.clip()
  pen.beginPath()
  for (let weave = -5; weave <= 5; weave += 1) {
    pen.moveTo(weave * 0.11, RIM)
    pen.lineTo(weave * 0.11 * 0.85, 0)
  }
  for (const rowY of [-0.2, -0.1]) {
    pen.moveTo(-0.5, rowY)
    pen.lineTo(0.5, rowY)
  }
  paint(pen, null, shade(WICKER, 0.3), weight * 0.7)
  pen.restore()
  pen.beginPath()
  pen.roundRect(-0.52, RIM - 0.07, 1.04, 0.14, 0.07)
  paint(pen, tint(WICKER, 0.3), shade(WICKER, 0.55), weight)
}

/** A row of round puffs, one layer of cloud, thinning away to nothing underneath. `colour` is "red,green,blue". */
function paintPuffs(pen: CanvasRenderingContext2D, width: number, baseY: number, puff: number, colour: string, seed: number) {
  const random = createRandom(seed)
  pen.beginPath()
  for (let puffX = -puff; puffX < width + puff; puffX += puff * (0.7 + random() * 0.5)) {
    const radius = puff * (0.55 + random() * 0.55)
    pen.moveTo(puffX + radius, baseY - radius * 0.5)
    pen.arc(puffX, baseY - radius * 0.5, radius, 0, TAU)
  }
  paint(pen, `rgb(${colour})`)
  const fade = pen.createLinearGradient(0, baseY - puff * 0.55, 0, baseY + puff * 1.1)
  fade.addColorStop(0, `rgba(${colour},1)`)
  fade.addColorStop(0.3, `rgba(${colour},0.9)`)
  fade.addColorStop(1, `rgba(${colour},0)`)
  pen.fillStyle = fade
  pen.fillRect(0, baseY - puff * 0.55, width, puff * 1.65)
}

function paintBackdrop(pen: CanvasRenderingContext2D, { width, height, horizon, cloudY, unit }: Layout) {
  const random = createRandom(12)
  paintSky(pen, width, horizon, random, 0.9)
  // The far side of the cloud bank that the race ends on.
  paintPuffs(pen, width, cloudY + unit * 0.1, unit * 0.95, '164,126,176', 3)
  paintPuffs(pen, width, cloudY + unit * 0.5, unit * 0.85, '222,178,196', 4)
  paintShore(pen, width, horizon, height * 0.05, random)
  paintWater(pen, width, horizon, height, random)
  paintReeds(pen, width * 0.015, horizon + height * 0.07, height * 0.13, random)
  paintReeds(pen, width * 0.99, horizon + height * 0.05, height * 0.11, random)
}

interface Flyer {
  height: number
  seed: number
  leaks: number
  right: number
  puffedAt: number
  burnedAt: number
  /** When it hit the water or reached the clouds, in scene time, or null. */
  sunkAt: number | null
  landedAt: number | null
}

export function createAirScene(): Scene<AirView> {
  let layout = layoutOf(1, 1)
  const backdrop = createLayer((pen) => paintBackdrop(pen, layout))
  // The near wisps of the cloud bank, which baskets settle into.
  const wisps = createLayer((pen, width, height) => {
    paintPuffs(pen, width, height * 0.47, height * 0.18, '255,236,228', 6)
  })
  const stamps = createStamps(40)
  const specks = createSpecks()
  const flyers = new Map<string, Flyer>()
  let seatsSeen: readonly Seat[] = []
  let seatOf = new Map<string, Seat>()

  return {
    draw({ pen, width, height, time, delta, view, seats, playerId, isCalm }) {
      if (layout.width !== width || layout.height !== height) layout = layoutOf(width, height)
      if (seats !== seatsSeen) {
        seatsSeen = seats
        seatOf = new Map(seats.map((seat) => [seat.id, seat]))
      }
      const { unit, waterY, cloudY, spacing } = layout
      const scale = pixelScale(pen)
      drawLayer(pen, backdrop(width, height, scale))

      // A few small clouds drift across the middle of the sky.
      for (let cloud = 0; cloud < 3; cloud += 1) {
        const drift = ((isCalm ? 0 : time * (4 + cloud * 2)) + cloud * width * 0.41) % (width + unit * 6) - unit * 3
        const cloudHeight = lerp(cloudY + unit * 2.4, waterY - unit * 3.4, cloud / 2.4)
        pen.beginPath()
        for (const [offset, radius] of [[-1, 0.5], [-0.3, 0.75], [0.5, 0.6], [1.1, 0.4]] as const) {
          pen.moveTo(drift + (offset + radius) * unit, cloudHeight)
          pen.arc(drift + offset * unit, cloudHeight, radius * unit, Math.PI, 0)
        }
        paint(pen, 'rgba(240,206,214,0.32)')
      }

      const tags: Tag[] = []
      const options = { isCalm }
      const arrivals = view.players.filter((player) => player.arrivedAt !== null).map((player) => player.arrivedAt as number).sort((first, second) => first - second)
      let own: { x: number; top: number; size: number } | null = null
      // The player's own balloon is drawn last, so it is always in front.
      // When packed, every other balloon hangs back a row: those are drawn first.
      const ownIndex = Math.max(view.players.findIndex(({ id }) => id === playerId), 0)
      const depthOf = (id: string, index: number) => (id === playerId ? 2 : !layout.isPacked || (index - ownIndex) % 2 === 0 ? 1 : 0)
      // Balloons that have landed sit in the cloud bank; those still flying pass in front of it.
      const order = view.players.map((player, index) => ({ player, index, depth: depthOf(player.id, index) + (player.arrivedAt === null ? 10 : 0) })).sort((first, second) => first.depth - second.depth)
      let hasWisps = false
      const drawWisps = () => {
        hasWisps = true
        drawLayer(pen, wisps(width, unit * 1.7, scale), 0, cloudY - unit * 0.5)
      }
      for (const { player, index, depth } of order) {
        if (depth >= 10 && !hasWisps) drawWisps()
        const seat = seatOf.get(player.id)
        if (!seat) continue
        const isPlayer = player.id === playerId
        let flyer = flyers.get(player.id)
        if (!flyer) {
          // Whatever has already happened when first seen is taken as read: no late splashes.
          flyer = {
            height: player.height, seed: hashText(player.id), leaks: player.leaks, right: player.right, puffedAt: -9, burnedAt: -9,
            sunkAt: player.splashedAt === null ? null : -9, landedAt: player.arrivedAt === null ? null : -9,
          }
          flyers.set(player.id, flyer)
        }
        flyer.height = follow(flyer.height, player.height, 9, delta)
        const isNear = !layout.isPacked || (index - ownIndex) % 2 === 0
        const size = unit * (isPlayer ? OWN_SCALE : isNear ? 1.06 : 1)
        const sway = isCalm ? 0 : Math.sin(time * 0.9 + flyer.seed * 20)
        const middle = width / 2 + (index - (view.players.length - 1) / 2) * spacing
        const x = middle + sway * unit * 0.07
        const footY = lerp(waterY, cloudY, clamp(flyer.height / CLOUDS, 0, 1))
        const weight = Math.max(0.045, 1.2 / (size * scale))

        if (player.right > flyer.right) flyer.burnedAt = time
        flyer.right = player.right
        if (player.leaks > flyer.leaks) {
          flyer.puffedAt = time
          const towards = flyer.seed > 0.5 ? 1 : -1
          specks.puff(x + towards * size * 0.9, footY - size * (topOf(layout.squat) - 1.2 * layout.squat), size, towards)
        }
        flyer.leaks = player.leaks
        if (player.splashedAt !== null && flyer.sunkAt === null) {
          flyer.sunkAt = time
          specks.splash(x, waterY, size * 1.7, isCalm)
        }
        if (player.arrivedAt !== null && flyer.landedAt === null) {
          flyer.landedAt = time
          specks.sparks(x, cloudY - size * 1.2, size, isCalm)
        }
        if (player.splashedAt === null) flyer.sunkAt = null
        if (player.arrivedAt === null) flyer.landedAt = null

        const key = `${index % BALLOONS.length}|${Math.round(size * scale)}|${layout.squat}`
        const box = { left: BOX.left * size, top: BOX.top * size, width: BOX.width * size, height: BOX.height * size }
        const balloon = stamps.get(`back|${key}`, box, scale, (stamp) => {
          stamp.scale(size, size)
          paintBalloon(stamp, index, weight, layout.squat)
        })
        const basket = stamps.get(`front|${Math.round(size * scale)}`, { left: -0.6 * size, top: -0.45 * size, width: 1.2 * size, height: 0.55 * size }, scale, (stamp) => {
          stamp.scale(size, size)
          paintBasket(stamp, weight)
        })
        const pilotSize = size * PILOT
        const tipsTo = index < view.players.length / 2 ? 1 : -1

        if (flyer.sunkAt !== null) {
          // Down in the pond: the balloon keels over and settles, and the pilot swims for it.
          const sunk = easeOut(clamp((time - flyer.sunkAt) / 1.1, 0, 1))
          pen.save()
          pen.beginPath()
          pen.rect(0, 0, width, waterY + 1)
          pen.clip()
          pen.translate(x, waterY + sunk * size * 0.35)
          pen.rotate(tipsTo * sunk * 1.2)
          pen.scale(1 - sunk * 0.2, 1 - sunk * 0.28)
          drawStamp(pen, balloon)
          drawStamp(pen, basket)
          pen.restore()
          const pilotX = x - tipsTo * size * 0.75 * sunk
          drawCreatureWith(options, pen, seat.look, pilotX, waterY + size * 0.12, pilotSize, { mood: 'swim', time, facing: tipsTo === 1 ? -1 : 1 }, flyer.seed)
          if (isPlayer) own = { x: pilotX, top: waterY - pilotSize * 0.9, size }
          tags.push({ name: seat.name, x: pilotX, y: waterY + size * 0.3, isPlayer })
          continue
        }

        // A leak gives the balloon a shudder; landing gives it a little bounce.
        const jolt = clamp(1 - (time - flyer.puffedAt) / 0.4, 0, 1)
        const landed = flyer.landedAt === null ? 0 : clamp((time - flyer.landedAt) / 0.6, 0, 1)
        const bounce = flyer.landedAt === null ? 0 : Math.sin(landed * Math.PI) * size * 0.12
        pen.save()
        pen.translate(x, footY - bounce)
        pen.rotate(sway * 0.03 + (isCalm ? 0 : Math.sin(time * 40) * 0.04 * jolt))
        if (isPlayer) {
          // A lantern glow behind the player's own balloon.
          const middle = -size * (topOf(layout.squat) - 1.1 * layout.squat)
          const glow = pen.createRadialGradient(0, middle, size * 0.6, 0, middle, size * 2)
          glow.addColorStop(0, 'rgba(255,221,130,0.55)')
          glow.addColorStop(1, 'rgba(255,221,130,0)')
          pen.fillStyle = glow
          pen.fillRect(-size * 2, middle - size * 2, size * 4, size * 4)
        }
        pen.save()
        pen.scale(1 - jolt * 0.07, 1 + jolt * 0.03)
        drawStamp(pen, balloon)
        if (isPlayer) {
          // And a bright edge around it.
          pen.scale(size, size)
          pen.translate(0, MOUTH)
          pen.scale(1, layout.squat)
          pen.translate(0, 1.5)
          pen.beginPath()
          traceSmooth(pen, ENVELOPE)
          paint(pen, null, LANTERN, Math.max(0.05, 2 / size))
        }
        pen.restore()
        const burn = clamp(1 - (time - flyer.burnedAt) / 0.3, 0, 1)
        if (burn > 0 && view.phase === 'flying') {
          // The burner flares with every right letter.
          const flicker = isCalm ? 1 : 0.85 + Math.sin(time * 50 + flyer.seed * 9) * 0.15
          for (const [colour, reach] of [['#ff9a3c', 1], ['#fff1a8', 0.55]] as const) {
            pen.beginPath()
            const foot = -MOUTH - 0.08
            pen.moveTo(-size * 0.1 * reach, -size * foot)
            pen.quadraticCurveTo(-size * 0.12 * reach, -size * (foot + 0.1 + 0.1 * reach), 0, -size * (foot + 0.34 * reach * burn * flicker))
            pen.quadraticCurveTo(size * 0.12 * reach, -size * (foot + 0.1 + 0.1 * reach), size * 0.1 * reach, -size * foot)
            pen.closePath()
            paint(pen, colour)
          }
        }
        const mood: Mood = flyer.landedAt !== null ? 'cheer' : view.phase === 'flying' ? 'type' : 'idle'
        drawCreatureWith(options, pen, seat.look, 0, -size * 0.1, pilotSize, { mood, time, facing: tipsTo }, flyer.seed)
        drawStamp(pen, basket)
        if (flyer.landedAt !== null) {
          // A rosette on the basket shows the order they reached the clouds.
          const place = arrivals.indexOf(player.arrivedAt as number) + 1
          const radius = Math.max(size * 0.2, 7) * (0.4 + 0.6 * easeOut(landed))
          ellipse(pen, 0, -size * 0.2, radius, radius)
          paint(pen, LANTERN, INK, Math.max(radius * 0.14, 1))
          pen.font = `${Math.round(radius * 1.3)}px ${FONT}`
          pen.textAlign = 'center'
          pen.textBaseline = 'middle'
          pen.fillStyle = INK
          pen.fillText(String(place), 0, -size * 0.2 + radius * 0.08)
        }
        pen.restore()
        if (isPlayer) own = { x, top: footY - size * (topOf(layout.squat) + 0.12), size }
        tags.push({ name: seat.name, x, y: footY + size * 0.12, isPlayer })
      }
      if (flyers.size > view.players.length) {
        const flying = new Set(view.players.map(({ id }) => id))
        for (const id of flyers.keys()) if (!flying.has(id)) flyers.delete(id)
      }

      if (!hasWisps) drawWisps()
      specks.draw(pen, delta)
      drawTags(pen, tags, clamp(unit * 0.3, 9.5, 13), width)
      // The arrow only where there is sky above the balloon for it.
      const arrow = own ? clamp(own.size * 0.5, 10, 26) : 0
      if (own && own.top > arrow * 1.1) drawPlayerArrow(pen, own.x, own.top, arrow, time, isCalm)
    },
  }
}
