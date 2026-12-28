import { CANDLES, LANTERNS } from '../game/lanternSong.ts'
import { createRandom } from '../game/random.ts'
import type { Seat } from '../game/rules.ts'
import { drawCreatureWith } from './creature.ts'
import { paintGlow } from './furniture.ts'
import { drawBadge, drawPlayerRing, drawTags, paintReeds, paintShore, paintSky, paintWater, type Tag } from './scenery.ts'
import { FONT, INK, LANTERN, TAU, clamp, createLayer, drawLayer, ellipse, hashText, mix, paint, pixelScale, shade, tint, tracePolygon, traceSmooth, type Point } from './shared.ts'
import type { SongScene } from './types.ts'

/**
 * Five paper lanterns, told apart by shape and symbol as well as colour. Each is drawn about one unit
 * in radius around (0, 0); `trace` gives its outline and `symbol` draws the mark on its front.
 */
interface Kind { colour: string; tall: number; trace: (pen: CanvasRenderingContext2D) => void; symbol: (pen: CanvasRenderingContext2D) => void }
const KINDS: readonly Kind[] = [
  // 1: a round globe with a water drop.
  { colour: '#f0705a', tall: 1, trace: (pen) => pen.ellipse(0, 0, 1, 1, 0, 0, TAU), symbol(pen) {
    pen.moveTo(0, -0.5)
    pen.bezierCurveTo(0.5, 0.05, 0.36, 0.48, 0, 0.48)
    pen.bezierCurveTo(-0.36, 0.48, -0.5, 0.05, 0, -0.5)
  } },
  // 2: a tall barrel with a leaf.
  { colour: '#f4c24d', tall: 1.18, trace: (pen) => pen.roundRect(-0.68, -1.18, 1.36, 2.36, 0.62), symbol(pen) {
    pen.moveTo(-0.3, 0.5)
    pen.quadraticCurveTo(-0.48, -0.3, 0.32, -0.55)
    pen.quadraticCurveTo(0.48, 0.3, -0.3, 0.5)
  } },
  // 3: a diamond with a star.
  { colour: '#77b85c', tall: 1.2, trace(pen) {
    pen.moveTo(0, -1.2)
    pen.arcTo(1.02, 0, 0, 1.2, 0.16)
    pen.arcTo(0, 1.2, -1.02, 0, 0.16)
    pen.arcTo(-1.02, 0, 0, -1.2, 0.16)
    pen.arcTo(0, -1.2, 1.02, 0, 0.16)
    pen.closePath()
  }, symbol(pen) {
    for (let point = 0; point < 10; point += 1) {
      const reach = point % 2 === 0 ? 0.5 : 0.21
      pen.lineTo(Math.sin((point / 10) * TAU) * reach, -Math.cos((point / 10) * TAU) * reach)
    }
    pen.closePath()
  } },
  // 4: a six-sided box with waves.
  { colour: '#5fa8dd', tall: 1, trace(pen) {
    for (let corner = 0; corner < 6; corner += 1) pen.lineTo(Math.cos((corner / 6) * TAU) * 1.08, Math.sin((corner / 6) * TAU) * 1.02)
    pen.closePath()
  }, symbol(pen) {
    for (const waveY of [-0.2, 0.22]) {
      pen.moveTo(-0.52, waveY)
      pen.bezierCurveTo(-0.3, waveY - 0.3, -0.2, waveY + 0.3, 0, waveY)
      pen.bezierCurveTo(0.2, waveY - 0.3, 0.3, waveY + 0.3, 0.52, waveY)
    }
  } },
  // 5: a gourd, two bulbs, with a crescent moon.
  { colour: '#a96fd0', tall: 1.2, trace(pen) {
    const half: Point[] = [[0.5, -1.1], [0.66, -0.66], [0.42, -0.24], [0.8, 0.16], [0.92, 0.66], [0.56, 1.1]]
    traceSmooth(pen, [[0, -1.2], ...half, [0, 1.2], ...half.map(([halfX, halfY]): Point => [-halfX, halfY]).reverse()])
  }, symbol(pen) {
    pen.arc(0, 0.5, 0.42, -Math.PI * 0.42, Math.PI * 1.1)
    pen.arc(0.17, 0.4, 0.34, Math.PI * 0.98, -Math.PI * 0.32, true)
    pen.closePath()
  } },
]

/** One lantern, `radius` across its middle, glowing by `lit` (0 dark to 1 bright), with its number below. */
function drawLantern(pen: CanvasRenderingContext2D, index: number, lanternX: number, lanternY: number, radius: number, lit: number) {
  const kind = KINDS[index % KINDS.length] as Kind
  const line = shade(kind.colour, 0.6)
  if (lit > 0.02) {
    paintGlow(pen, lanternX, lanternY, radius * 2.3, 0.6 * lit)
    // Short rays all round, so that "lit" never depends on telling colours apart.
    pen.beginPath()
    for (let ray = 0; ray < 12; ray += 1) {
      const angle = (ray / 12) * TAU + 0.26
      pen.moveTo(lanternX + Math.cos(angle) * radius * 1.42, lanternY + Math.sin(angle) * radius * 1.42 * kind.tall)
      pen.lineTo(lanternX + Math.cos(angle) * radius * (1.5 + 0.2 * lit), lanternY + Math.sin(angle) * radius * (1.5 + 0.2 * lit) * kind.tall)
    }
    paint(pen, null, `rgba(255,240,190,${lit.toFixed(3)})`, Math.max(radius * 0.07, 2))
  }
  pen.save()
  pen.translate(lanternX, lanternY)
  const swell = radius * (1 + lit * 0.06)
  pen.scale(swell, swell)
  const weight = Math.max(0.035, 1.6 / radius)
  // Caps top and bottom, and the cord the number hangs from.
  for (const capY of [-kind.tall - 0.1, kind.tall - 0.04]) {
    pen.beginPath()
    pen.roundRect(-0.3, capY, 0.6, 0.16, 0.05)
    paint(pen, '#6b4152', shade('#6b4152', 0.5), weight)
  }
  pen.beginPath()
  pen.moveTo(0, kind.tall + 0.12)
  pen.lineTo(0, kind.tall + 0.3)
  paint(pen, null, '#d9604c', weight * 2)
  const paper = pen.createRadialGradient(0, 0, 0.05, 0, 0, 1.25)
  paper.addColorStop(0, mix(mix(kind.colour, INK, 0.2), '#fffbe0', lit))
  paper.addColorStop(0.6, mix(mix(kind.colour, INK, 0.34), tint(kind.colour, 0.35), lit))
  paper.addColorStop(1, mix(mix(kind.colour, INK, 0.48), kind.colour, lit))
  pen.beginPath()
  kind.trace(pen)
  paint(pen, paper, line, weight)
  // Paper ribs, kept inside the outline.
  pen.save()
  pen.clip()
  pen.beginPath()
  for (const ribY of [-0.62, 0, 0.62]) {
    pen.moveTo(-1.2, ribY * kind.tall - 0.06)
    pen.quadraticCurveTo(0, ribY * kind.tall + 0.1, 1.2, ribY * kind.tall - 0.06)
  }
  paint(pen, null, `rgba(42,27,61,${(0.2 - lit * 0.08).toFixed(3)})`, weight * 0.9)
  pen.restore()
  pen.beginPath()
  kind.symbol(pen)
  pen.lineJoin = 'round'
  if (index === 3) paint(pen, null, lit > 0.5 ? line : mix(kind.colour, '#fff7e6', 0.75), 0.13)
  else paint(pen, lit > 0.5 ? mix(kind.colour, INK, 0.25) : mix(kind.colour, '#fff7e6', 0.72), line, weight)
  // The number, on a round tag.
  ellipse(pen, 0, kind.tall + 0.56, 0.3, 0.3)
  paint(pen, lit > 0.5 ? LANTERN : '#f3e4c9', INK, weight * 1.2)
  pen.font = `0.42px ${FONT}`
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.fillStyle = INK
  pen.fillText(String(index + 1), 0, kind.tall + 0.585)
  pen.restore()
}

/** Where everything sits for one canvas size and number of players. */
interface Layout {
  width: number; height: number; players: number
  lanterns: { x: number; y: number; row: number }[]
  radius: number; ropes: number[]; jettyY: number
  places: { x: number; y: number }[]
  size: number
}
function layoutOf(width: number, height: number, players: number): Layout {
  const top = height * 0.2
  const jettyY = height * 0.64
  // One row of five where there is room; on a phone, three above two.
  const perRow = width < 620 ? [3, 2] : [5]
  const rowTall = (jettyY - top) / perRow.length
  const radius = Math.min((width / (perRow[0] as number)) * 0.37, rowTall / 3.35, 104)
  const lanterns: Layout['lanterns'] = []
  const ropes: number[] = []
  perRow.forEach((count, row) => {
    const rowY = top + rowTall * row + radius * 1.62
    ropes.push(rowY - radius * 1.5)
    const gap = Math.min(width / (perRow[0] as number), radius * 3.3)
    for (let column = 0; column < count; column += 1) lanterns.push({ x: width / 2 + (column - (count - 1) / 2) * gap, y: rowY, row })
  })
  // Players stand along the jetty: in one line, or two staggered lines where they would be squeezed.
  const lines = players > 4 && width / players < 86 ? 2 : 1
  const perLine = Math.ceil(players / lines)
  const lineTall = (height - jettyY) / lines
  const size = clamp(Math.min((width / perLine) * 0.46, lineTall * 0.4), 30, 86)
  const places = Array.from({ length: players }, (_, index) => {
    const line = Math.floor(index / perLine)
    const inLine = line === lines - 1 ? players - perLine * (lines - 1) : perLine
    return { x: width * (((index % perLine) + 0.5) / inLine), y: jettyY + lineTall * line + (lines === 1 ? lineTall * 0.7 : Math.min(lineTall * 0.56, size * 1.5)) }
  })
  return { width, height, players, lanterns, radius, ropes, jettyY, places, size }
}

function paintBackdrop(pen: CanvasRenderingContext2D, { width, height, jettyY, ropes, radius, lanterns }: Layout) {
  const random = createRandom(53)
  const horizon = height * 0.5
  paintSky(pen, width, horizon, random, null)
  paintShore(pen, width, horizon, height * 0.04, random)
  paintWater(pen, width, horizon, height, random)
  paintReeds(pen, width * 0.03, jettyY + height * 0.02, height * 0.15, random)
  paintReeds(pen, width * 0.97, jettyY + height * 0.03, height * 0.18, random)
  // Two poles, and a rope for each row of lanterns.
  pen.fillStyle = '#4a3040'
  for (const poleX of [width * 0.035, width * 0.965]) pen.fillRect(poleX - 3, (ropes[0] as number) - 12, 6, jettyY - (ropes[0] as number) + 20)
  ropes.forEach((ropeY, row) => {
    pen.beginPath()
    pen.moveTo(width * 0.035, ropeY - 6)
    pen.quadraticCurveTo(width / 2, ropeY + radius * 0.3, width * 0.965, ropeY - 6)
    paint(pen, null, '#e8d2b0', 2)
    // Each lantern's cord, from its own rope down to its cap.
    pen.beginPath()
    for (const lantern of lanterns) {
      if (lantern.row !== row) continue
      pen.moveTo(lantern.x, ropeY)
      pen.lineTo(lantern.x, lantern.y - radius * 1.1)
    }
    paint(pen, null, '#e8d2b0', 1.5)
  })
  // The jetty: posts in the water, then the deck running the width of the pond.
  pen.fillStyle = '#4c3226'
  for (let post = 0; post <= 8; post += 1) pen.fillRect((post / 8) * width * 0.98 + width * 0.01 - 5, jettyY, 10, height * 0.06 + (post % 2) * 8)
  pen.fillStyle = 'rgba(14,36,54,0.4)'
  pen.fillRect(0, height - 6, width, 6)
  const planks = Math.max(Math.round(width / 58), 8)
  for (let plank = 0; plank < planks; plank += 1) {
    const lean = (side: number) => (width * (plank + side)) / planks
    pen.beginPath()
    tracePolygon(pen, [[lean(0), jettyY], [lean(1), jettyY], [width / 2 + (lean(1) - width / 2) * 1.12, height], [width / 2 + (lean(0) - width / 2) * 1.12, height]])
    paint(pen, plank % 2 === 0 ? '#b98050' : '#ab7346', '#7d4c30', 1.3)
  }
  pen.fillStyle = '#d7a871'
  pen.fillRect(0, jettyY - 3, width, 7)
  const dusk = pen.createLinearGradient(0, jettyY, 0, height)
  dusk.addColorStop(0, 'rgba(42,22,50,0.1)')
  dusk.addColorStop(1, 'rgba(42,22,50,0.38)')
  pen.fillStyle = dusk
  pen.fillRect(0, jettyY, width, height - jettyY)
}

/** A candle in a dish: burning, or out with a thread of smoke. */
function drawCandle(pen: CanvasRenderingContext2D, candleX: number, candleY: number, tall: number, isLit: boolean, time: number, isCalm: boolean) {
  ellipse(pen, candleX, candleY, tall * 0.42, tall * 0.13)
  paint(pen, '#8a6a4a', INK, 1)
  pen.beginPath()
  pen.roundRect(candleX - tall * 0.17, candleY - tall * 0.78, tall * 0.34, tall * 0.8, tall * 0.07)
  paint(pen, isLit ? '#fff3d6' : '#9d95a8', INK, 1.1)
  if (!isLit) {
    pen.beginPath()
    pen.moveTo(candleX, candleY - tall * 0.78)
    pen.lineTo(candleX, candleY - tall * 0.95)
    paint(pen, null, INK, 1.5)
    pen.beginPath()
    pen.moveTo(candleX, candleY - tall)
    pen.bezierCurveTo(candleX + tall * 0.2, candleY - tall * 1.2, candleX - tall * 0.2, candleY - tall * 1.4, candleX + tall * 0.05, candleY - tall * 1.62)
    paint(pen, null, 'rgba(220,214,230,0.55)', 1.4)
    return
  }
  const flicker = isCalm ? 0 : Math.sin(time * 11 + candleX) * 0.08
  paintGlow(pen, candleX, candleY - tall * 1.05, tall * 1.5, 0.5)
  for (const [colour, reach] of [['#ff9d3c', 1], ['#fff3b0', 0.55]] as const) {
    pen.beginPath()
    pen.moveTo(candleX, candleY - tall * (0.8 + 0.62 * reach + flicker))
    pen.quadraticCurveTo(candleX + tall * 0.26 * reach, candleY - tall * 0.92, candleX, candleY - tall * 0.78)
    pen.quadraticCurveTo(candleX - tall * 0.26 * reach, candleY - tall * 0.92, candleX, candleY - tall * (0.8 + 0.62 * reach + flicker))
    paint(pen, colour)
  }
}

export function createSongScene(): SongScene {
  let layout = layoutOf(1, 1, 1)
  const backdrop = createLayer((pen) => paintBackdrop(pen, layout))
  /** When each lantern last began to glow, and for how long it has been held lit. */
  const struckAt = Array.from({ length: LANTERNS }, () => -9)
  let lastStep = -1
  let lastTouches = -1
  let seatsSeen: readonly Seat[] = []
  let seatOf = new Map<string, Seat>()

  return {
    draw({ pen, width, height, time, view, seats, playerId, isCalm }) {
      if (layout.width !== width || layout.height !== height || layout.players !== view.players.length) layout = layoutOf(width, height, view.players.length)
      if (seats !== seatsSeen) {
        seatsSeen = seats
        seatOf = new Map(seats.map((seat) => [seat.id, seat]))
      }
      const { radius, size } = layout
      const scale = pixelScale(pen)
      drawLayer(pen, backdrop(width, height, scale, String(view.players.length)))

      // A new note, or the same lantern sounding again, strikes afresh, so a repeat visibly pulses twice.
      const noteKey = view.note ? view.round * 100 + view.note.step : -1
      if (view.note && noteKey !== lastStep) struckAt[view.note.lantern] = time
      lastStep = noteKey
      const own = view.players.find(({ id }) => id === playerId)
      if (own && own.touches !== lastTouches) {
        if (lastTouches >= 0 && own.touched !== null && view.phase === 'repeat') struckAt[own.touched] = time
        lastTouches = own.touches
      }
      layout.lanterns.forEach((lantern, index) => {
        const since = time - (struckAt[index] as number)
        // Quick to light and slower to fade; held bright for as long as its note sounds.
        const flash = since < 0.07 ? since / 0.07 : clamp(1 - (since - 0.07) / 0.42, 0, 1)
        const lit = Math.max(flash, view.note?.lantern === index ? Math.max(0.78, flash) : 0)
        const sway = isCalm ? 0 : Math.sin(time * 1.1 + index * 1.7) * radius * 0.03
        drawLantern(pen, index, lantern.x + sway, lantern.y, radius, lit)
      })

      const tags: Tag[] = []
      const fontSize = clamp(size * 0.2, 10, 13)
      view.players.forEach((player, index) => {
        const seat = seatOf.get(player.id)
        const place = layout.places[index]
        if (!seat || !place) return
        const isPlayer = player.id === playerId
        const isOut = player.candles <= 0
        // Those whose candles are out stay to watch, dimmed and a little smaller.
        pen.globalAlpha = isOut ? 0.45 : 1
        if (isPlayer) drawPlayerRing(pen, place.x, place.y, size, time, isCalm)
        const isHappy = player.result === 'right' && (view.phase === 'repeat' || view.phase === 'reveal')
        drawCreatureWith({ isCalm }, pen, seat.look, place.x, place.y, size * (isOut ? 0.86 : 1), { mood: (isHappy || view.phase === 'over') && !isOut ? 'cheer' : 'idle', time, facing: index < view.players.length / 2 ? 1 : -1 }, hashText(player.id))
        for (let candle = 0; candle < CANDLES; candle += 1) {
          drawCandle(pen, place.x + (candle === 0 ? -1 : 1) * size * 0.62, place.y + size * 0.08, size * 0.34, candle < player.candles, time, isCalm)
        }
        pen.globalAlpha = 1
        if (player.result && !isOut) drawBadge(pen, place.x + size * 0.5, place.y - size * 1.02, Math.max(size * 0.2, 8), player.result === 'right')
        else if (player.result) drawBadge(pen, place.x + size * 0.45, place.y - size * 0.9, Math.max(size * 0.16, 7), false)
        tags.push({ name: seat.name, x: place.x, y: place.y + size * 0.2, isPlayer })
        if (isOut || view.length === 0 || view.phase === 'ready') return
        // One dot for each note of the tune: filled as they are played back.
        const dot = clamp(size * 0.05, 2.2, 4.2)
        const perLine = Math.min(view.length, 8)
        for (let note = 0; note < view.length; note += 1) {
          const inLine = note >= perLine ? view.length - perLine : perLine
          ellipse(pen, place.x + ((note % perLine) - (inLine - 1) / 2) * dot * 2.9, place.y + size * 0.2 + fontSize * 1.5 + dot * 2.2 + Math.floor(note / perLine) * dot * 2.9, dot, dot)
          paint(pen, note < player.played ? LANTERN : 'rgba(42,27,61,0.55)', note < player.played ? INK : 'rgba(255,244,226,0.7)', 1)
        }
      })
      drawTags(pen, tags, fontSize, width)
    },

    at(canvasX, canvasY) {
      // Whichever lantern is nearest, as long as the point is in among them: the gaps between count too.
      let nearest: number | null = null
      let best = layout.radius * 1.75
      layout.lanterns.forEach((lantern, index) => {
        const distance = Math.hypot(canvasX - lantern.x, (canvasY - lantern.y - layout.radius * 0.2) * 0.85)
        if (distance < best) {
          best = distance
          nearest = index
        }
      })
      return nearest
    },
  }
}
