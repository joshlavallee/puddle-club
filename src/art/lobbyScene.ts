import { createRandom } from '../game/random.ts'
import { drawCreature } from './creature.ts'
import {
  CLOCK, STOVE, paintArchWindow, paintArmchair, paintBoatShelf, paintClock, paintCushions, paintFloorLamp, paintGlow, paintLantern, paintPegs, paintPicture,
  paintPorthole, paintSideTable, paintStove, paintTeaTable, paintTubSofa, paintWellies, type Painter,
} from './furniture.ts'
import { drawPlayerArrow, drawPlayerRing, drawTags, type Tag } from './scenery.ts'
import {
  clamp, createGlides, createLayer, createStamps, drawLayer, drawStamp, easeOutBack, ellipse, fromFloor, hashText, lerp, onFloor, paint, pixelScale,
  tracePolygon, type Floor, type Point,
} from './shared.ts'
import type { LobbyScene } from './types.ts'

/** Something against the back wall: what it is and how far across (0 to 1). */
interface Fitting { painter: Painter; across: number; isLantern?: boolean; isStove?: boolean; isClock?: boolean; isForward?: boolean; isHung?: boolean }
/** Something standing out on the floor, sorted in among the guests. `x` and `y` are floor units; `box` is its size in room pixels. */
interface Prop { name: string; painter: Painter; x: number; y: number; radius: number; box: { left: number; top: number; width: number; height: number } }

/** Where everything sits for one canvas size. `room` scales the furniture's room pixels to the canvas. */
interface Layout { width: number; height: number; wallY: number; room: number; size: number; floor: Floor; fittings: Fitting[]; propScale: number }

const PROPS: readonly Prop[] = [
  { name: 'tea', painter: paintTeaTable, x: 0.2, y: 0.46, radius: 0.09, box: { left: -112, top: -100, width: 224, height: 112 } },
  { name: 'lamp', painter: paintFloorLamp, x: 0.945, y: 0.44, radius: 0.04, box: { left: -160, top: -370, width: 350, height: 384 } },
  { name: 'cushions', painter: paintCushions, x: 0.72, y: 0.84, radius: 0.065, box: { left: -72, top: -90, width: 144, height: 96 } },
]
/**
 * Where the floor furniture stands, for the walking code to steer round. `x` and `y` are in floor units,
 * 0 to 1 across and down, the same at every size of room; `radius` is a share of the floor's width.
 */
export const LOBBY_BLOCKS: readonly { x: number; y: number; radius: number }[] = PROPS.map(({ x, y, radius }) => ({ x, y, radius }))

function layoutOf(width: number, height: number): Layout {
  const isWide = width > height * 1.15
  const wallY = height * (isWide ? 0.47 : 0.4)
  const room = Math.min(wallY / 380, isWide ? (width / 1440) * 1.12 : width / 500)
  const size = clamp(Math.min(width, height) * 0.115, 40, 92)
  const floor: Floor = { centre: width / 2, farY: wallY + size * 0.34, nearY: height - size * 0.42, farHalf: width * 0.43, nearHalf: width * 0.47 }
  // How much wall there is decides how much furniture goes along it.
  const span = width / room
  const lantern = (across: number, drop: number): Fitting => ({ painter: paintLantern(drop), across, isLantern: true })
  let fittings: Fitting[]
  if (span >= 1250) {
    fittings = [
      { painter: paintBoatShelf, across: 0.065 }, { painter: paintArchWindow(2), across: 0.2, isHung: true }, { painter: paintStove, across: 0.34, isStove: true },
      { painter: paintPicture(1), across: 0.413, isHung: true }, { painter: paintPorthole, across: 0.5, isHung: true }, { painter: paintTubSofa, across: 0.5 },
      { painter: paintClock, across: 0.66, isClock: true }, { painter: paintArchWindow(3), across: 0.79, isHung: true }, { painter: paintPegs, across: 0.93, isHung: true },
      { painter: paintArmchair, across: 0.925, isForward: true }, lantern(0.27, 62), lantern(0.6, 40), lantern(0.865, 30),
    ]
  } else if (span >= 690) {
    fittings = [
      { painter: paintArchWindow(2), across: 0.16, isHung: true }, { painter: paintSideTable, across: 0.16, isForward: true },
      { painter: paintStove, across: 0.4, isStove: true }, { painter: paintPicture(1), across: 0.6, isHung: true }, { painter: paintPicture(2), across: 0.72, isHung: true },
      { painter: paintArmchair, across: 0.66, isForward: true }, { painter: paintClock, across: 0.89, isClock: true }, lantern(0.29, 50), lantern(0.78, 36),
    ]
  } else {
    fittings = [
      { painter: paintArchWindow(2), across: 0.21, isHung: true }, { painter: paintSideTable, across: 0.2, isForward: true }, { painter: paintStove, across: 0.5, isStove: true },
      { painter: paintArchWindow(3), across: 0.79, isHung: true }, { painter: paintWellies, across: 0.8, isForward: true }, lantern(0.355, 34), lantern(0.645, 52),
    ]
  }
  // Floor furniture shrinks on a narrow floor, so that it still fits the space the walkers leave round it.
  return { width, height, wallY, room, size, floor, fittings, propScale: Math.min(room * 0.92, floor.nearHalf * 2 * 0.0014) }
}

/** The whole room without its guests: wall, ceiling, floor, and everything along the back wall. */
function paintRoom(pen: CanvasRenderingContext2D, { width, height, wallY, room, floor, fittings }: Layout) {
  const random = createRandom(15)
  // Wallpaper in soft stripes with a scatter of tiny motifs, over panelling.
  pen.fillStyle = '#643f6b'
  pen.fillRect(0, 0, width, wallY)
  const stripe = 46 * room
  for (let stripeX = stripe * 0.3; stripeX < width; stripeX += stripe) {
    pen.fillStyle = '#6d4673'
    pen.fillRect(stripeX, 0, stripe * 0.5, wallY)
    for (let motifY = stripe * 0.6; motifY < wallY * 0.7; motifY += stripe * 0.95) {
      ellipse(pen, stripeX + stripe * 0.75, motifY + ((stripeX / stripe) % 2 > 1 ? stripe * 0.4 : 0), 2.4 * room, 3.6 * room)
      paint(pen, 'rgba(255,220,190,0.2)')
    }
  }
  const panelTop = wallY - 112 * room
  pen.fillStyle = '#3d6f72'
  pen.fillRect(0, panelTop, width, wallY - panelTop)
  pen.beginPath()
  for (let boardX = 0; boardX < width; boardX += 34 * room) {
    pen.moveTo(boardX, panelTop + 8 * room)
    pen.lineTo(boardX, wallY)
  }
  paint(pen, null, '#2f5a5f', 1.5)
  pen.fillStyle = '#2b5056'
  pen.fillRect(0, panelTop - 5 * room, width, 12 * room)
  pen.fillStyle = 'rgba(255,255,255,0.12)'
  pen.fillRect(0, panelTop - 5 * room, width, 2.5 * room)
  // The top of the wall falls into shadow under the beams.
  const gloom = pen.createLinearGradient(0, 0, 0, wallY)
  gloom.addColorStop(0, 'rgba(34,20,50,0.6)')
  gloom.addColorStop(0.45, 'rgba(34,20,50,0)')
  pen.fillStyle = gloom
  pen.fillRect(0, 0, width, wallY)

  // Floorboards run towards you, fanning out, in three warm tones.
  const planks = Math.max(Math.round(width / (84 * room)), 6)
  const fan = 1.32
  const tones = ['#b97b4b', '#c48954', '#ad7044', '#bf8350']
  const boardEdge = (plank: number, depth: number) => floor.centre + (plank / planks - 0.5) * width * lerp(1, fan, depth)
  for (let plank = -2; plank < planks + 2; plank += 1) {
    pen.beginPath()
    tracePolygon(pen, [[boardEdge(plank, 0), wallY], [boardEdge(plank + 1, 0), wallY], [boardEdge(plank + 1, 1), height], [boardEdge(plank, 1), height]])
    paint(pen, tones[(plank + 8) % tones.length] as string, '#8a5636', 1.4)
    // Where one board ends and the next begins, and a knot or two.
    for (let joint = 0; joint < 2; joint += 1) {
      const depth = random()
      const jointY = lerp(wallY, height, depth)
      pen.beginPath()
      pen.moveTo(boardEdge(plank, depth), jointY)
      pen.lineTo(boardEdge(plank + 1, depth), jointY)
      paint(pen, null, '#8a5636', 1.4)
      ellipse(pen, lerp(boardEdge(plank, depth), boardEdge(plank + 1, depth), 0.2 + random() * 0.6), jointY + (random() - 0.3) * 90 * room, 3.2 * room, 1.6 * room)
      paint(pen, 'rgba(110,66,40,0.5)')
    }
  }
  pen.fillStyle = '#2b5056'
  pen.fillRect(0, wallY - 9 * room, width, 11 * room)
  const underfoot = pen.createLinearGradient(0, wallY, 0, height)
  underfoot.addColorStop(0, 'rgba(42,22,50,0.42)')
  underfoot.addColorStop(0.3, 'rgba(42,22,50,0.05)')
  underfoot.addColorStop(1, 'rgba(42,22,50,0.3)')
  pen.fillStyle = underfoot
  pen.fillRect(0, wallY, width, height - wallY)

  // A round rag rug in the middle of the floor.
  const rug = onFloor(floor, 0.04, 0.5)
  const rugWide = floor.nearHalf * 0.56
  const rugDeep = (floor.nearY - floor.farY) * 0.3
  for (const [ring, colour] of [[1, '#7c4a86'], [0.9, '#f0dcb8'], [0.8, '#3f8f8a'], [0.55, '#e2a85a'], [0.42, '#3f8f8a'], [0.2, '#c9647e']] as const) {
    ellipse(pen, rug.x, rug.y, rugWide * ring, rugDeep * ring)
    paint(pen, colour, ring === 1 ? '#4d2c58' : null, 2)
  }
  pen.setLineDash([3 * room + 1, 7 * room + 2])
  for (const ring of [0.95, 0.68, 0.31]) {
    ellipse(pen, rug.x, rug.y, rugWide * ring, rugDeep * ring)
    paint(pen, null, 'rgba(42,27,61,0.3)', 1.6)
  }
  pen.setLineDash([])

  // Furniture along the wall, each piece with a soft shadow where it meets the floor.
  for (const { painter, across, isLantern, isForward, isHung } of fittings) {
    pen.save()
    // Most pieces stand against the skirting board; a few stand a step out into the room.
    pen.translate(across * width, isLantern ? 0 : wallY + (isForward ? 16 : 4) * room)
    if (!isLantern && !isHung) {
      ellipse(pen, 0, 0, 70 * room, 7 * room)
      paint(pen, 'rgba(42,22,50,0.22)')
    }
    pen.scale(room, room)
    painter(pen)
    pen.restore()
    // Each lantern throws a pool of light on the floor.
    if (isLantern) {
      pen.save()
      pen.translate(across * width, lerp(floor.farY, floor.nearY, 0.3))
      pen.scale(1, 0.34)
      paintGlow(pen, 0, 0, 250 * room, 0.3)
      pen.restore()
    }
  }

  // Beams, and a string of bunting.
  pen.fillStyle = '#3b2238'
  pen.fillRect(0, 0, width, 20 * room)
  for (let beamX = 60 * room; beamX < width; beamX += 230 * room) {
    pen.beginPath()
    pen.roundRect(beamX, -4, 26 * room, 34 * room, 4 * room)
    paint(pen, '#4d2d45', '#2a1830', 1.5)
  }
  const flags = ['#d9604c', '#f2c14e', '#5fa3a0', '#f0dcb8', '#c9647e', '#77b85c']
  const loops = Math.max(Math.round(width / (420 * room)), 1)
  for (let loop = 0; loop < loops; loop += 1) {
    const from = (loop / loops) * width
    const wide = width / loops
    const sag = (along: number): Point => [from + along * wide, 22 * room + Math.sin(along * Math.PI) * 30 * room]
    pen.beginPath()
    for (let step = 0; step <= 20; step += 1) pen.lineTo(...sag(step / 20))
    paint(pen, null, '#f0dcb8', 1.5)
    const count = Math.max(Math.round(wide / (38 * room)), 4)
    for (let flag = 0; flag < count; flag += 1) {
      const [fromX, fromY] = sag((flag + 0.2) / count)
      const [toX, toY] = sag((flag + 0.8) / count)
      pen.beginPath()
      tracePolygon(pen, [[fromX, fromY], [toX, toY], [(fromX + toX) / 2, (fromY + toY) / 2 + 22 * room]])
      paint(pen, flags[(flag + loop * 2) % flags.length] as string, 'rgba(42,27,61,0.55)', 1.2)
    }
  }
  // The corners of the room fall away into the dusk.
  const corners = pen.createRadialGradient(width / 2, height * 0.56, Math.min(width, height) * 0.42, width / 2, height * 0.56, Math.hypot(width, height) * 0.62)
  corners.addColorStop(0, 'rgba(30,16,46,0)')
  corners.addColorStop(1, 'rgba(30,16,46,0.5)')
  pen.fillStyle = corners
  pen.fillRect(0, 0, width, height)
}

interface Drawn { y: number; draw: () => void }

export function createLobbyScene(): LobbyScene {
  let layout = layoutOf(1, 1)
  const backdrop = createLayer((pen) => paintRoom(pen, layout))
  const stamps = createStamps(12)
  const glides = createGlides(14, 0.3)

  return {
    draw({ pen, width, height, time, delta, view, playerId, isCalm }) {
      if (layout.width !== width || layout.height !== height) layout = layoutOf(width, height)
      const { floor, size, room, wallY } = layout
      const scale = pixelScale(pen)
      drawLayer(pen, backdrop(width, height, scale))

      // Small signs of life along the wall. They stay still for anyone who asks for calm.
      for (const { across, isLantern, isStove, isClock } of layout.fittings) {
        const fittingX = across * width
        if (isLantern && !isCalm) {
          // The lanterns breathe, slowly: nothing so quick as a flicker.
          pen.globalAlpha = 0.5 + Math.sin(time * 1.3 + across * 40) * 0.5
          pen.save()
          pen.translate(fittingX, 0)
          pen.scale(room, room)
          paintGlow(pen, 0, 90, 120, 0.16)
          pen.restore()
          pen.globalAlpha = 1
        } else if (isStove) {
          // Steam curls from the kettle.
          for (let wisp = 0; wisp < 3; wisp += 1) {
            const risen = isCalm ? (wisp + 0.5) / 3 : (time * 0.45 + wisp / 3) % 1
            ellipse(pen, fittingX + (STOVE.spoutX + Math.sin(risen * 5 + wisp) * 7 + risen * 10) * room, wallY + (STOVE.spoutY - risen * 62) * room, (5 + risen * 9) * room, (5 + risen * 8) * room)
            paint(pen, `rgba(255,244,236,${(0.42 * (1 - risen)).toFixed(3)})`)
          }
        } else if (isClock) {
          const swing = isCalm ? 0 : Math.sin(time * 2.6) * 0.26
          pen.save()
          pen.translate(fittingX, wallY + 4 * room)
          pen.scale(room, room)
          pen.rotate(CLOCK.lean)
          pen.translate(0, CLOCK.pivotY)
          pen.rotate(swing)
          pen.beginPath()
          pen.moveTo(0, 0)
          pen.lineTo(0, CLOCK.long)
          paint(pen, null, '#e0b356', 3)
          ellipse(pen, 0, CLOCK.long, 11, 11)
          paint(pen, '#e0b356', '#7a5a22', 2)
          pen.restore()
        }
      }

      const drawn: Drawn[] = []
      const tags: Tag[] = []
      const { propScale } = layout
      for (const prop of PROPS) {
        const spot = onFloor(floor, prop.x * 2 - 1, prop.y)
        const box = { left: prop.box.left * propScale, top: prop.box.top * propScale, width: prop.box.width * propScale, height: prop.box.height * propScale }
        const stamp = stamps.get(`${prop.name}|${(propScale * scale).toFixed(3)}`, box, scale, (stampPen) => {
          stampPen.scale(propScale, propScale)
          ellipse(stampPen, 0, 0, prop.box.width * (prop.name === 'lamp' ? 0.1 : 0.4), 9)
          paint(stampPen, 'rgba(42,22,50,0.3)')
          prop.painter(stampPen)
        })
        drawn.push({ y: spot.y, draw() {
          pen.save()
          pen.translate(Math.round(spot.x), Math.round(spot.y))
          drawStamp(pen, stamp)
          pen.restore()
        } })
      }

      const seen = new Set<string>()
      let own: { x: number; y: number; size: number } | null = null
      for (const guest of view.guests) {
        seen.add(guest.id)
        const isPlayer = guest.id === playerId
        const glide = glides.step(guest.id, guest.x, guest.y, delta, time)
        const spot = onFloor(floor, clamp(glide.x, 0, 1) * 2 - 1, clamp(glide.y, 0, 1))
        // Newcomers pop into place, unless they were there when the doors opened.
        const age = time - glide.bornAt
        const grown = glide.bornAt < 0.1 || isCalm ? 1 : easeOutBack(clamp(age / 0.32, 0, 1))
        const shown = size * lerp(0.8, 1, glide.y) * grown
        const seed = hashText(guest.id)
        if (isPlayer) own = { x: spot.x, y: spot.y, size: shown }
        drawn.push({ y: spot.y + (isPlayer ? 0.01 : 0), draw() {
          if (isPlayer) drawPlayerRing(pen, spot.x, spot.y, shown, time, isCalm)
          // Anyone standing in front of the player's own creature turns see-through, so it is never hidden.
          const isInTheWay = own !== null && !isPlayer && spot.y > own.y && spot.y - own.y < shown * 1.5 && Math.abs(spot.x - own.x) < (shown + own.size) * 0.42
          pen.globalAlpha = (isCalm ? clamp(age / 0.25, 0, 1) : 1) * (isInTheWay ? 0.3 : 1)
          drawCreature(pen, guest.look, spot.x, spot.y, shown, { mood: guest.isWalking ? 'walk' : 'idle', time, facing: guest.facing }, seed)
          pen.globalAlpha = 1
        } })
        tags.push({ name: guest.name, x: spot.x, y: spot.y + shown * 0.13, isPlayer })
      }
      glides.keepOnly(seen)

      // Far to near, so whoever is in front overlaps whoever is behind.
      drawn.sort((first, second) => first.y - second.y)
      for (const item of drawn) item.draw()
      drawTags(pen, tags, clamp(size * 0.19, 10, 14), width)
      if (own) drawPlayerArrow(pen, own.x, own.y - own.size * 1.64, clamp(own.size * 0.55, 18, 44), time, isCalm)
    },

    toFloor(canvasX, canvasY, width, height) {
      const { across, depth } = fromFloor(layoutOf(width, height).floor, canvasX, canvasY)
      return { x: (across + 1) / 2, y: depth }
    },
  }
}
