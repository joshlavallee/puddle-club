import type { BackdropId } from '../game/backdrops.ts'
import { drawCreature } from './creature.ts'
import { clubhouse } from './rooms/clubhouse.ts'
import { greenhouse } from './rooms/greenhouse.ts'
import { grotto } from './rooms/grotto.ts'
import { jetty } from './rooms/jetty.ts'
import type { Room, RoomLayout, RoomProp } from './rooms/room.ts'
import { drawPlayerArrow, drawPlayerRing, drawTags, type Tag } from './scenery.ts'
import { clamp, createGlides, createLayer, createStamps, drawLayer, drawStamp, easeOutBack, ellipse, fromFloor, hashText, lerp, onFloor, paint, pixelScale } from './shared.ts'
import type { LobbyScene } from './types.ts'

/** The lobby: whichever room the club is meeting in, with its guests pottering about the floor. */

const ROOMS: Record<BackdropId, Room> = { clubhouse, greenhouse, jetty, grotto }

/**
 * Where each room's floor furniture stands, for the walking code to steer round. `x` and `y` are in floor units,
 * 0 to 1 across and down, the same at every size of room; `radius` is a share of the floor's width.
 */
const blocksOf = ({ props }: Room) => props.map(({ x, y, radius }) => ({ x, y, radius }))
export const LOBBY_BLOCKS: Record<BackdropId, readonly { x: number; y: number; radius: number }[]> = {
  clubhouse: blocksOf(clubhouse), greenhouse: blocksOf(greenhouse), jetty: blocksOf(jetty), grotto: blocksOf(grotto),
}

/**
 * One painted room and one set of furniture is kept for the whole lobby, not one for each scene, so that
 * changing rooms hands the last room's memory straight back.
 */
let paintPending: (pen: CanvasRenderingContext2D) => void = () => {}
const backdropLayer = createLayer((pen) => paintPending(pen))
const stamps = createStamps(12)

/** Paints a piece of floor furniture around the spot it stands on, in room pixels. */
function paintProp(pen: CanvasRenderingContext2D, prop: RoomProp, shadow: string) {
  ellipse(pen, 0, 0, prop.shadow, 9)
  paint(pen, shadow)
  prop.painter(pen)
}

interface Drawn { y: number; draw: () => void }

export function createLobbyScene(backdrop: BackdropId): LobbyScene {
  const room = ROOMS[backdrop]
  let layout = room.layoutOf(1, 1)
  const glides = createGlides(14, 0.3)

  return {
    draw({ pen, width, height, time, delta, view, playerId, isCalm }) {
      if (layout.width !== width || layout.height !== height) layout = room.layoutOf(width, height)
      const { floor, size, propScale } = layout
      const scale = pixelScale(pen)
      paintPending = (layerPen) => room.paint(layerPen, layout)
      drawLayer(pen, backdropLayer(width, height, scale, backdrop))
      room.stir(pen, layout, time, isCalm, stamps)

      const drawn: Drawn[] = []
      const tags: Tag[] = []
      for (const prop of room.props) {
        const spot = onFloor(floor, prop.x * 2 - 1, prop.y)
        const box = { left: prop.box.left * propScale, top: prop.box.top * propScale, width: prop.box.width * propScale, height: prop.box.height * propScale }
        const stamp = stamps.get(`${backdrop}|${prop.name}|${(propScale * scale).toFixed(3)}`, box, scale, (stampPen) => {
          stampPen.scale(propScale, propScale)
          paintProp(stampPen, prop, room.shadow)
        })
        drawn.push({ y: spot.y, draw() {
          pen.save()
          pen.translate(Math.round(spot.x), Math.round(spot.y))
          drawStamp(pen, stamp)
          if (prop.life) {
            pen.scale(propScale, propScale)
            prop.life(pen, time, isCalm)
          }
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
      room.veil?.(pen, layout, time, isCalm)
      drawTags(pen, tags, clamp(size * 0.19, 10, 14), width)
      if (own) drawPlayerArrow(pen, own.x, own.y - own.size * 1.64, clamp(own.size * 0.55, 18, 44), time, isCalm)
    },

    toFloor(canvasX, canvasY, width, height) {
      const { across, depth } = fromFloor(room.layoutOf(width, height).floor, canvasX, canvasY)
      return { x: (across + 1) / 2, y: depth }
    },
  }
}

/** Thumbnails are painted as a room this wide and shrunk to fit, so that outlines keep their weight. */
const PREVIEW_WIDE = 560

/**
 * Paints a room without its guests, `width` by `height`, from the pen's (0, 0): a thumbnail for choosing between
 * rooms. Nothing moves and nothing is kept, so call it once for each picture, not every frame.
 */
export function paintBackdropPreview(pen: CanvasRenderingContext2D, backdrop: BackdropId, width: number, height: number) {
  const room = ROOMS[backdrop]
  const grow = Math.max(PREVIEW_WIDE / Math.max(width, 1), 1)
  const layout: RoomLayout = room.layoutOf(width * grow, height * grow)
  pen.save()
  pen.beginPath()
  pen.rect(0, 0, width, height)
  pen.clip()
  pen.scale(1 / grow, 1 / grow)
  pen.lineJoin = pen.lineCap = 'round'
  room.paint(pen, layout)
  // A moment with everything in view: steam risen, ripples spread.
  room.stir(pen, layout, 4, true, createStamps(8))
  for (const prop of [...room.props].sort((first, second) => first.y - second.y)) {
    const spot = onFloor(layout.floor, prop.x * 2 - 1, prop.y)
    pen.save()
    pen.translate(spot.x, spot.y)
    pen.scale(layout.propScale, layout.propScale)
    paintProp(pen, prop, room.shadow)
    prop.life?.(pen, 4, true)
    pen.restore()
  }
  room.veil?.(pen, layout, 4, true)
  pen.restore()
}
