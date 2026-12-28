import { createRandom } from '../game/random.ts'
import type { Seat } from '../game/rules.ts'
import type { IceView } from '../game/thinIce.ts'
import { drawCreatureWith } from './creature.ts'
import { createSpecks, drawPlayerArrow, drawPlayerRing, drawTags, paintLilyPad, paintReeds, paintShore, paintSky, paintWater, type Tag } from './scenery.ts'
import {
  FONT, clamp, createGlides, createLayer, drawLayer, easeIn, fromFloor, hashText, lerp, onFloor, paint, pixelScale, smoothStep, tracePolygon,
  traceSmooth, type Floor, type Point,
} from './shared.ts'
import type { IceScene, Mood } from './types.ts'

/** Where everything sits for one canvas size. */
interface Layout { width: number; height: number; floor: Floor; horizon: number; size: number; thick: number }
function layoutOf(width: number, height: number): Layout {
  const nearHalf = Math.min(width * 0.47, height * 0.86)
  return {
    width, height, horizon: height * 0.27, size: clamp(nearHalf * 0.105, 24, 70), thick: clamp(height * 0.028, 10, 24),
    floor: { centre: width / 2, farY: height * 0.34, nearY: height * 0.8, farHalf: nearHalf * 0.8, nearHalf },
  }
}

type Side = -1 | 1
const SIDES = [
  { side: -1, word: 'TRUE', mark: '#1e9a72', wash: 'rgba(110,226,170,0.17)' },
  { side: 1, word: 'FALSE', mark: '#d4486f', wash: 'rgba(255,128,156,0.15)' },
] as const
const sideOf = (side: Side) => (side === -1 ? SIDES[0] : SIDES[1])

/** A tick or a cross, about 1 unit across, centred on (0, 0). */
function traceMark(pen: CanvasRenderingContext2D, side: Side) {
  pen.beginPath()
  if (side === -1) {
    pen.moveTo(-0.5, 0.02)
    pen.lineTo(-0.16, 0.38)
    pen.lineTo(0.52, -0.4)
  } else {
    pen.moveTo(-0.4, -0.4)
    pen.lineTo(0.4, 0.4)
    pen.moveTo(0.4, -0.4)
    pen.lineTo(-0.4, 0.4)
  }
}

/** The edge of one half of the sheet, a little uneven everywhere except along the middle seam. */
function halfEdge({ floor }: Layout, side: Side): Point[] {
  const random = createRandom(side === -1 ? 11 : 23)
  const wobble = floor.nearHalf * 0.012
  const edge: Point[] = []
  const add = (across: number, depth: number, isFixed = false) => {
    const spot = onFloor(floor, side * across, depth)
    edge.push([spot.x + (isFixed ? 0 : (random() - 0.5) * wobble), spot.y + (isFixed ? 0 : (random() - 0.5) * wobble)])
  }
  add(0.004, 0, true)
  for (let step = 1; step <= 5; step += 1) add(step / 5.4, 0)
  add(0.985, 0.02)
  for (let step = 1; step <= 3; step += 1) add(1, step / 4)
  add(0.985, 0.98)
  for (let step = 5; step >= 1; step -= 1) add(step / 5.4, 1)
  add(0.004, 1, true)
  return edge
}
function traceHalf(pen: CanvasRenderingContext2D, edge: Point[], dropBy = 0) {
  pen.beginPath()
  traceSmooth(pen, dropBy ? edge.map(([edgeX, edgeY]): Point => [edgeX, edgeY + dropBy]) : edge, false)
  pen.closePath()
}

/** Paints one half of the sheet: its thick edge, frosty top, and its word and mark lying on the ice. */
function paintHalf(pen: CanvasRenderingContext2D, layout: Layout, side: Side) {
  const { floor, thick } = layout
  const { word, mark, wash } = sideOf(side)
  const edge = halfEdge(layout, side)
  const sideFace = pen.createLinearGradient(0, floor.nearY, 0, floor.nearY + thick)
  sideFace.addColorStop(0, '#8ecbde')
  sideFace.addColorStop(1, '#4f95b6')
  traceHalf(pen, edge, thick)
  paint(pen, sideFace, '#3a7896', 1.5)
  const top = pen.createLinearGradient(0, floor.farY, 0, floor.nearY)
  top.addColorStop(0, '#cfeaf3')
  top.addColorStop(1, '#f6fdff')
  traceHalf(pen, edge)
  paint(pen, top)
  pen.save()
  traceHalf(pen, edge)
  pen.clip()
  pen.fillStyle = wash
  pen.fillRect(0, 0, layout.width, layout.height)

  // Frost patches and old skate scratches.
  const random = createRandom(side === -1 ? 5 : 9)
  for (let patch = 0; patch < 9; patch += 1) {
    const spot = onFloor(floor, side * random(), random())
    pen.beginPath()
    pen.ellipse(spot.x, spot.y, floor.nearHalf * (0.05 + random() * 0.1), floor.nearHalf * (0.012 + random() * 0.02), 0, 0, Math.PI * 2)
    paint(pen, 'rgba(255,255,255,0.5)')
  }
  for (let scratch = 0; scratch < 12; scratch += 1) {
    const from = onFloor(floor, side * random(), random())
    const long = floor.nearHalf * (0.06 + random() * 0.16)
    pen.beginPath()
    pen.moveTo(from.x, from.y)
    pen.quadraticCurveTo(from.x + long * 0.5, from.y + (random() - 0.5) * long * 0.3, from.x + long, from.y + (random() - 0.5) * long * 0.2)
    paint(pen, null, 'rgba(120,180,205,0.35)', 1)
  }

  // The mark and the word lie flat: squashed, and leaning along the lines that run into the distance.
  const squash = 0.6
  const deep = floor.nearY - floor.farY
  const lean = (side * 0.5 * (floor.nearHalf - floor.farHalf)) / deep
  const flat = (depth: number) => {
    const spot = onFloor(floor, side * 0.5, depth)
    pen.save()
    pen.translate(spot.x, spot.y)
    pen.transform(1, 0, lean * squash, squash, 0, 0)
  }
  flat(0.29)
  const markSize = Math.min(deep * 0.5, floor.farHalf * 0.46)
  pen.scale(markSize, markSize)
  for (const [colour, wide, shift] of [['rgba(255,255,255,0.75)', 0.25, 0.035], [mark, 0.22, 0]] as const) {
    pen.translate(0, shift)
    traceMark(pen, side)
    pen.globalAlpha = colour === mark ? 0.62 : 1
    paint(pen, null, colour, wide)
  }
  pen.restore()
  flat(0.72)
  pen.font = `900 100px ${FONT}`
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  const fit = Math.min((floor.nearHalf * 0.7) / pen.measureText(word).width, (deep * 0.4) / 100)
  pen.scale(fit, fit)
  pen.fillStyle = 'rgba(255,255,255,0.8)'
  pen.fillText(word, 0, 5)
  pen.globalAlpha = 0.62
  pen.fillStyle = mark
  pen.fillText(word, 0, 0)
  pen.restore()
  pen.restore()

  // A bright rim, then a quiet outline.
  traceHalf(pen, edge)
  paint(pen, null, 'rgba(255,255,255,0.95)', 3)
  traceHalf(pen, edge)
  paint(pen, null, '#5fa3c0', 1.2)
}

/** A wooden sign standing in the water behind each half, saying the same thing again. */
function paintSign(pen: CanvasRenderingContext2D, { floor, height }: Layout, side: Side) {
  const { word, mark } = sideOf(side)
  const wide = clamp(floor.farHalf * 0.5, 84, 200)
  const tall = wide * 0.3
  const middle = onFloor(floor, side * 0.5, 0).x
  const top = floor.farY - height * 0.014 - tall
  pen.fillStyle = '#5a3a2e'
  for (const post of [-0.36, 0.36]) pen.fillRect(middle + post * wide - 2, top + tall * 0.5, 4, tall * 0.5 + height * 0.02)
  pen.beginPath()
  pen.roundRect(middle - wide / 2, top, wide, tall, tall * 0.2)
  paint(pen, '#f2dcb1', '#6a4633', 2)
  pen.save()
  pen.translate(middle - wide * 0.3, top + tall / 2)
  pen.scale(tall * 0.56, tall * 0.56)
  traceMark(pen, side)
  paint(pen, null, mark, 0.26)
  pen.restore()
  pen.font = `900 ${Math.round(tall * 0.56)}px ${FONT}`
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.fillStyle = mark
  pen.fillText(word, middle + wide * 0.14, top + tall * 0.54)
}

function paintBackdrop(pen: CanvasRenderingContext2D, layout: Layout) {
  const { width, height, horizon, floor } = layout
  const random = createRandom(4)
  paintSky(pen, width, horizon, random, null)
  paintShore(pen, width, horizon, height * 0.035, random)
  paintWater(pen, width, horizon, height, random)
  for (let pad = 0; pad < 7; pad += 1) {
    // Lily pads keep to the edges, clear of the ice and of the swimmers.
    const isLeft = pad % 2 === 0
    const padX = isLeft ? random() * Math.max(floor.centre - floor.nearHalf - 30, 20) : width - random() * Math.max(floor.centre - floor.nearHalf - 30, 20)
    paintLilyPad(pen, padX, lerp(horizon + height * 0.06, floor.nearY, random()), clamp(width * 0.016, 7, 20) * (0.7 + random() * 0.6), random() * 6)
  }
  paintReeds(pen, width * 0.02, floor.farY + height * 0.05, height * 0.12, random)
  paintReeds(pen, width * 0.985, floor.farY + height * 0.1, height * 0.14, random)
  paintSign(pen, layout, -1)
  paintSign(pen, layout, 1)
}

// The wrong half breaks into a grid of uneven pieces.
interface Grid { columns: number; rows: number }
/** Wide halves break into more columns, tall ones into more rows, so the pieces stay chunky. */
const gridOf = ({ floor }: Layout): Grid => (floor.nearHalf > floor.nearY - floor.farY ? { columns: 4, rows: 3 } : { columns: 3, rows: 4 })
const CRACK_SECONDS = 0.6
const DROP_SPREAD = 0.4
const DROP_SECONDS = 0.8
const FALL_SECONDS = 0.9
const HEAL_SECONDS = 0.7
interface Shard { corners: Point[]; middle: Point; wait: number; spin: number }
function breakUp(round: number, side: Side, { columns, rows }: Grid): Shard[] {
  const random = createRandom(round * 37 + side + 5)
  const corner: Point[][] = []
  for (let row = 0; row <= rows; row += 1) {
    const line: Point[] = []
    for (let column = 0; column <= columns; column += 1) {
      const isInner = column > 0 && column < columns
      const isMiddle = row > 0 && row < rows
      line.push([column / columns + (isInner ? (random() - 0.5) * 0.13 : 0), row / rows + (isMiddle ? (random() - 0.5) * 0.17 : 0)])
    }
    corner.push(line)
  }
  const at = (row: number, column: number) => (corner[row] as Point[])[column] as Point
  const shards: Shard[] = []
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      // Pieces go from the seam outwards, with a little disorder.
      shards.push({
        corners: [at(row, column), at(row, column + 1), at(row + 1, column + 1), at(row + 1, column)],
        middle: [(column + 0.5) / columns, (row + 0.5) / rows],
        wait: ((column + random() * 0.9) / columns) * DROP_SPREAD, spin: (random() - 0.5) * 0.7,
      })
    }
  }
  return shards
}
const shardAt = (across: number, depth: number, { columns, rows }: Grid) => clamp(Math.floor(depth * rows), 0, rows - 1) * columns + clamp(Math.floor(Math.abs(across) * columns), 0, columns - 1)

interface Actor { state: 'dry' | 'falling' | 'swimming'; fallAt: number; hasSplashed: boolean; fromX: number; fromY: number; swimAt: number; seed: number }
interface Drawn { id: string; x: number; y: number; size: number; mood: Mood; facing: -1 | 1; progress: number; seed: number; look: Seat['look']; isPlayer: boolean }

export function createIceScene(): IceScene {
  let layout = layoutOf(1, 1)
  const backdrop = createLayer((pen) => paintBackdrop(pen, layout))
  // Each half is painted on a canvas just big enough for it.
  const boxOf = (side: Side) => {
    const { floor, thick } = layout
    return { left: side === -1 ? floor.centre - floor.nearHalf - 8 : floor.centre - 2, top: floor.farY - 8, width: floor.nearHalf + 10, height: floor.nearY - floor.farY + thick + 16 }
  }
  const halves = SIDES.map(({ side }) => createLayer((pen) => {
    const box = boxOf(side)
    pen.translate(-box.left, -box.top)
    paintHalf(pen, layout, side)
  }))
  const glides = createGlides(16, 0.35)
  const actors = new Map<string, Actor>()
  const specks = createSpecks()
  let seatsSeen: readonly Seat[] = []
  let seatOf = new Map<string, Seat>()
  /** The half that broke, or creaked, in the latest reveal. */
  let broken: { side: Side; isMercy: boolean; at: number; shards: Shard[]; grid: Grid } | null = null
  let healing: { side: Side; at: number } | null = null
  let lastPhase: IceView['phase'] | null = null

  const drawCracks = (pen: CanvasRenderingContext2D, side: Side, shards: Shard[], { columns, rows }: Grid, amount: number) => {
    if (amount <= 0) return
    const { floor } = layout
    const lines: [Point, Point][] = []
    shards.forEach(({ corners }, index) => {
      const [topLeft, topRight, bottomRight] = corners as [Point, Point, Point, Point]
      // Each piece brings its right and bottom edges, unless they are the sheet's own edge.
      if (index % columns < columns - 1) lines.push([topRight, bottomRight])
      if (index < columns * (rows - 1)) lines.push([corners[3] ?? topLeft, bottomRight])
    })
    for (const [colour, wide, shift] of [['rgba(255,255,255,0.9)', 2.4, 1.6], ['#3b7f9f', 1.7, 0]] as const) {
      pen.beginPath()
      for (const [from, to] of lines) {
        // Cracks run out from the seam: an edge shows once the crack has reached that far.
        const grown = clamp((amount * 1.25 - Math.min(from[0], to[0])) / 0.3, 0, 1)
        if (grown <= 0) continue
        const start = onFloor(floor, side * from[0], from[1])
        const end = onFloor(floor, side * lerp(from[0], to[0], grown), lerp(from[1], to[1], grown))
        pen.moveTo(start.x, start.y + shift)
        pen.lineTo(end.x, end.y + shift)
      }
      paint(pen, null, colour, wide * clamp(layout.size / 44, 0.8, 1.6))
    }
  }

  const drawHalf = (pen: CanvasRenderingContext2D, side: Side, scale: number, time: number, isCalm: boolean) => {
    const box = boxOf(side)
    const layer = (halves[side === -1 ? 0 : 1] as (typeof halves)[number])(box.width, box.height, scale, `${layout.width}x${layout.height}`)
    const { floor, thick } = layout
    const isGone = broken?.side === side && !broken.isMercy && time - broken.at >= CRACK_SECONDS
    if (!isGone && healing?.side !== side) {
      // The half's shadow in the water, along its near edge.
      const inner = onFloor(floor, 0, 1)
      const outer = onFloor(floor, side * 1.02, 1)
      pen.beginPath()
      tracePolygon(pen, [[inner.x, inner.y], [outer.x, outer.y], [outer.x + side * thick * 0.3, outer.y + thick * 2], [inner.x, inner.y + thick * 2]])
      paint(pen, 'rgba(14,40,60,0.4)')
    }
    if (healing?.side === side) {
      // Freezing over again: the new ice fades up from the water.
      const grown = clamp((time - healing.at) / HEAL_SECONDS, 0, 1)
      pen.globalAlpha = grown
      drawLayer(pen, layer, box.left, box.top + (1 - grown) * thick * 0.6)
      pen.globalAlpha = 1
      if (grown >= 1) healing = null
      return
    }
    if (broken?.side !== side) return drawLayer(pen, layer, box.left, box.top)
    const since = time - broken.at
    if (broken.isMercy) {
      // It creaks, cracks a little, shudders, and holds.
      const strain = smoothStep(0, 0.5, since) * (1 - smoothStep(1.5, 2.4, since))
      const shudder = isCalm ? 0 : Math.sin(time * 70) * 1.6 * strain
      drawLayer(pen, layer, box.left + shudder, box.top)
      pen.globalAlpha = Math.min(strain * 1.6, 1)
      drawCracks(pen, side, broken.shards, broken.grid, strain * 0.62)
      pen.globalAlpha = 1
      return
    }
    if (since < CRACK_SECONDS) {
      const shudder = isCalm ? 0 : Math.sin(time * 80) * 1.5
      drawLayer(pen, layer, box.left + shudder, box.top)
      return drawCracks(pen, side, broken.shards, broken.grid, since / CRACK_SECONDS)
    }
    if (since > CRACK_SECONDS + DROP_SPREAD + DROP_SECONDS) return
    for (const shard of broken.shards) {
      const sunk = clamp((since - CRACK_SECONDS - shard.wait) / DROP_SECONDS, 0, 1)
      if (sunk >= 1) continue
      const placed = shard.corners.map(([across, depth]): Point => {
        const spot = onFloor(floor, side * (across >= 1 ? 1.04 : across), depth)
        return [spot.x, spot.y + (depth >= 1 ? thick + 6 : depth <= 0 ? -6 : 0)]
      })
      const middle = onFloor(floor, side * shard.middle[0], shard.middle[1])
      pen.save()
      pen.globalAlpha = 1 - easeIn(sunk)
      pen.translate(middle.x, middle.y + easeIn(sunk) * layout.height * 0.07)
      pen.rotate(shard.spin * sunk)
      pen.scale(1 - sunk * 0.12, 1 - sunk * 0.3)
      pen.translate(-middle.x, -middle.y)
      pen.beginPath()
      tracePolygon(pen, placed)
      pen.clip()
      drawLayer(pen, layer, box.left, box.top)
      pen.beginPath()
      tracePolygon(pen, placed)
      paint(pen, null, '#3b7f9f', 1.6)
      pen.restore()
    }
  }

  /** Small bits of ice left bobbing where a half went under. */
  const drawChips = (pen: CanvasRenderingContext2D, time: number, isCalm: boolean) => {
    if (!broken || broken.isMercy) return
    const shown = smoothStep(CRACK_SECONDS + 0.5, CRACK_SECONDS + 1.3, time - broken.at)
    if (shown <= 0) return
    const random = createRandom(broken.shards.length + (broken.side === 1 ? 3 : 8))
    for (let chip = 0; chip < 9; chip += 1) {
      const spot = onFloor(layout.floor, broken.side * (0.08 + random() * 0.86), 0.06 + random() * 0.9)
      const bob = isCalm ? 0 : Math.sin(time * 1.6 + chip * 2.1) * 2
      const wide = layout.size * (0.16 + random() * 0.3) * spot.scale
      pen.save()
      pen.translate(spot.x, spot.y + bob)
      pen.rotate((random() - 0.5) * 0.5)
      pen.beginPath()
      tracePolygon(pen, [[-wide, 0], [-wide * 0.3, -wide * 0.42], [wide * 0.8, -wide * 0.3], [wide, wide * 0.12], [wide * 0.1, wide * 0.36]])
      paint(pen, `rgba(240,252,255,${(0.86 * shown).toFixed(2)})`, `rgba(95,163,192,${shown.toFixed(2)})`, 1)
      pen.restore()
    }
  }

  return {
    draw({ pen, width, height, time, delta, view, seats, playerId, isCalm }) {
      if (layout.width !== width || layout.height !== height) layout = layoutOf(width, height)
      if (seats !== seatsSeen) {
        seatsSeen = seats
        seatOf = new Map(seats.map((seat) => [seat.id, seat]))
      }
      const { floor, size, thick } = layout
      const scale = pixelScale(pen)

      // Follow the game from one phase to the next.
      const isTold = view.phase === 'reveal' || view.phase === 'over'
      if (isTold && (!broken || (view.phase === 'reveal' && lastPhase !== 'reveal'))) {
        const side: Side = view.answer === false ? -1 : 1
        broken = { side, isMercy: view.isMercy, at: view.phase === 'reveal' ? time - (view.total - view.left) : time - 60, shards: breakUp(view.round, side, gridOf(layout)), grid: gridOf(layout) }
        healing = null
      } else if (!isTold && broken) {
        if (!broken.isMercy) healing = { side: broken.side, at: time }
        broken = null
      }
      lastPhase = view.phase
      const since = broken ? time - broken.at : 0

      drawLayer(pen, backdrop(width, height, scale))
      drawHalf(pen, -1, scale, time, isCalm)
      drawHalf(pen, 1, scale, time, isCalm)
      drawChips(pen, time, isCalm)
      if (broken && !broken.isMercy && view.phase === 'reveal') {
        // A warm glow on the half that was right. It fades in and stays: no flashing.
        const right: Side = broken.side === 1 ? -1 : 1
        pen.beginPath()
        tracePolygon(pen, [[0, 0], [1, 0], [1, 1], [0, 1]].map(([across, depth]): Point => {
          const spot = onFloor(floor, right * (across as number), depth as number)
          return [spot.x, spot.y]
        }))
        paint(pen, `rgba(255,232,140,${(0.2 * smoothStep(0.1, 0.6, since)).toFixed(3)})`)
      }

      // Work out where everyone is and what they are doing.
      const drawn: Drawn[] = []
      const tags: Tag[] = []
      const rows = view.players.length > 20 ? 3 : view.players.length > 10 ? 2 : 1
      const columns = Math.ceil(view.players.length / rows)
      const swimSize = size * 0.88
      const seen = new Set<string>()
      // In a crowd only the player is named; everyone is once ten or fewer are still dry.
      const isNamed = view.players.filter((player) => !player.isOut).length <= 10
      view.players.forEach((player, index) => {
        const seat = seatOf.get(player.id)
        if (!seat) return
        seen.add(player.id)
        const isPlayer = player.id === playerId
        const glide = glides.step(player.id, player.x, player.y, delta, time)
        let actor = actors.get(player.id)
        if (!actor) {
          // Anyone already out when first seen is simply found swimming.
          const isFalling = player.isOut && view.phase === 'reveal' && player.outRound === view.round
          actor = { state: player.isOut && !isFalling ? 'swimming' : 'dry', fallAt: 0, hasSplashed: true, fromX: -1, fromY: 0, swimAt: -60, seed: hashText(player.id) }
          actors.set(player.id, actor)
        }
        if (!player.isOut) actor.state = 'dry'
        else if (actor.state === 'dry') {
          const wait = broken ? CRACK_SECONDS + (broken.shards[shardAt(glide.x, glide.y, broken.grid)]?.wait ?? 0) - 0.15 : 0
          actor.state = 'falling'
          actor.fallAt = (broken?.at ?? time) + wait
          actor.hasSplashed = false
        }
        const spot = onFloor(floor, glide.x, glide.y)
        const common = { id: player.id, look: seat.look, seed: actor.seed, isPlayer, facing: glide.facing }

        if (actor.state === 'falling') {
          const progress = (time - actor.fallAt) / FALL_SECONDS
          if (progress >= 0.62 && !actor.hasSplashed) {
            actor.hasSplashed = true
            specks.splash(spot.x, spot.y, size * spot.scale, isCalm)
          }
          if (progress < 1) {
            drawn.push({ ...common, x: spot.x, y: spot.y, size: size * spot.scale, mood: progress > 0 ? 'fall' : 'idle', progress: clamp(progress, 0, 1) })
            return
          }
          actor.state = 'swimming'
          actor.fromX = spot.x
          actor.fromY = spot.y
          actor.swimAt = time
        }
        if (actor.state === 'swimming') {
          // Each swimmer has a place of their own in the water along the near edge.
          const row = index % rows
          const along = (Math.floor(index / rows) + 0.5 + (row % 2 === 0 ? -0.2 : 0.2)) / columns
          const placeX = lerp(swimSize * 0.7, width - swimSize * 0.7, along)
          const placeY = Math.min(floor.nearY + thick + swimSize * (0.9 + row * 0.5), height - swimSize * 0.2)
          const swum = clamp((time - actor.swimAt) / 1.9, 0, 1)
          const isArriving = swum < 1 && actor.fromX >= 0
          const bob = isCalm ? 0 : Math.sin(time * 0.9 + actor.seed * 9) * swimSize * 0.08
          // Straight down to the near water first, then along it: nobody swims through standing ice.
          const swimX = isArriving ? lerp(actor.fromX, placeX, smoothStep(0.45, 1, swum)) : placeX + bob
          const swimY = isArriving ? lerp(actor.fromY, placeY, smoothStep(0, 0.6, swum)) : placeY
          const facing = isArriving ? (placeX > actor.fromX ? 1 : -1) : actor.seed > 0.5 ? 1 : -1
          const shownSize = isArriving ? lerp(size * spot.scale, swimSize, swum) : swimSize
          drawn.push({ ...common, x: swimX, y: swimY, size: shownSize, mood: 'swim', progress: 0, facing })
          if (isPlayer) tags.push({ name: seat.name, x: swimX, y: Math.min(swimY + shownSize * 0.24, height - 20), isPlayer })
          return
        }
        const isRight = broken !== null && !broken.isMercy && Math.sign(glide.x) !== broken.side
        const isCheering = view.phase === 'over' || (view.phase === 'reveal' && isRight && since > 0.5)
        drawn.push({ ...common, x: spot.x, y: spot.y, size: size * spot.scale, mood: isCheering ? 'cheer' : glide.isMoving ? 'walk' : 'idle', progress: 0 })
        if (isPlayer || isNamed) tags.push({ name: seat.name, x: spot.x, y: spot.y + size * 0.13, isPlayer })
      })
      if (seen.size !== actors.size) {
        for (const id of actors.keys()) if (!seen.has(id)) actors.delete(id)
        glides.keepOnly(seen)
      }

      // Far to near, so those in front overlap those behind.
      drawn.sort((first, second) => first.y - second.y)
      const own = drawn.find(({ isPlayer }) => isPlayer)
      if (own && own.mood !== 'swim' && own.mood !== 'fall') drawPlayerRing(pen, own.x, own.y, own.size, time, isCalm)
      const options = { isCalm }
      for (const { look, x, y, size: shownSize, mood, facing, progress, seed, isPlayer } of drawn) {
        // Anyone standing in front of the player's own creature turns see-through, so it is never hidden.
        const isInTheWay = own !== undefined && !isPlayer && own.mood !== 'fall' && y > own.y && y - own.y < shownSize * 1.5 && Math.abs(x - own.x) < (shownSize + own.size) * 0.42
        if (isInTheWay) pen.globalAlpha = 0.3
        drawCreatureWith(options, pen, look, x, y, shownSize, { mood, time, facing, progress }, seed)
        if (isInTheWay) pen.globalAlpha = 1
      }
      specks.draw(pen, delta)
      drawTags(pen, tags, clamp(size * 0.21, 10, 13), width)
      if (own && own.mood !== 'fall') drawPlayerArrow(pen, own.x, own.y - own.size * (own.mood === 'swim' ? 0.98 : 1.62), clamp(size * 0.55, 18, 40), time, isCalm)
    },

    toIce(canvasX, canvasY, width, height) {
      const { across, depth } = fromFloor(layoutOf(width, height).floor, canvasX, canvasY)
      return { x: across, y: depth }
    },
  }
}
