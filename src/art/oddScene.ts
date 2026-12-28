import type { CreatureLook } from '../game/creature.ts'
import { createRandom } from '../game/random.ts'
import { drawCreatureWith } from './creature.ts'
import { paintGlow } from './furniture.ts'
import { drawBadge, paintReeds, paintShore, paintSky, paintWater } from './scenery.ts'
import { INK, LANTERN, TAU, clamp, createLayer, drawLayer, easeOutBack, ellipse, paint, pixelScale, smoothStep, tracePolygon, type Point } from './shared.ts'
import type { OddScene } from './types.ts'

/** Screens wider than this keep a scoreboard down the right; narrower ones keep it along the bottom. */
const WIDE = 760
const BOARD_WIDE = 272
const BOARD_TALL = 88

/** Where everything sits for one canvas size and one size of crowd. Each creature stands in its own cell. */
interface Layout {
  width: number; height: number; columns: number; rows: number
  /** The part of the canvas left for the picture, clear of the question and the scoreboard. */
  area: { left: number; top: number; right: number; bottom: number }
  left: number; top: number; cellWide: number; cellTall: number; size: number
}
function layoutOf(width: number, height: number, columns: number, rows: number): Layout {
  const isWide = width > WIDE
  const pad = clamp(Math.min(width, height) * 0.03, 8, 26)
  const area = { left: 0, top: height * 0.2, right: isWide ? width - BOARD_WIDE : width, bottom: isWide ? height : height - BOARD_TALL }
  const wide = area.right - area.left - pad * 2
  const tall = area.bottom - area.top - pad * 2.4
  // Each cell is wider and taller than its creature, so tails and tall hats never reach a neighbour.
  const size = Math.min(wide / columns / 1.62, tall / rows / 1.86, 112)
  const cellWide = Math.min(wide / columns, size * 2.15)
  const cellTall = Math.min(tall / rows, size * 2.05)
  return {
    width, height, columns, rows, area, size, cellWide, cellTall,
    left: (area.left + area.right) / 2 - (cellWide * columns) / 2, top: area.top + pad * 1.2 + (tall - cellTall * rows) / 2,
  }
}
/** Where the creature in a cell stands: the middle of its step. */
const standAt = (layout: Layout, cell: number): { x: number; y: number } => ({
  x: layout.left + ((cell % layout.columns) + 0.5) * layout.cellWide,
  y: layout.top + (Math.floor(cell / layout.columns) + 1) * layout.cellTall - layout.size * 0.2,
})

function paintBackdrop(pen: CanvasRenderingContext2D, width: number, height: number) {
  const random = createRandom(41)
  const horizon = height * 0.44
  paintSky(pen, width, horizon, random, null)
  paintShore(pen, width, horizon, height * 0.04, random)
  paintWater(pen, width, horizon, height * 0.62, random)
  // The bank the steps stand on: two layers of grass, cut like paper.
  for (const [colour, lift, ripple] of [['#3f7a63', 0.6, 2.1], ['#2f6452', 0.635, 3.4]] as const) {
    pen.beginPath()
    pen.moveTo(0, height)
    for (let step = 0; step <= 40; step += 1) pen.lineTo((step / 40) * width, height * lift + Math.sin((step / 40) * ripple * 6 + ripple) * height * 0.008)
    pen.lineTo(width, height)
    pen.closePath()
    paint(pen, colour)
  }
  paintReeds(pen, width * 0.02, height * 0.63, height * 0.16, random)
  paintReeds(pen, width * 0.975, height * 0.64, height * 0.2, random)
}

const WOOD = ['#c58a56', '#b87c4b'] as const
/** The tiered steps, like a small grandstand seen from the front, with a rail of bunting behind the top row. */
function paintSteps(pen: CanvasRenderingContext2D, layout: Layout) {
  const { left, top, cellWide, cellTall, columns, rows, size } = layout
  const edge = size * 0.3
  const from = left - edge
  const wide = cellWide * columns + edge * 2
  const tread = (row: number) => top + (row + 1) * cellTall - size * 0.2
  const foot = tread(rows - 1) + size * 0.34

  // Two posts and a rail behind the back row, hung with bunting.
  const railY = top + size * 0.1
  pen.fillStyle = '#6a4633'
  for (const postX of [from + edge * 0.5, from + wide - edge * 0.5]) pen.fillRect(postX - size * 0.05, railY - size * 0.1, size * 0.1, tread(0) - railY + size * 0.1)
  const flags = ['#d9604c', '#f2c14e', '#5fa3a0', '#f0dcb8', '#c9647e', '#77b85c']
  const sag = (along: number): Point => [from + edge * 0.5 + along * (wide - edge), railY + Math.sin(along * Math.PI) * size * 0.16]
  pen.beginPath()
  for (let step = 0; step <= 24; step += 1) pen.lineTo(...sag(step / 24))
  paint(pen, null, '#f0dcb8', 1.5)
  const count = Math.max(Math.round(wide / (size * 0.42)), 5)
  for (let flag = 0; flag < count; flag += 1) {
    const [fromX, fromY] = sag((flag + 0.2) / count)
    const [toX, toY] = sag((flag + 0.8) / count)
    pen.beginPath()
    tracePolygon(pen, [[fromX, fromY], [toX, toY], [(fromX + toX) / 2, (fromY + toY) / 2 + size * 0.2]])
    paint(pen, flags[flag % flags.length] as string, 'rgba(42,27,61,0.5)', 1)
  }

  // Each step is a board to stand on, with the front of the step below it.
  ellipse(pen, from + wide / 2, foot, wide * 0.54, size * 0.16)
  paint(pen, 'rgba(20,34,40,0.35)')
  for (let row = 0; row < rows; row += 1) {
    const stepTop = tread(row)
    const stepBottom = row === rows - 1 ? foot : tread(row + 1)
    // Lower steps stick out a little further, as steps do.
    const grow = (row / Math.max(rows - 1, 1)) * edge * 0.5
    pen.beginPath()
    pen.roundRect(from - grow, stepTop, wide + grow * 2, stepBottom - stepTop + (row === rows - 1 ? 0 : size * 0.1), size * 0.06)
    paint(pen, WOOD[row % 2] as string, '#7d4c30', 1.5)
    pen.beginPath()
    for (let seam = 1; seam < columns * 2; seam += 1) {
      const seamX = from + (seam / (columns * 2)) * wide + (row % 2) * cellWide * 0.18
      pen.moveTo(seamX, stepTop + size * 0.12)
      pen.lineTo(seamX, stepBottom)
    }
    paint(pen, null, 'rgba(125,76,48,0.45)', 1)
    pen.beginPath()
    pen.roundRect(from - grow - size * 0.04, stepTop - size * 0.05, wide + grow * 2 + size * 0.08, size * 0.15, size * 0.05)
    paint(pen, '#e2b27c', '#7d4c30', 1.5)
  }
}

/** A small five-pointed star. */
function traceStar(pen: CanvasRenderingContext2D, starX: number, starY: number, radius: number, turn: number) {
  pen.beginPath()
  for (let point = 0; point < 10; point += 1) {
    const reach = point % 2 === 0 ? radius : radius * 0.45
    pen.lineTo(starX + Math.cos(turn + (point / 10) * TAU) * reach, starY + Math.sin(turn + (point / 10) * TAU) * reach)
  }
  pen.closePath()
}

/** True when two looks differ only in the face: then a cheer, which changes the face, would hide the answer. */
const differByFace = (first: CreatureLook | undefined, second: CreatureLook | undefined) => first !== undefined && second !== undefined && first.face !== second.face

export function createOddScene(): OddScene {
  let layout = layoutOf(1, 1, 3, 2)
  const backdrop = createLayer(paintBackdrop)
  const steps = createLayer((pen) => paintSteps(pen, layout))
  let cells = 0
  /** The last cell the visitor pointed at: the view never says which one a guess was. */
  let lastCell: number | null = null
  let dealtRound = -1
  let dealtAt = 0

  return {
    draw({ pen, width, height, time, view, playerId, isCalm }) {
      // In the pause before the first round the crowd has not arrived, so the steps stand ready and empty.
      const columns = view.columns
      const rows = Math.max(Math.ceil(view.crowd.length / columns), view.crowd.length === 0 ? 2 : 1)
      if (layout.width !== width || layout.height !== height || layout.columns !== columns || layout.rows !== rows) layout = layoutOf(width, height, columns, rows)
      cells = view.crowd.length
      if (view.round !== dealtRound && cells > 0) {
        dealtRound = view.round
        dealtAt = time
        lastCell = null
      }
      const { size } = layout
      const scale = pixelScale(pen)
      const own = view.players.find(({ id }) => id === playerId)
      const dazed = view.phase === 'look' ? own?.dazed ?? 0 : 0
      const isRevealed = view.odd !== null && cells > 0

      drawLayer(pen, backdrop(width, height, scale))
      // A wrong guess rattles the whole stand for a moment.
      const rattle = isCalm || dazed < 1.65 ? 0 : Math.sin(time * 62) * size * 0.05 * ((dazed - 1.65) / 0.35)
      pen.save()
      pen.translate(rattle, 0)
      drawLayer(pen, steps(width, height, scale, `${columns}x${rows}`))

      const draw = (cell: number, isLit: boolean) => {
        const look = view.crowd[cell]
        if (!look) return
        const spot = standAt(layout, cell)
        // Everyone hops onto the steps at the start of a round, back row first.
        const arrived = isCalm ? 1 : easeOutBack(clamp((time - dealtAt - Math.floor(cell / columns) * 0.035) / 0.26, 0, 1))
        // Cheering changes the face, so an odd one that differs by its face bounces instead.
        const isFaceOnly = differByFace(look, view.crowd[cell === 0 ? 1 : 0])
        const bounce = isLit && isFaceOnly && !isCalm ? Math.abs(Math.sin(time * 6.5)) * size * 0.16 : 0
        // Same size, same way round, never blinking: only the breathing is out of step.
        drawCreatureWith({ isSteady: true, isCalm }, pen, look, spot.x, spot.y - bounce, size * arrived, { mood: isLit && !isFaceOnly ? 'cheer' : 'idle', time, facing: 1 }, (cell * 0.377) % 1)
      }
      for (let cell = 0; cell < cells; cell += 1) if (!isRevealed || cell !== view.odd) draw(cell, false)
      pen.restore()

      if (isRevealed || dazed > 0) {
        // The picture dims: fully for the reveal, and while a wrong guess is being sat out.
        const dim = isRevealed ? 0.58 * smoothStep(0, 0.35, view.total - view.left) : 0.42 * smoothStep(0, 0.25, dazed)
        pen.fillStyle = `rgba(24,14,40,${(view.phase === 'over' ? 0.58 : dim).toFixed(3)})`
        pen.fillRect(0, 0, width, height)
      }
      if (isRevealed && view.odd !== null) {
        // A spotlight on the odd one out.
        const spot = standAt(layout, view.odd)
        pen.beginPath()
        tracePolygon(pen, [[spot.x - size * 0.25, layout.area.top], [spot.x + size * 0.25, layout.area.top], [spot.x + size * 0.85, spot.y], [spot.x - size * 0.85, spot.y]])
        paint(pen, 'rgba(255,236,170,0.2)')
        paintGlow(pen, spot.x, spot.y - size * 0.55, size * 1.5, 0.55, '255,226,150')
        ellipse(pen, spot.x, spot.y, size * 0.85, size * 0.2)
        paint(pen, 'rgba(255,236,170,0.5)', LANTERN, Math.max(size * 0.04, 1.5))
        draw(view.odd, true)
      }

      const marked = lastCell !== null && lastCell < cells ? standAt(layout, lastCell) : null
      if (marked && dazed > 0) {
        // The wrong one gets a cross, and stars go round above it.
        drawBadge(pen, marked.x + size * 0.5, marked.y - size * 0.95, Math.max(size * 0.24, 9), false)
        for (let star = 0; star < 5; star += 1) {
          const turn = (isCalm ? 0 : time * 3.2) + (star / 5) * TAU
          traceStar(pen, marked.x + Math.cos(turn) * size * 0.62, marked.y - size * 1.42 + Math.sin(turn) * size * 0.17, Math.max(size * 0.13, 4.5), turn)
          paint(pen, Math.sin(turn) > 0 ? LANTERN : '#fff4d6', INK, 1.2)
        }
      } else if (marked && own?.foundAt != null && view.phase === 'look') {
        // Found: a ring and a tick on the one the visitor picked.
        ellipse(pen, marked.x, marked.y, size * 0.8, size * 0.19)
        paint(pen, null, LANTERN, Math.max(size * 0.05, 2))
        drawBadge(pen, marked.x + size * 0.5, marked.y - size * 0.95, Math.max(size * 0.24, 9), true)
      }
    },

    at(canvasX, canvasY) {
      const { left, top, cellWide, cellTall, columns, rows, size } = layout
      if (cells === 0) return null
      // The cells fill the whole grid edge to edge, with a little slack all round, so a near miss still counts.
      const slack = size * 0.3
      const wide = cellWide * columns
      const tall = cellTall * rows
      if (canvasX < left - slack || canvasX > left + wide + slack || canvasY < top - slack || canvasY > top + tall + slack) return null
      const column = clamp(Math.floor((canvasX - left) / cellWide), 0, columns - 1)
      const row = clamp(Math.floor((canvasY - top) / cellTall), 0, rows - 1)
      const cell = row * columns + column
      if (cell >= cells) return null
      lastCell = cell
      return cell
    },
  }
}
