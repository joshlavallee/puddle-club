import { createRandom, type Random } from '../../game/random.ts'
import { paintGlow, type Painter } from '../furniture.ts'
import { paintLilyPad, paintReeds } from '../scenery.ts'
import { TAU, drawStamp, ellipse, lerp, onFloor, paint, pixelScale, shade, tint, tracePolygon, traceSmooth, type Point } from '../shared.ts'
import { LINE, baseLayout, outline, paintBars, paintCorners, paintRidge, type Box, type Room, type RoomLayout, type RoomProp, type Stamps } from './room.ts'

/** The jetty: a wide wooden deck over the pond on a clear night, under a string of lights. */

const NIGHT = { top: '#0b1634', mid: '#17305c', low: '#2b5b7c', glow: '#5f97a0', water: '#235a78', deep: '#0f2a48' }
const DECK = ['#6f7ba0', '#7b88ab', '#667296', '#8391b3'] as const
const POST = '#5b5378'
const ROPE = '#e8d9b0'
const BRASS = '#d1a045'
const BULBS = ['#ffd36e', '#ff9d7a', '#fff0c4', '#9fe0c8'] as const
/** How far above the deck's far edge the horizon, the boats' waterline and the tops of the light poles are, in room pixels. */
const HORIZON = 146
const WATERLINE = 50
const POLE = 352

/** A rowing boat with its oars shipped and a lantern on a crook, painted around the middle of its waterline. */
const paintRowboat: Painter = (pen) => {
  const hull = '#d9604c'
  ellipse(pen, 0, 8, 104, 7)
  paint(pen, 'rgba(8,20,44,0.4)')
  // The lantern's light on the water.
  for (const [streakY, wide] of [[12, 20], [18, 30], [25, 16]] as const) {
    pen.beginPath()
    pen.roundRect(70 - wide / 2, streakY, wide, 2.4, 1.2)
    paint(pen, 'rgba(255,211,110,0.5)')
  }
  // The oars, laid across.
  for (const [fromX, toX] of [[-10, -84], [14, -60]] as const) {
    pen.beginPath()
    pen.moveTo(fromX, -26)
    pen.lineTo(toX, -50)
    paintBars(pen, '#c9a06a', 3)
    ellipse(pen, toX - 9, -53, 11, 4.5, 0.32)
    paint(pen, '#e6c08e', outline('#c9a06a'), 1.6)
  }
  const shape: Point[] = [[-104, -36], [-60, -25], [0, -21], [60, -25], [108, -40], [90, -8], [62, 6], [-62, 6], [-92, -8]]
  pen.beginPath()
  traceSmooth(pen, shape)
  paint(pen, hull, outline(hull), LINE)
  pen.save()
  pen.beginPath()
  traceSmooth(pen, shape)
  pen.clip()
  pen.beginPath()
  traceSmooth(pen, [[-110, -36], [-60, -22], [0, -18], [60, -22], [112, -40]], false)
  paint(pen, null, '#f3e4c9', 9)
  pen.beginPath()
  traceSmooth(pen, [[-100, -6], [-50, -2], [50, -2], [100, -8]], false)
  paint(pen, null, shade(hull, 0.22), 1.6)
  pen.restore()
  // The crook and its lantern.
  pen.beginPath()
  pen.moveTo(86, -30)
  pen.lineTo(86, -86)
  pen.quadraticCurveTo(86, -100, 72, -98)
  paintBars(pen, POST, 3.4)
  paintGlow(pen, 70, -80, 54, 0.5)
  pen.beginPath()
  pen.roundRect(63, -92, 14, 20, 5)
  paint(pen, '#ffe7a0', '#b9652c', 1.6)
  pen.beginPath()
  pen.roundRect(62, -95, 16, 5, 2)
  paint(pen, POST)
}
const ROWBOAT: Box = { left: -126, top: -138, width: 252, height: 170 }

/** A small sailing boat with its sail furled along the boom. */
const paintSailboat: Painter = (pen) => {
  const hull = '#3fa6a0'
  ellipse(pen, 0, 8, 86, 6.5)
  paint(pen, 'rgba(8,20,44,0.4)')
  pen.beginPath()
  pen.moveTo(-8, -24)
  pen.lineTo(-8, -196)
  paintBars(pen, '#c9a06a', 4.4)
  pen.beginPath()
  pen.moveTo(-8, -192)
  pen.lineTo(78, -30)
  pen.moveTo(-8, -192)
  pen.lineTo(-70, -26)
  paint(pen, null, 'rgba(232,217,176,0.6)', 1.3)
  // A pennant at the masthead.
  pen.beginPath()
  tracePolygon(pen, [[-8, -196], [-34, -188], [-8, -180]])
  paint(pen, '#ff9d7a', outline('#ff9d7a'), 1.5)
  // The boom, with the sail rolled along it and tied.
  pen.save()
  pen.translate(-8, -52)
  pen.rotate(-0.07)
  pen.beginPath()
  pen.moveTo(0, 6)
  pen.lineTo(78, 6)
  paintBars(pen, '#c9a06a', 3.4)
  pen.beginPath()
  pen.roundRect(4, -10, 68, 15, 7)
  paint(pen, '#f3e4c9', outline('#f3e4c9'), LINE)
  pen.beginPath()
  for (const tie of [20, 38, 56]) {
    pen.moveTo(tie, -11)
    pen.lineTo(tie, 7)
  }
  paint(pen, null, '#d9604c', 2.4)
  pen.restore()
  const shape: Point[] = [[-80, -30], [-30, -22], [30, -22], [84, -34], [66, -6], [44, 6], [-52, 6], [-74, -8]]
  pen.beginPath()
  traceSmooth(pen, shape)
  paint(pen, hull, outline(hull), LINE)
  pen.save()
  pen.beginPath()
  traceSmooth(pen, shape)
  pen.clip()
  pen.beginPath()
  traceSmooth(pen, [[-86, -30], [-30, -19], [30, -19], [90, -34]], false)
  paint(pen, null, '#f3e4c9', 8)
  pen.restore()
  // A little cabin with a lit window.
  pen.beginPath()
  pen.roundRect(-52, -44, 38, 21, [8, 8, 2, 2])
  paint(pen, '#f3e4c9', outline('#f3e4c9'), LINE)
  ellipse(pen, -33, -33, 6, 6)
  paint(pen, '#ffd36e', outline(BRASS), 1.6)
}
const SAILBOAT: Box = { left: -100, top: -206, width: 200, height: 226 }

/** A mooring post with a rope collar, standing at the edge of the deck. */
const paintMooring: Painter = (pen) => {
  pen.beginPath()
  pen.roundRect(-10, -58, 20, 64, [7, 7, 2, 2])
  paint(pen, POST, outline(POST), LINE)
  ellipse(pen, 0, -56, 10, 4)
  paint(pen, tint(POST, 0.22), outline(POST), 1.5)
  pen.beginPath()
  pen.moveTo(-10, -40)
  pen.quadraticCurveTo(0, -35, 10, -40)
  pen.moveTo(-10, -33)
  pen.quadraticCurveTo(0, -28, 10, -33)
  paintBars(pen, ROPE, 3, outline(ROPE))
  pen.beginPath()
  pen.moveTo(-5, -22)
  pen.lineTo(-5, -2)
  paint(pen, null, 'rgba(255,255,255,0.14)', 3)
}
const MOORING: Box = { left: -16, top: -64, width: 32, height: 74 }

/** A barrel for a table, with a storm lantern and two mugs, and a crate to sit on at either side. */
const paintBarrelTable: Painter = (pen) => {
  for (const [crateX, cushion] of [[-86, '#ff9d7a'], [86, '#5fa3a0']] as const) {
    pen.beginPath()
    pen.roundRect(crateX - 27, -36, 54, 38, 3)
    paint(pen, '#b58a5c', outline('#b58a5c'), LINE)
    pen.beginPath()
    for (const slat of [-24, -12]) {
      pen.moveTo(crateX - 26, slat)
      pen.lineTo(crateX + 26, slat)
    }
    pen.moveTo(crateX - 15, -34)
    pen.lineTo(crateX - 15, 0)
    pen.moveTo(crateX + 15, -34)
    pen.lineTo(crateX + 15, 0)
    paint(pen, null, shade('#b58a5c', 0.3), 1.5)
    pen.beginPath()
    pen.roundRect(crateX - 29, -47, 58, 14, 7)
    paint(pen, cushion, outline(cushion), LINE)
  }
  const wood = '#9a6a48'
  pen.beginPath()
  traceSmooth(pen, [[-36, -72], [36, -72], [46, -36], [37, 0], [-37, 0], [-46, -36]])
  paint(pen, wood, outline(wood), LINE)
  pen.beginPath()
  for (const stave of [-20, 0, 20]) {
    pen.moveTo(stave * 0.86, -66)
    pen.quadraticCurveTo(stave * 1.12, -36, stave * 0.86, -4)
  }
  paint(pen, null, shade(wood, 0.26), 1.5)
  pen.beginPath()
  for (const hoop of [-56, -16]) {
    pen.moveTo(hoop === -56 ? -42 : -43, hoop)
    pen.quadraticCurveTo(0, hoop + 8, hoop === -56 ? 42 : 43, hoop)
  }
  paintBars(pen, '#7d8aa6', 3.6, outline('#7d8aa6'))
  ellipse(pen, 0, -72, 38, 11)
  paint(pen, tint(wood, 0.3), outline(wood), LINE)
  ellipse(pen, 0, -72, 26, 7)
  paint(pen, null, shade(wood, 0.16), 1.4)
  // The storm lantern.
  paintGlow(pen, 0, -98, 128, 0.42)
  pen.beginPath()
  pen.arc(0, -112, 11, Math.PI * 0.95, Math.PI * 0.05)
  paint(pen, null, outline(BRASS), 2.4)
  pen.beginPath()
  pen.roundRect(-11, -80, 22, 8, 3)
  paint(pen, BRASS, outline(BRASS), 1.6)
  const flame = pen.createRadialGradient(0, -92, 2, 0, -92, 15)
  flame.addColorStop(0, '#fffbe0')
  flame.addColorStop(1, '#ffc85a')
  pen.beginPath()
  pen.roundRect(-9, -106, 18, 27, 7)
  paint(pen, flame, '#b9652c', 1.6)
  pen.beginPath()
  pen.roundRect(-8, -112, 16, 7, 3)
  paint(pen, BRASS, outline(BRASS), 1.6)
  for (const [mugX, colour] of [[-24, '#5f97bd'], [23, '#f3e4c9']] as const) {
    ellipse(pen, mugX + (mugX < 0 ? -7 : 7), -80, 4.5, 4.5)
    paint(pen, null, outline(colour), 2.6)
    pen.beginPath()
    pen.roundRect(mugX - 7, -89, 14, 15, [1, 1, 5, 5])
    paint(pen, colour, outline(colour), 1.6)
  }
}
/** Where the steam from the mugs rises from. */
const MUGS = [[-24, -90], [23, -90]] as const

/** A brass telescope on a tripod, trained on the moon. */
const paintTelescope: Painter = (pen) => {
  const wood = '#9a6a48'
  pen.beginPath()
  for (const foot of [-40, 6, 38]) {
    pen.moveTo(0, -112)
    pen.lineTo(foot, foot === 6 ? 4 : 0)
  }
  paintBars(pen, wood, 4.6)
  pen.beginPath()
  pen.moveTo(-22, -46)
  pen.lineTo(22, -46)
  paint(pen, null, outline(wood), 2)
  ellipse(pen, 0, -114, 9, 9)
  paint(pen, shade(BRASS, 0.2), outline(BRASS), LINE)
  pen.save()
  pen.translate(0, -124)
  pen.rotate(-0.5)
  pen.beginPath()
  pen.roundRect(-70, -6.5, 34, 13, 4)
  paint(pen, shade(BRASS, 0.12), outline(BRASS), LINE)
  pen.beginPath()
  pen.roundRect(-78, -8.5, 10, 17, 3)
  paint(pen, '#3a2a5c', outline(BRASS), 1.6)
  pen.beginPath()
  pen.roundRect(-40, -11, 104, 22, 5)
  paint(pen, BRASS, outline(BRASS), LINE)
  pen.beginPath()
  pen.moveTo(-34, -5)
  pen.lineTo(54, -5)
  paint(pen, null, 'rgba(255,255,255,0.4)', 3)
  for (const band of [-28, 20]) {
    pen.beginPath()
    pen.roundRect(band, -12.5, 8, 25, 2)
    paint(pen, tint(BRASS, 0.3), outline(BRASS), 1.6)
  }
  pen.beginPath()
  pen.roundRect(60, -15, 13, 30, 4)
  paint(pen, tint(BRASS, 0.2), outline(BRASS), LINE)
  ellipse(pen, 73, 0, 4, 11)
  paint(pen, '#bfe6f2', outline(BRASS), 1.4)
  pen.restore()
}

/** A coil of rope, a crate under a net, and a couple of floats. */
const paintFloats: Painter = (pen) => {
  pen.beginPath()
  pen.roundRect(-64, -50, 62, 52, 3)
  paint(pen, '#b58a5c', outline('#b58a5c'), LINE)
  pen.beginPath()
  for (const slat of [-34, -18]) {
    pen.moveTo(-63, slat)
    pen.lineTo(-3, slat)
  }
  paint(pen, null, shade('#b58a5c', 0.3), 1.5)
  // A net thrown over one corner.
  pen.save()
  pen.beginPath()
  traceSmooth(pen, [[-70, -54], [-26, -58], [-14, -30], [-34, -8], [-72, -16]])
  paint(pen, 'rgba(95,163,160,0.42)', '#5fa3a0', 1.6)
  pen.clip()
  pen.beginPath()
  for (let strand = -90; strand < 0; strand += 11) {
    pen.moveTo(strand, -62)
    pen.lineTo(strand + 50, 0)
    pen.moveTo(strand + 60, -62)
    pen.lineTo(strand + 10, 0)
  }
  paint(pen, null, '#5fa3a0', 1.3)
  pen.restore()
  // Floats.
  for (const [floatX, floatY, big, colour] of [[-30, -66, 15, '#ff9d7a'], [-52, -62, 11, '#ffd36e']] as const) {
    ellipse(pen, floatX, floatY, big, big)
    paint(pen, colour, outline(colour), LINE)
    pen.save()
    ellipse(pen, floatX, floatY, big, big)
    pen.clip()
    pen.fillStyle = '#fff7e6'
    pen.fillRect(floatX - big, floatY - big * 0.28, big * 2, big * 0.56)
    pen.restore()
    ellipse(pen, floatX, floatY, big, big)
    paint(pen, null, outline(colour), LINE)
  }
  // The rope, coiled.
  for (let turn = 0; turn < 4; turn += 1) {
    ellipse(pen, 38, -6 - turn * 8, 34 - turn * 1.5, 9)
    paint(pen, turn % 2 === 0 ? ROPE : tint(ROPE, 0.3), outline(ROPE), LINE)
  }
  ellipse(pen, 38, -32, 17, 4)
  paint(pen, shade(ROPE, 0.5))
  pen.beginPath()
  pen.moveTo(66, -8)
  pen.bezierCurveTo(84, -10, 78, 6, 94, 4)
  paintBars(pen, ROPE, 4, outline(ROPE))
}

const PROPS: readonly RoomProp[] = [
  { name: 'telescope', painter: paintTelescope, x: 0.075, y: 0.4, radius: 0.04, box: { left: -100, top: -200, width: 200, height: 214 }, shadow: 44 },
  {
    name: 'barrel', painter: paintBarrelTable, x: 0.79, y: 0.5, radius: 0.09, box: { left: -132, top: -230, width: 264, height: 244 }, shadow: 112,
    life(pen, time, isCalm) {
      // Steam from the two mugs.
      for (const [mugX, mugY] of MUGS) {
        for (let wisp = 0; wisp < 2; wisp += 1) {
          const risen = isCalm ? (wisp + 0.5) / 2 : (time * 0.4 + wisp / 2 + (mugX > 0 ? 0.3 : 0)) % 1
          ellipse(pen, mugX + Math.sin(risen * 5 + wisp + mugX) * 4, mugY - risen * 34, 3 + risen * 5, 3 + risen * 5)
          paint(pen, `rgba(255,244,236,${(0.34 * (1 - risen)).toFixed(3)})`)
        }
      }
    },
  },
  { name: 'floats', painter: paintFloats, x: 0.2, y: 0.84, radius: 0.065, box: { left: -84, top: -90, width: 186, height: 104 }, shadow: 72 },
]

interface Boat { painter: Painter; name: string; box: Box; across: number; seed: number }
interface Plan extends RoomLayout { boats: Boat[]; poles: number[]; moorings: number[]; moonX: number }

function layoutOf(width: number, height: number): Plan {
  const base = baseLayout(width, height)
  // The deck is a little narrower than a room, so that the pond shows down both sides.
  const floor = { ...base.floor, farHalf: width * 0.405, nearHalf: width * 0.465 }
  const span = width / base.room
  const rowboat = (across: number): Boat => ({ painter: paintRowboat, name: 'rowboat', box: ROWBOAT, across, seed: 1 })
  const sailboat = (across: number): Boat => ({ painter: paintSailboat, name: 'sailboat', box: SAILBOAT, across, seed: 3 })
  if (span >= 1250) return { ...base, floor, boats: [rowboat(0.26), sailboat(0.79)], poles: [0.1, 0.5, 0.9], moorings: [0.16, 0.37, 0.63, 0.84], moonX: 0.635 }
  if (span >= 690) return { ...base, floor, boats: [rowboat(0.27), sailboat(0.78)], poles: [0.11, 0.89], moorings: [0.3, 0.5, 0.7], moonX: 0.6 }
  return { ...base, floor, boats: [rowboat(0.3), sailboat(0.8)], poles: [0.12, 0.88], moorings: [0.5], moonX: 0.56 }
}

/** How far the deck's edge stands outside the floor that guests can walk on, as a share of the width. */
const OVERHANG = { far: 0.03, near: 0.045 }
const deckEdge = ({ floor, width, wallY, height }: RoomLayout, side: number, depth: number): Point => [
  floor.centre + side * lerp(floor.farHalf + width * OVERHANG.far, floor.nearHalf + width * OVERHANG.near, depth), lerp(wallY, height, depth),
]

/** The string of lights: from the top corner, pole to pole, and off the other corner. `along` runs 0 to 1 over each span. */
function lightSpans({ width, wallY, room, poles }: Plan) {
  const topY = wallY - POLE * room
  const ends = [-0.06, ...poles, 1.06]
  return ends.slice(0, -1).map((from, span) => {
    const to = ends[span + 1] as number
    const isOff = span === 0 || span === ends.length - 2
    const sag = Math.min(52, ((to - from) * width) / room / 8) * room
    return {
      count: Math.max(Math.round(((to - from) * width) / (46 * room)), 2),
      at: (along: number): Point => [lerp(from, to, along) * width, topY - (isOff ? (span === 0 ? 1 - along : along) * 30 * room : 0) + Math.sin(along * Math.PI) * sag],
    }
  })
}

function paintSkyAndWater(pen: CanvasRenderingContext2D, plan: Plan, random: Random) {
  const { width, height, wallY, room, moonX } = plan
  const horizon = wallY - HORIZON * room
  const sky = pen.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, NIGHT.top)
  sky.addColorStop(0.5, NIGHT.mid)
  sky.addColorStop(0.88, NIGHT.low)
  sky.addColorStop(1, NIGHT.glow)
  pen.fillStyle = sky
  pen.fillRect(0, 0, width, horizon + 1)
  for (let star = 0; star < Math.round(width / (11 * Math.max(room, 0.5))); star += 1) {
    const radius = (0.5 + random() * 1.3) * Math.max(room, 0.6)
    ellipse(pen, random() * width, random() ** 1.5 * horizon * 0.86, radius, radius)
    paint(pen, `rgba(255,246,220,${(0.3 + random() * 0.6).toFixed(2)})`)
  }
  // The moon, low and large.
  const moon = { x: width * moonX, y: horizon - 96 * room, radius: 40 * room }
  paintGlow(pen, moon.x, moon.y, moon.radius * 5.5, 0.34, '255,240,200')
  ellipse(pen, moon.x, moon.y, moon.radius * 1.28, moon.radius * 1.28)
  paint(pen, 'rgba(255,244,214,0.16)')
  ellipse(pen, moon.x, moon.y, moon.radius, moon.radius)
  paint(pen, '#fff3cf')
  for (const [craterX, craterY, big] of [[-0.34, -0.22, 0.24], [0.3, 0.34, 0.16], [0.26, -0.4, 0.11], [-0.2, 0.44, 0.09]] as const) {
    ellipse(pen, moon.x + craterX * moon.radius, moon.y + craterY * moon.radius, big * moon.radius, big * moon.radius * 0.86)
    paint(pen, '#f1deb2')
  }
  // Long thin clouds, lit along their tops.
  for (let cloud = 0; cloud < Math.max(Math.round(width / (300 * room)), 2); cloud += 1) {
    const cloudX = random() * width
    const cloudY = horizon - (40 + random() * 170) * room
    const wide = (110 + random() * 140) * room
    pen.beginPath()
    pen.roundRect(cloudX - wide / 2, cloudY, wide, 9 * room, 4.5 * room)
    pen.roundRect(cloudX - wide * 0.3, cloudY - 6 * room, wide * 0.5, 9 * room, 4.5 * room)
    paint(pen, 'rgba(118,150,196,0.3)')
  }
  // Hills on the far shore, with a few windows still lit.
  paintRidge(pen, width, horizon, 54 * room, 0.9, random() * 9, '#2c4a76')
  paintRidge(pen, width, horizon, 38 * room, 1.7, random() * 9, '#213a66')
  paintRidge(pen, width, horizon, 22 * room, 2.9, random() * 9, '#172b52')
  const water = pen.createLinearGradient(0, horizon, 0, height)
  water.addColorStop(0, NIGHT.glow)
  water.addColorStop(Math.min((10 * room) / (height - horizon), 0.1), '#33728a')
  water.addColorStop(Math.min((HORIZON * room) / (height - horizon), 0.6), NIGHT.water)
  water.addColorStop(1, NIGHT.deep)
  pen.fillStyle = water
  pen.fillRect(0, horizon, width, height - horizon)
  for (let light = 0; light < Math.max(Math.round(width / (170 * room)), 3); light += 1) {
    const lightX = random() * width
    const big = Math.max(2.6 * room, 1.4)
    pen.fillStyle = 'rgba(255,211,110,0.9)'
    pen.fillRect(lightX, horizon - (6 + random() * 12) * room, big, big)
    pen.fillStyle = 'rgba(255,211,110,0.3)'
    pen.fillRect(lightX, horizon + 2 * room, big, (8 + random() * 10) * room)
  }
  for (let glint = 0; glint < Math.round((width * (height - horizon)) / (2600 * room * room + 600)); glint += 1) {
    const depth = random()
    const long = (8 + random() * 26) * (0.4 + depth) * room
    pen.beginPath()
    pen.roundRect(random() * width - long / 2, horizon + 3 + depth * depth * (height - horizon - 6), long, (1 + depth * 1.3) * Math.max(room, 0.6), 1)
    paint(pen, `rgba(170,222,236,${(0.08 + random() * 0.14).toFixed(2)})`)
  }
  // The moon's path across the water, widening towards the deck.
  for (let dash = 0; dash < 16; dash += 1) {
    const depth = (dash + random() * 0.6) / 16
    const wide = (16 + depth * 96) * room * (0.6 + random() * 0.5)
    pen.beginPath()
    pen.roundRect(moon.x - wide / 2 + (random() - 0.5) * 30 * room * depth, horizon + 3 * room + depth * (HORIZON - 8) * room, wide, (1.6 + depth * 2.2) * room, 2 * room)
    paint(pen, `rgba(255,240,200,${(0.6 - depth * 0.36).toFixed(2)})`)
  }
}

function paintRoom(pen: CanvasRenderingContext2D, plan: Plan) {
  const { width, height, wallY, room, floor, poles } = plan
  const random = createRandom(63)
  paintSkyAndWater(pen, plan, random)

  // Reeds in the far corners, and lily pads down both sides of the deck.
  for (const side of [-1, 1]) {
    const cornerX = floor.centre + side * (floor.farHalf + width * 0.07)
    paintReeds(pen, cornerX, wallY + 30 * room, 210 * room, random, '#14304a')
    paintReeds(pen, cornerX + side * 34 * room, wallY + 60 * room, 150 * room, random, '#1f4a5a')
    for (let pad = 0; pad < 3; pad += 1) {
      const depth = 0.12 + pad * 0.2 + random() * 0.08
      const [edgeX, edgeY] = deckEdge(plan, side, depth)
      paintLilyPad(pen, edgeX + side * (16 + random() * 16) * room, edgeY, (13 + random() * 6) * room, random() * TAU)
    }
  }

  // The deck: boards laid across, widening towards you.
  const corners: Point[] = [deckEdge(plan, -1, 0), deckEdge(plan, 1, 0), deckEdge(plan, 1, 1), deckEdge(plan, -1, 1)]
  // Its shadow on the water.
  pen.beginPath()
  tracePolygon(pen, corners.map(([cornerX, cornerY], corner): Point => [cornerX + (corner === 0 || corner === 3 ? -9 : 9) * room, cornerY]))
  paint(pen, 'rgba(6,16,40,0.5)')
  pen.save()
  pen.beginPath()
  tracePolygon(pen, corners)
  pen.clip()
  const rows = Math.max(Math.round((height - wallY) / (34 * room)), 7)
  const rowY = (row: number) => lerp(wallY, height, (row / rows) ** 1.3)
  for (let row = 0; row < rows; row += 1) {
    const [top, bottom] = [rowY(row), rowY(row + 1)]
    pen.fillStyle = DECK[Math.floor(random() * DECK.length)] as string
    pen.fillRect(0, top, width, bottom - top + 1)
    // Where one board ends and the next begins, with a pair of nails either side.
    pen.beginPath()
    pen.moveTo(0, bottom)
    pen.lineTo(width, bottom)
    let jointX = random() * width * 0.3
    while (jointX < width) {
      pen.moveTo(jointX, top)
      pen.lineTo(jointX, bottom)
      for (const nail of [-7, 7]) {
        pen.moveTo(jointX + nail * room, lerp(top, bottom, 0.3))
        pen.lineTo(jointX + nail * room, lerp(top, bottom, 0.3) + 0.01)
        pen.moveTo(jointX + nail * room, lerp(top, bottom, 0.72))
        pen.lineTo(jointX + nail * room, lerp(top, bottom, 0.72) + 0.01)
      }
      jointX += (240 + random() * 360) * room
    }
    paint(pen, null, '#465074', 1.5)
    // A little grain.
    pen.beginPath()
    for (let grain = 0; grain < width / (190 * room); grain += 1) {
      const grainX = random() * width
      const grainY = lerp(top, bottom, 0.3 + random() * 0.4)
      pen.moveTo(grainX, grainY)
      pen.lineTo(grainX + (30 + random() * 50) * room, grainY)
    }
    paint(pen, null, 'rgba(255,255,255,0.09)', 1.2)
  }
  // A compass, painted on the boards long ago and worn nearly away.
  const rose = onFloor(floor, 0.02, 0.52)
  const [roseWide, roseDeep] = [floor.nearHalf * 0.4, (floor.nearY - floor.farY) * 0.25]
  const point = (turn: number, far: number): Point => [rose.x + Math.sin(turn) * far * roseWide, rose.y - Math.cos(turn) * far * roseDeep]
  for (const [far, wide] of [[1, 2.4], [0.9, 1.2]] as const) {
    ellipse(pen, rose.x, rose.y, roseWide * far, roseDeep * far)
    paint(pen, null, 'rgba(240,232,205,0.4)', wide * room + 0.6)
  }
  for (const [long, waist, offset, strength] of [[0.6, 0.16, TAU / 8, 0.22], [0.86, 0.2, 0, 0.4]] as const) {
    for (let arm = 0; arm < 4; arm += 1) {
      const turn = offset + (arm / 4) * TAU
      for (const side of [-1, 1]) {
        pen.beginPath()
        tracePolygon(pen, [point(turn, long), point(turn + side * (TAU / 8), waist), [rose.x, rose.y]])
        paint(pen, `rgba(240,232,205,${side === 1 ? strength : strength * 0.45})`)
      }
    }
  }
  // Moonlight lies along the far boards; the lights overhead warm the middle.
  const edge = pen.createLinearGradient(0, wallY, 0, height)
  edge.addColorStop(0, 'rgba(10,20,48,0.5)')
  edge.addColorStop(0.2, 'rgba(10,20,48,0.06)')
  edge.addColorStop(1, 'rgba(10,20,48,0.3)')
  pen.fillStyle = edge
  pen.fillRect(0, wallY, width, height - wallY)
  for (const span of lightSpans(plan)) {
    const [poolX] = span.at(0.5)
    pen.save()
    pen.translate(poolX, lerp(floor.farY, floor.nearY, 0.3))
    pen.scale(1, 0.36)
    paintGlow(pen, 0, 0, 320 * room, 0.32)
    pen.restore()
  }
  pen.restore()
  // The edge boards.
  pen.beginPath()
  for (const side of [-1, 1]) {
    pen.moveTo(...deckEdge(plan, side, 0))
    pen.lineTo(...deckEdge(plan, side, 1))
  }
  paintBars(pen, '#566086', 5 * room + 1, '#2a3354')
  pen.beginPath()
  pen.moveTo(...deckEdge(plan, -1, 0))
  pen.lineTo(...deckEdge(plan, 1, 0))
  paintBars(pen, '#8794b8', 5 * room + 1, '#2a3354')

  // The poles and their string of lights.
  for (const across of poles) {
    pen.save()
    pen.translate(across * width, wallY + 4 * room)
    pen.scale(room, room)
    ellipse(pen, 0, 2, 20, 5)
    paint(pen, 'rgba(6,16,40,0.4)')
    pen.beginPath()
    pen.moveTo(0, 0)
    pen.lineTo(0, -POLE - 4)
    paintBars(pen, POST, 8)
    pen.beginPath()
    pen.moveTo(-3, -6)
    pen.lineTo(-3, -POLE + 4)
    paint(pen, null, 'rgba(255,255,255,0.12)', 2)
    pen.beginPath()
    pen.roundRect(-9, -18, 18, 22, 4)
    paint(pen, shade(POST, 0.2), outline(POST), LINE)
    ellipse(pen, 0, -POLE - 6, 8, 8)
    paint(pen, BRASS, outline(BRASS), LINE)
    pen.restore()
  }
  let bulb = 0
  for (const { count, at } of lightSpans(plan)) {
    pen.beginPath()
    for (let step = 0; step <= 24; step += 1) pen.lineTo(...at(step / 24))
    paint(pen, null, '#1b1838', 1.8 * room + 0.4)
    for (let hung = 0; hung < count; hung += 1) {
      const [bulbX, bulbY] = at((hung + 0.5) / count)
      const colour = BULBS[bulb % BULBS.length] as string
      bulb += 1
      paintGlow(pen, bulbX, bulbY + 9 * room, 34 * room, 0.36, '255,214,140')
      pen.beginPath()
      pen.roundRect(bulbX - 3 * room, bulbY, 6 * room, 5 * room, room)
      paint(pen, '#1b1838')
      ellipse(pen, bulbX, bulbY + 11 * room, 6.5 * room, 7.5 * room)
      paint(pen, colour, shade(colour, 0.4), Math.max(1.3 * room, 0.8))
      ellipse(pen, bulbX - 2 * room, bulbY + 9 * room, 2 * room, 2.6 * room)
      paint(pen, 'rgba(255,255,255,0.7)')
    }
  }
  paintCorners(pen, width, height, '6,12,34', 0.55)
}

/** Fish rising: where rings spread on the pond, across and how far below the horizon (0 to 1). */
const RISES = [[0.44, 0.5, 0], [0.9, 0.3, 2.3], [0.08, 0.62, 4.1]] as const

function stirRoom(pen: CanvasRenderingContext2D, plan: Plan, time: number, isCalm: boolean, stamps: Stamps) {
  const { width, wallY, room, boats, moorings, moonX } = plan
  const scale = pixelScale(pen)
  const horizon = wallY - HORIZON * room
  const sized = (box: Box): Box => ({ left: box.left * room, top: box.top * room, width: box.width * room, height: box.height * room })
  const key = (name: string) => `jetty|${name}|${(room * scale).toFixed(3)}`

  // The moon's path glitters, slowly.
  if (!isCalm) {
    for (let dash = 0; dash < 7; dash += 1) {
      const depth = (dash + 0.5) / 7
      const wide = (14 + depth * 70) * room
      const shimmer = 0.5 + Math.sin(time * 0.9 + dash * 2.4) * 0.5
      pen.beginPath()
      pen.roundRect(width * moonX - wide / 2 + Math.sin(time * 0.4 + dash) * 10 * room * depth, horizon + (6 + depth * (HORIZON - 18)) * room, wide, (1.6 + depth * 2) * room, 2 * room)
      paint(pen, `rgba(255,244,214,${(shimmer * 0.4).toFixed(3)})`)
    }
  }
  for (const [across, down, offset] of RISES) {
    const spread = isCalm ? 0.4 : (time / 6 + offset) % 1
    pen.beginPath()
    pen.ellipse(across * width, horizon + (20 + down * (HORIZON - 40)) * room, (4 + spread * 30) * room, (1 + spread * 6) * room, 0, 0, TAU)
    paint(pen, null, `rgba(200,236,244,${(0.5 * (1 - spread)).toFixed(3)})`, 1.3)
  }
  // The boats ride at their moorings.
  for (const boat of boats) {
    const stamp = stamps.get(key(boat.name), sized(boat.box), scale, (stampPen) => {
      stampPen.scale(room, room)
      boat.painter(stampPen)
    })
    pen.save()
    pen.translate(boat.across * width, wallY - (WATERLINE - (isCalm ? 0 : Math.sin(time * 0.8 + boat.seed) * 2.4)) * room)
    if (!isCalm) pen.rotate(Math.sin(time * 0.62 + boat.seed * 2) * 0.022)
    drawStamp(pen, stamp)
    pen.restore()
  }
  // The mooring posts stand in front of the boats, with rope slung between them.
  const post = stamps.get(key('mooring'), sized(MOORING), scale, (stampPen) => {
    stampPen.scale(room, room)
    paintMooring(stampPen)
  })
  pen.beginPath()
  for (let swag = 0; swag < moorings.length - 1; swag += 1) {
    const [from, to] = [(moorings[swag] as number) * width, (moorings[swag + 1] as number) * width]
    pen.moveTo(from, wallY - 34 * room)
    pen.quadraticCurveTo((from + to) / 2, wallY - 2 * room, to, wallY - 34 * room)
  }
  paintBars(pen, ROPE, 3 * room, outline(ROPE))
  for (const across of moorings) {
    pen.save()
    pen.translate(Math.round(across * width), Math.round(wallY + 4 * room))
    drawStamp(pen, post)
    pen.restore()
  }
  // The lights breathe, slowly and never together.
  if (isCalm) return
  let bulb = 0
  for (const { count, at } of lightSpans(plan)) {
    for (let hung = 0; hung < count; hung += 1) {
      const [bulbX, bulbY] = at((hung + 0.5) / count)
      bulb += 1
      pen.globalAlpha = 0.5 + Math.sin(time * 1.1 + bulb * 1.9) * 0.5
      paintGlow(pen, bulbX, bulbY + 9 * room, 30 * room, 0.2, '255,214,140')
    }
  }
  pen.globalAlpha = 1
}

/** Fireflies, drifting over the deck and the water. Asked for calm, they hang still. */
function veilRoom(pen: CanvasRenderingContext2D, { width, height, room }: Plan, time: number, isCalm: boolean) {
  const wander = isCalm ? 0 : time
  const big = Math.max(room, 0.55)
  for (let fly = 0; fly < 16; fly += 1) {
    const homeX = ((fly * 0.618 + 0.11) % 1) * width
    const homeY = (0.16 + ((fly * 0.377) % 1) * 0.72) * height
    const flyX = homeX + (Math.sin(wander * (0.21 + (fly % 4) * 0.05) + fly * 1.7) * 46 + Math.sin(wander * 0.47 + fly) * 14) * big
    const flyY = homeY + (Math.cos(wander * (0.17 + (fly % 3) * 0.06) + fly * 2.3) * 30 + Math.sin(wander * 0.39 + fly * 4) * 10) * big
    const lit = isCalm ? 0.6 : 0.5 + Math.sin(wander * (0.7 + (fly % 5) * 0.12) + fly * 3.1) * 0.5
    paintGlow(pen, flyX, flyY, 13 * big, 0.34 * lit, '226,255,150')
    ellipse(pen, flyX, flyY, 1.7 * big, 1.7 * big)
    paint(pen, `rgba(246,255,190,${(0.35 + lit * 0.6).toFixed(3)})`)
  }
}

export const jetty: Room<Plan> = { props: PROPS, shadow: 'rgba(8,16,44,0.4)', layoutOf, paint: paintRoom, stir: stirRoom, veil: veilRoom }
