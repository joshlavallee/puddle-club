import { createRandom, type Random } from '../../game/random.ts'
import type { Painter } from '../furniture.ts'
import { TAU, drawStamp, ellipse, lerp, onFloor, paint, pixelScale, shade, tint, tracePolygon, traceSmooth, type Point } from '../shared.ts'
import { LINE, baseLayout, outline, paintBars, paintCorners, paintRidge, type Box, type Room, type RoomLayout, type RoomProp, type Stamps } from './room.ts'

/** The greenhouse: a glasshouse on a bright morning, full of pots, big leaves and hanging baskets. */

const FRAME = '#f7f1e3'
const IRON = '#5d9c86'
const CLAY = '#d27a55'
const BRICK = '#d58d6f'
const STONE = '#ddd3bf'
const LEAF = '#58ad6c'
const LEAF_DEEP = '#33875f'
const LEAF_PALE = '#93d07c'
const PINE = '#d9b27c'
const SUNNY = '#f6c544'
const BLOOMS = ['#f283b0', '#f6c544', '#fff7e6', '#f28c5a', '#b58be0'] as const

/** How far apart the glazing bars stand, and where the garden doors and the rail above them are, in room pixels. */
const BAY = 150
const DOOR = 120
const RAIL = -236
const PLINTH = -64

/** A broad paddle of a leaf on a stalk, growing `long` from its root and turned from straight up. */
function paintLeaf(pen: CanvasRenderingContext2D, rootX: number, rootY: number, long: number, wide: number, turn: number, colour: string) {
  pen.save()
  pen.translate(rootX, rootY)
  pen.rotate(turn)
  pen.beginPath()
  pen.moveTo(0, 0)
  pen.quadraticCurveTo(turn * -8, -long * 0.14, 0, -long * 0.28)
  paintBars(pen, shade(colour, 0.12), 3.5, outline(colour))
  pen.beginPath()
  pen.moveTo(0, -long * 0.2)
  pen.bezierCurveTo(-wide * 0.95, -long * 0.34, -wide * 0.8, -long * 0.86, 0, -long)
  pen.bezierCurveTo(wide * 0.8, -long * 0.86, wide * 0.95, -long * 0.34, 0, -long * 0.2)
  paint(pen, colour, outline(colour), LINE)
  // The midrib and a few veins, lighter than the leaf.
  pen.beginPath()
  pen.moveTo(0, -long * 0.22)
  pen.lineTo(0, -long * 0.93)
  for (let vein = 0; vein < 4; vein += 1) {
    const veinY = -long * (0.36 + vein * 0.14)
    const reach = wide * (0.44 - Math.abs(vein - 1.2) * 0.07)
    pen.moveTo(0, veinY)
    pen.lineTo(-reach, veinY - long * 0.08)
    pen.moveTo(0, veinY)
    pen.lineTo(reach, veinY - long * 0.08)
  }
  paint(pen, null, tint(colour, 0.32), 1.7)
  pen.restore()
}

/** A flowerpot standing on (potX, potY), with its rim on top. */
function paintPot(pen: CanvasRenderingContext2D, potX: number, potY: number, wide: number, tall: number, colour: string = CLAY) {
  pen.beginPath()
  tracePolygon(pen, [[potX - wide * 0.43, potY - tall * 0.8], [potX + wide * 0.43, potY - tall * 0.8], [potX + wide * 0.31, potY], [potX - wide * 0.31, potY]])
  paint(pen, colour, outline(colour), LINE)
  pen.beginPath()
  pen.moveTo(potX - wide * 0.2, potY - tall * 0.66)
  pen.lineTo(potX - wide * 0.16, potY - tall * 0.16)
  paint(pen, null, tint(colour, 0.3), 2.4)
  pen.beginPath()
  pen.roundRect(potX - wide / 2, potY - tall, wide, tall * 0.26, 3)
  paint(pen, tint(colour, 0.14), outline(colour), LINE)
}

type Plant = 'sprout' | 'fern' | 'cactus' | 'bloom' | 'rosette' | 'trail'
/** Something small growing out of a pot whose rim is at (rootX, rootY). `grow` is about how tall, in room pixels. */
function paintPlant(pen: CanvasRenderingContext2D, plant: Plant, rootX: number, rootY: number, grow: number, random: Random) {
  if (plant === 'sprout') {
    pen.beginPath()
    pen.moveTo(rootX, rootY)
    pen.quadraticCurveTo(rootX + 2, rootY - grow * 0.5, rootX, rootY - grow * 0.72)
    paint(pen, null, outline(LEAF), 3.4)
    for (const side of [-1, 1]) {
      ellipse(pen, rootX + side * grow * 0.2, rootY - grow * 0.8, grow * 0.24, grow * 0.13, side * -0.5)
      paint(pen, LEAF_PALE, outline(LEAF), 1.6)
    }
  } else if (plant === 'fern') {
    for (let frond = 0; frond < 7; frond += 1) {
      const lean = (frond - 3) / 3
      const tipX = rootX + lean * grow * 0.85
      const tipY = rootY - grow * (1 - Math.abs(lean) * 0.55)
      pen.beginPath()
      pen.moveTo(rootX, rootY)
      pen.quadraticCurveTo(rootX + lean * grow * 0.25, rootY - grow * 0.95, tipX, tipY)
      paintBars(pen, frond % 2 === 0 ? LEAF : LEAF_PALE, 4.5, outline(LEAF))
    }
  } else if (plant === 'cactus') {
    pen.beginPath()
    pen.moveTo(rootX - grow * 0.3, rootY - grow * 0.34)
    pen.quadraticCurveTo(rootX - grow * 0.46, rootY - grow * 0.36, rootX - grow * 0.44, rootY - grow * 0.62)
    pen.moveTo(rootX + grow * 0.3, rootY - grow * 0.5)
    pen.quadraticCurveTo(rootX + grow * 0.44, rootY - grow * 0.5, rootX + grow * 0.42, rootY - grow * 0.76)
    paintBars(pen, '#6fb382', grow * 0.14, outline('#6fb382'))
    pen.beginPath()
    pen.roundRect(rootX - grow * 0.18, rootY - grow, grow * 0.36, grow * 1.02, grow * 0.18)
    paint(pen, '#6fb382', outline('#6fb382'), LINE)
    pen.beginPath()
    for (const rib of [-0.07, 0.07]) {
      pen.moveTo(rootX + grow * rib, rootY - grow * 0.86)
      pen.lineTo(rootX + grow * rib, rootY - grow * 0.08)
    }
    paint(pen, null, tint('#6fb382', 0.3), 1.5)
    ellipse(pen, rootX + grow * 0.04, rootY - grow * 1.02, grow * 0.12, grow * 0.1)
    paint(pen, '#f283b0', outline('#f283b0'), 1.5)
  } else if (plant === 'bloom') {
    const colour = BLOOMS[Math.floor(random() * BLOOMS.length)] as string
    for (let stem = 0; stem < 5; stem += 1) {
      const lean = (stem - 2) / 2 + (random() - 0.5) * 0.3
      const headX = rootX + lean * grow * 0.5
      const headY = rootY - grow * (0.62 + random() * 0.38)
      pen.beginPath()
      pen.moveTo(rootX, rootY)
      pen.quadraticCurveTo(rootX + lean * grow * 0.1, headY + grow * 0.2, headX, headY)
      paint(pen, null, LEAF_DEEP, 2.4)
      ellipse(pen, lerp(rootX, headX, 0.55) + 5, lerp(rootY, headY, 0.45), grow * 0.13, grow * 0.06, lean - 0.6)
      paint(pen, LEAF)
      ellipse(pen, headX, headY, grow * 0.13, grow * 0.13)
      paint(pen, colour, outline(colour), 1.6)
      ellipse(pen, headX, headY, grow * 0.045, grow * 0.045)
      paint(pen, colour === SUNNY ? '#a9602c' : SUNNY)
    }
  } else if (plant === 'rosette') {
    for (let petal = 0; petal < 9; petal += 1) {
      const turn = -Math.PI + (petal / 8) * Math.PI
      ellipse(pen, rootX + Math.cos(turn) * grow * 0.34, rootY - 3 + Math.sin(turn) * grow * 0.36, grow * 0.3, grow * 0.13, turn)
      paint(pen, petal % 2 === 0 ? '#7cc4a4' : '#9ad6b4', outline('#7cc4a4'), 1.6)
    }
  } else {
    // Stems spilling over the rim, hung with small leaves.
    for (let stem = 0; stem < 4; stem += 1) {
      const side = stem % 2 === 0 ? -1 : 1
      const fall = grow * (0.6 + random() * 0.5)
      const out = side * grow * (0.3 + (stem >> 1) * 0.22)
      pen.beginPath()
      pen.moveTo(rootX + side * 4, rootY - 4)
      pen.bezierCurveTo(rootX + out, rootY - grow * 0.3, rootX + out * 1.25, rootY, rootX + out * 1.1, rootY + fall)
      paint(pen, null, LEAF_DEEP, 2.2)
      for (let leaf = 1; leaf <= 4; leaf += 1) {
        const along = leaf / 4
        ellipse(pen, rootX + out * (0.7 + along * 0.45) + (leaf % 2 === 0 ? 5 : -5), rootY - grow * 0.2 + (fall + grow * 0.2) * along, 6.5, 4.2, leaf % 2 === 0 ? 0.6 : -0.6)
        paint(pen, leaf % 2 === 0 ? LEAF : LEAF_PALE, outline(LEAF), 1.2)
      }
    }
    ellipse(pen, rootX, rootY - 6, grow * 0.3, grow * 0.16)
    paint(pen, LEAF, outline(LEAF), 1.6)
  }
}

/** A huge-leaved plant in a clay tub, for the corners. */
function paintBigLeaf(seed: number): Painter {
  return (pen) => {
    const flip = seed % 2 === 0 ? 1 : -1
    const leaves = [[236, 60, -1.02, LEAF_DEEP], [258, 62, 0.9, LEAF_DEEP], [300, 66, -0.42, LEAF_DEEP], [304, 70, 0.3, LEAF], [214, 56, -0.74, LEAF], [182, 54, 1.22, LEAF_PALE], [262, 60, -0.06, LEAF_PALE]] as const
    for (const [long, wide, turn, colour] of leaves) paintLeaf(pen, 0, -58, long, wide, turn * flip, colour)
    paintPot(pen, 0, 0, 104, 72)
  }
}

/** A potting bench, with seedlings on top, tools on a rail and sacks underneath. */
const paintPottingBench: Painter = (pen) => {
  const random = createRandom(12)
  for (const post of [-110, 98]) {
    pen.beginPath()
    pen.roundRect(post, -164, 12, 164, 3)
    paint(pen, shade(PINE, 0.12), outline(PINE), LINE)
  }
  pen.beginPath()
  pen.roundRect(-112, -168, 224, 11, 3)
  paint(pen, PINE, outline(PINE), LINE)
  // A trowel and a fork hang from the rail.
  for (const [toolX, isFork] of [[-66, false], [-34, true]] as const) {
    pen.beginPath()
    pen.roundRect(toolX - 4, -154, 8, 22, 4)
    paint(pen, '#d9604c', outline('#d9604c'), 1.6)
    pen.beginPath()
    if (isFork) {
      for (const prong of [-6, 0, 6]) {
        pen.moveTo(toolX + prong, -128)
        pen.lineTo(toolX + prong, -106)
      }
      paintBars(pen, '#b9c4cc', 2.4, outline('#b9c4cc'))
    } else {
      tracePolygon(pen, [[toolX - 8, -130], [toolX + 8, -130], [toolX + 6, -112], [toolX, -102], [toolX - 6, -112]])
      paint(pen, '#b9c4cc', outline('#b9c4cc'), 1.6)
    }
  }
  // A ball of twine and a straw hat.
  ellipse(pen, 16, -146, 11, 11)
  paint(pen, '#e8cf9a', outline('#e8cf9a'), 1.6)
  ellipse(pen, 68, -134, 34, 8)
  paint(pen, '#f0d48a', outline('#f0d48a'), LINE)
  pen.beginPath()
  pen.roundRect(50, -154, 36, 22, [16, 16, 3, 3])
  paint(pen, '#f0d48a', outline('#f0d48a'), LINE)
  pen.fillStyle = '#d9604c'
  pen.fillRect(51, -140, 34, 5)
  // The lower shelf: a sack, a crate of bulbs.
  pen.beginPath()
  pen.roundRect(-104, -38, 208, 9, 3)
  paint(pen, shade(PINE, 0.1), outline(PINE), LINE)
  pen.beginPath()
  traceSmooth(pen, [[-92, -38], [-88, -78], [-66, -86], [-40, -78], [-36, -38]])
  paint(pen, '#e6d2a8', outline('#e6d2a8'), LINE)
  ellipse(pen, -64, -60, 10, 6, -0.6)
  paint(pen, LEAF)
  pen.beginPath()
  pen.roundRect(4, -70, 78, 32, 3)
  paint(pen, '#c9a06a', outline('#c9a06a'), LINE)
  pen.beginPath()
  pen.moveTo(6, -54)
  pen.lineTo(80, -54)
  paint(pen, null, outline('#c9a06a'), 1.5)
  for (const bulb of [18, 36, 54, 70]) {
    ellipse(pen, bulb, -73, 8, 7)
    paint(pen, '#d9a877', outline('#d9a877'), 1.5)
  }
  // The top, with a row of seedlings, seed packets and a stack of empty pots.
  for (const [potX, plant, grow] of [[-88, 'sprout', 26], [-58, 'sprout', 34], [-28, 'bloom', 34], [4, 'sprout', 22]] as const) {
    paintPlant(pen, plant, potX, -126, grow, random)
    paintPot(pen, potX, -102, 26, 26)
  }
  for (const [packetX, colour, turn] of [[30, '#f283b0', -0.16], [44, SUNNY, 0.1]] as const) {
    pen.save()
    pen.translate(packetX, -103)
    pen.rotate(turn)
    pen.beginPath()
    pen.roundRect(-8, -24, 16, 24, 2)
    paint(pen, '#fff7e6', outline('#e6d2a8'), 1.5)
    ellipse(pen, 0, -13, 4.5, 4.5)
    paint(pen, colour)
    pen.restore()
  }
  for (let stacked = 2; stacked >= 0; stacked -= 1) paintPot(pen, 84, -102 - stacked * 9, 34, 30)
  pen.beginPath()
  pen.roundRect(-120, -104, 240, 13, 4)
  paint(pen, tint(PINE, 0.18), outline(PINE), LINE)
  for (const leg of [-108, 96]) {
    pen.beginPath()
    pen.roundRect(leg, -92, 12, 94, 3)
    paint(pen, PINE, outline(PINE), LINE)
  }
}

/** Three steps of staging, crowded with pots. */
const paintStaging: Painter = (pen) => {
  const random = createRandom(27)
  pen.beginPath()
  for (const side of [-1, 1]) {
    pen.moveTo(side * 104, 0)
    pen.lineTo(side * 46, -136)
  }
  paintBars(pen, IRON, 6)
  const kinds: readonly Plant[] = ['cactus', 'bloom', 'rosette', 'fern', 'trail', 'bloom', 'sprout', 'rosette', 'cactus']
  let pick = 0
  for (const [shelfY, half] of [[-128, 56], [-84, 80], [-40, 104]] as const) {
    const pots = Math.round(half / 26)
    for (let pot = 0; pot < pots; pot += 1) {
      const potX = (pots === 1 ? 0 : lerp(-half + 24, half - 24, pot / (pots - 1))) + (random() - 0.5) * 6
      const wide = 30 + random() * 8
      const kind = kinds[pick % kinds.length] as Plant
      pick += 1
      const colour = pick % 4 === 0 ? '#5f97bd' : pick % 5 === 0 ? '#f0e2c4' : CLAY
      if (kind !== 'trail') paintPlant(pen, kind, potX, shelfY - 26, 30 + random() * 16, random)
      paintPot(pen, potX, shelfY, wide, 28, colour)
      if (kind === 'trail') paintPlant(pen, kind, potX, shelfY - 24, 34, random)
    }
    pen.beginPath()
    pen.roundRect(-half - 8, shelfY, half * 2 + 16, 9, 3)
    paint(pen, tint(IRON, 0.2), outline(IRON), LINE)
  }
}

/** A rain butt on bricks, fed by a pipe from the roof, with a pail under its tap. */
const paintWaterButt: Painter = (pen) => {
  const barrel = '#4f9fb0'
  pen.beginPath()
  pen.moveTo(0, -120)
  pen.lineTo(0, -214)
  pen.lineTo(-22, -236)
  pen.lineTo(-22, -520)
  paintBars(pen, IRON, 10)
  for (const brick of [-30, 4]) {
    pen.beginPath()
    pen.roundRect(brick, -10, 28, 12, 2)
    paint(pen, BRICK, outline(BRICK), LINE)
  }
  pen.beginPath()
  traceSmooth(pen, [[-34, -118], [34, -118], [40, -64], [35, -10], [-35, -10], [-40, -64]])
  paint(pen, barrel, outline(barrel), LINE)
  pen.beginPath()
  for (const hoop of [-92, -36]) {
    pen.moveTo(-38, hoop)
    pen.quadraticCurveTo(0, hoop + 7, 38, hoop)
  }
  paint(pen, null, shade(barrel, 0.3), 4)
  ellipse(pen, -20, -66, 6, 30, 0.04)
  paint(pen, 'rgba(255,255,255,0.22)')
  ellipse(pen, 0, -118, 36, 8)
  paint(pen, tint(barrel, 0.18), outline(barrel), LINE)
  // The tap.
  pen.beginPath()
  pen.moveTo(36, -44)
  pen.lineTo(52, -44)
  pen.lineTo(52, -36)
  paintBars(pen, '#d1a045', 5)
  // The pail.
  pen.beginPath()
  pen.arc(54, -22, 17, Math.PI, 0)
  paint(pen, null, outline('#b9c4cc'), 2.4)
  pen.beginPath()
  tracePolygon(pen, [[36, -24], [72, -24], [67, 2], [41, 2]])
  paint(pen, '#b9c4cc', outline('#b9c4cc'), LINE)
  ellipse(pen, 54, -24, 18, 4.5)
  paint(pen, '#8fd3e0', outline('#b9c4cc'), 1.6)
}
/** Where the tap drips from and lands, for the scene to bring to life. */
const BUTT = { dripX: 52, dripY: -32, pailY: -24 }

/** A little lemon tree in a glazed pot. */
const paintLemonTree: Painter = (pen) => {
  pen.beginPath()
  pen.moveTo(0, -50)
  pen.quadraticCurveTo(-6, -110, 2, -160)
  paintBars(pen, '#9a6a48', 7)
  const crown: Point[] = [[-66, -196], [-50, -246], [-6, -268], [44, -252], [68, -206], [50, -162], [0, -148], [-48, -160]]
  pen.beginPath()
  traceSmooth(pen, crown)
  paint(pen, LEAF_DEEP, outline(LEAF_DEEP), LINE)
  const random = createRandom(5)
  for (let leaf = 0; leaf < 22; leaf += 1) {
    const turn = random() * TAU
    const far = Math.sqrt(random()) * 44
    ellipse(pen, Math.cos(turn) * far * 1.2, -206 + Math.sin(turn) * far, 11, 6, random() * 3)
    paint(pen, leaf % 3 === 0 ? LEAF_PALE : LEAF)
  }
  for (const [lemonX, lemonY] of [[-38, -214], [-10, -180], [22, -232], [40, -190], [-22, -246], [6, -210]] as const) {
    ellipse(pen, lemonX, lemonY, 8, 9.5, 0.4)
    paint(pen, SUNNY, outline(SUNNY), 1.6)
  }
  paintPot(pen, 0, 0, 74, 58, '#5f97bd')
  pen.fillStyle = '#f7f1e3'
  pen.fillRect(-24, -28, 48, 5)
}

/** A cluster of pots, for a wall too short for a bench. */
const paintPotCluster: Painter = (pen) => {
  const random = createRandom(9)
  paintPlant(pen, 'fern', -34, -44, 62, random)
  paintPot(pen, -34, 0, 50, 46)
  paintPlant(pen, 'bloom', 26, -34, 48, random)
  paintPot(pen, 26, 0, 40, 36, '#5f97bd')
  paintPlant(pen, 'cactus', 60, -26, 34, random)
  paintPot(pen, 60, 2, 30, 28)
}

/** A hanging basket on three chains, `drop` room pixels below its hook. */
function paintBasket(drop: number, seed: number): Painter {
  return (pen) => {
    const random = createRandom(seed)
    pen.beginPath()
    for (const chain of [-34, 0, 34]) {
      pen.moveTo(0, 0)
      pen.lineTo(chain, drop)
    }
    paint(pen, null, '#6f8f88', 1.8)
    // Trailing stems behind the bowl.
    for (let stem = 0; stem < 5; stem += 1) {
      const from = -36 + stem * 18
      const fall = 44 + random() * 46
      const drift = (random() - 0.5) * 22
      pen.beginPath()
      pen.moveTo(from, drop + 6)
      pen.bezierCurveTo(from + drift * 0.3, drop + fall * 0.4, from + drift * 1.4, drop + fall * 0.6, from + drift, drop + fall + 24)
      paint(pen, null, LEAF_DEEP, 2.2)
      for (let leaf = 1; leaf <= 4; leaf += 1) {
        ellipse(pen, from + drift * (leaf / 4) + (leaf % 2 === 0 ? 6 : -6), drop + 12 + (fall + 10) * (leaf / 4), 7, 4.4, leaf % 2 === 0 ? 0.7 : -0.7)
        paint(pen, leaf % 2 === 0 ? LEAF : LEAF_PALE, outline(LEAF), 1.2)
      }
    }
    // The bowl, lined with moss.
    pen.beginPath()
    pen.moveTo(-40, drop)
    pen.bezierCurveTo(-38, drop + 38, 38, drop + 38, 40, drop)
    pen.closePath()
    paint(pen, '#a9743f', outline('#a9743f'), LINE)
    pen.beginPath()
    for (const weave of [-22, -4, 14]) {
      pen.moveTo(weave, drop + 4)
      pen.lineTo(weave + 8, drop + 24)
    }
    paint(pen, null, shade('#a9743f', 0.25), 1.5)
    // A mound of leaves and flowers.
    for (let tuft = 0; tuft < 9; tuft += 1) {
      const tuftX = -36 + tuft * 9
      ellipse(pen, tuftX, drop - 6 - Math.sin((tuft / 8) * Math.PI) * 12, 12, 9, (tuft - 4) * 0.2)
      paint(pen, tuft % 2 === 0 ? LEAF : LEAF_PALE, outline(LEAF), 1.4)
    }
    const colour = BLOOMS[seed % BLOOMS.length] as string
    for (const [bloomX, bloomY] of [[-26, -12], [-6, -24], [16, -18], [32, -8], [4, -6]] as const) {
      ellipse(pen, bloomX, drop + bloomY, 7, 7)
      paint(pen, colour, outline(colour), 1.5)
      ellipse(pen, bloomX, drop + bloomY, 2.4, 2.4)
      paint(pen, colour === SUNNY ? '#a9602c' : SUNNY)
    }
  }
}
const basketBox = (drop: number): Box => ({ left: -70, top: -4, width: 140, height: drop + 134 })

/** A round stone pond, raised on a low wall, with lily pads and irises. */
const paintPond: Painter = (pen) => {
  // Irises growing at the back.
  for (const [bladeX, tall, lean] of [[-78, 70, -0.22], [-66, 92, -0.06], [-54, 76, 0.16], [58, 66, 0.2], [70, 84, 0.02]] as const) {
    pen.beginPath()
    pen.moveTo(bladeX - 5, -44)
    pen.quadraticCurveTo(bladeX + lean * 20, -44 - tall * 0.6, bladeX + lean * 60, -44 - tall)
    pen.quadraticCurveTo(bladeX + 6 + lean * 20, -44 - tall * 0.5, bladeX + 5, -44)
    paint(pen, LEAF, outline(LEAF), 1.6)
  }
  for (const [flagX, flagY] of [[-70, -128], [72, -122]] as const) {
    for (const petal of [-0.7, 0, 0.7]) {
      ellipse(pen, flagX + Math.sin(petal) * 8, flagY - Math.cos(petal) * 6, 5, 9, petal)
      paint(pen, '#b58be0', outline('#b58be0'), 1.4)
    }
  }
  pen.beginPath()
  pen.moveTo(-107, -36)
  pen.lineTo(-104, -4)
  pen.ellipse(0, -4, 104, 27, 0, Math.PI, 0, true)
  pen.lineTo(107, -36)
  pen.closePath()
  paint(pen, shade(STONE, 0.1), outline(STONE), LINE)
  // Courses of stone.
  pen.beginPath()
  pen.ellipse(0, -20, 105, 28, 0, 0.12, Math.PI - 0.12)
  for (const joint of [-78, -44, -8, 30, 64, 92]) {
    const dip = Math.sqrt(Math.max(1 - (joint / 105) ** 2, 0)) * 28
    pen.moveTo(joint, -36 + dip)
    pen.lineTo(joint, -20 + dip)
    pen.moveTo(joint - 18, -20 + dip)
    pen.lineTo(joint - 18, -5 + dip * 0.96)
  }
  paint(pen, null, shade(STONE, 0.26), 1.5)
  ellipse(pen, 0, -36, 110, 31)
  paint(pen, tint(STONE, 0.35), outline(STONE), LINE)
  const water = pen.createLinearGradient(0, -58, 0, -14)
  water.addColorStop(0, '#a6e6ee')
  water.addColorStop(1, '#55b9cc')
  ellipse(pen, 0, -36, 93, 23)
  paint(pen, water, outline(STONE), LINE)
  pen.save()
  ellipse(pen, 0, -36, 93, 23)
  pen.clip()
  ellipse(pen, -34, -46, 40, 6, -0.08)
  paint(pen, 'rgba(255,255,255,0.4)')
  for (const [padX, padY, wide, turn] of [[-46, -30, 19, 0.5], [34, -44, 15, 2.4], [58, -30, 20, 4.2], [-8, -22, 13, 3.3]] as const) {
    pen.beginPath()
    pen.moveTo(padX, padY)
    pen.ellipse(padX, padY, wide, wide * 0.4, 0, turn, turn + TAU - 0.7)
    pen.closePath()
    paint(pen, '#6cc070', '#3f8a55', 1.5)
  }
  pen.restore()
  // A water lily.
  for (const petal of [-1.1, -0.55, 0, 0.55, 1.1]) {
    ellipse(pen, 56 + Math.sin(petal) * 9, -36 - Math.cos(petal) * 5, 4.5, 9, petal)
    paint(pen, petal === 0 ? '#fff7e6' : '#f9b3cd', outline('#f283b0'), 1.3)
  }
}
/** Where rings spread on the pond, and how big the water is. */
const POND = { ringX: -4, ringY: -38, wide: 93, deep: 23 }

/** A watering can left by a stack of pots, with a puddle under its spout. */
const paintCan: Painter = (pen) => {
  const enamel = SUNNY
  ellipse(pen, 62, 5, 44, 8)
  paint(pen, 'rgba(196,238,246,0.85)', 'rgba(255,255,255,0.7)', 1.5)
  // A few pots, one tipped over.
  paintPlant(pen, 'sprout', -70, -40, 30, createRandom(4))
  paintPot(pen, -70, 0, 42, 42)
  pen.save()
  pen.translate(-34, -8)
  pen.rotate(-1.3)
  paintPot(pen, 0, 12, 30, 30)
  pen.restore()
  // The can: a handle behind, the spout and its rose, then the body.
  pen.beginPath()
  pen.moveTo(-18, -62)
  pen.bezierCurveTo(-62, -70, -62, -12, -18, -14)
  paintBars(pen, enamel, 6)
  pen.beginPath()
  tracePolygon(pen, [[34, -34], [34, -12], [82, -62], [74, -70]])
  paint(pen, enamel, outline(enamel), LINE)
  pen.save()
  pen.translate(80, -68)
  pen.rotate(0.8)
  pen.beginPath()
  tracePolygon(pen, [[-5, 0], [5, 0], [15, -13], [-15, -13]])
  paint(pen, tint(enamel, 0.18), outline(enamel), LINE)
  ellipse(pen, 0, -13, 15, 5)
  paint(pen, shade(enamel, 0.18), outline(enamel), 1.6)
  pen.restore()
  pen.beginPath()
  pen.roundRect(-22, -70, 64, 70, [6, 6, 14, 14])
  paint(pen, enamel, outline(enamel), LINE)
  pen.fillStyle = '#fff7e6'
  pen.fillRect(-21, -44, 62, 6)
  ellipse(pen, -8, -32, 5, 22)
  paint(pen, 'rgba(255,255,255,0.35)')
  pen.beginPath()
  pen.arc(10, -70, 22, Math.PI, 0)
  paintBars(pen, enamel, 5)
  ellipse(pen, 10, -70, 32, 7)
  paint(pen, shade(enamel, 0.2), outline(enamel), LINE)
}
/** Where the rose drips, and where the drops land. */
const CAN = { roseX: 92, roseY: -72, puddleX: 74, puddleY: 5 }

/** Sunflowers in half a barrel. */
const paintSunflowers: Painter = (pen) => {
  const heads = [[-36, -204, 0.92, -0.2], [10, -262, 1.08, 0.1], [44, -168, 0.8, 0.3]] as const
  for (const [headX, headY] of heads) {
    pen.beginPath()
    pen.moveTo(headX * 0.2, -50)
    pen.quadraticCurveTo(headX * 0.2 - 8, (headY - 50) / 2, headX, headY)
    paintBars(pen, LEAF, 5.5)
  }
  for (const [leafX, leafY, turn] of [[-22, -110, -1.1], [16, -150, 1.0], [30, -104, 1.2], [-6, -196, -1.0], [2, -84, -1.3]] as const) {
    ellipse(pen, leafX + Math.sin(turn) * 16, leafY - Math.cos(turn) * 16, 11, 21, turn)
    paint(pen, turn > 0 ? LEAF : LEAF_PALE, outline(LEAF), 1.8)
  }
  for (const [headX, headY, big, turn] of heads) {
    pen.save()
    pen.translate(headX, headY)
    pen.rotate(turn)
    pen.scale(big, big * 0.92)
    for (let petal = 0; petal < 14; petal += 1) {
      const spin = (petal / 14) * TAU
      ellipse(pen, Math.cos(spin) * 27, Math.sin(spin) * 27, 14, 7, spin)
      paint(pen, petal % 2 === 0 ? SUNNY : '#f9d66a', outline(SUNNY), 1.6)
    }
    ellipse(pen, 0, 0, 20, 20)
    paint(pen, '#8a5636', outline('#8a5636'), LINE)
    ellipse(pen, 0, 0, 12, 12)
    paint(pen, null, '#a9743f', 2.5)
    pen.restore()
  }
  const wood = '#b9825a'
  ellipse(pen, 0, -52, 44, 10)
  paint(pen, '#6b4a3a', outline(wood), LINE)
  pen.beginPath()
  pen.moveTo(-44, -52)
  pen.lineTo(-36, -4)
  pen.ellipse(0, -4, 36, 8, 0, Math.PI, 0, true)
  pen.lineTo(44, -52)
  pen.ellipse(0, -52, 44, 10, 0, 0, Math.PI)
  pen.closePath()
  paint(pen, wood, outline(wood), LINE)
  pen.beginPath()
  for (const stave of [-22, 0, 22]) {
    pen.moveTo(stave, -42)
    pen.lineTo(stave * 0.84, 2)
  }
  paint(pen, null, shade(wood, 0.22), 1.5)
  pen.beginPath()
  pen.ellipse(0, -30, 40, 9, 0, 0.05, Math.PI - 0.05)
  paint(pen, null, outline('#8fa3ad'), 7)
  paint(pen, null, '#8fa3ad', 3.6)
}

/** Rings spreading on still water, clipped to it. With `isCalm` they stand still. */
function paintRings(pen: CanvasRenderingContext2D, ringX: number, ringY: number, wide: number, deep: number, time: number, isCalm: boolean, every = 3.2) {
  for (let ring = 0; ring < 2; ring += 1) {
    const spread = isCalm ? 0.35 + ring * 0.3 : (time / every + ring / 2) % 1
    pen.beginPath()
    pen.ellipse(ringX, ringY, wide * (0.08 + spread * 0.5), deep * (0.08 + spread * 0.5), 0, 0, TAU)
    paint(pen, null, `rgba(255,255,255,${(0.7 * (1 - spread)).toFixed(3)})`, 1.8)
  }
}

const PROPS: readonly RoomProp[] = [
  { name: 'sunflowers', painter: paintSunflowers, x: 0.06, y: 0.42, radius: 0.04, box: { left: -92, top: -306, width: 184, height: 320 }, shadow: 46 },
  {
    name: 'pond', painter: paintPond, x: 0.79, y: 0.48, radius: 0.095, box: { left: -122, top: -150, width: 244, height: 186 }, shadow: 112,
    life(pen, time, isCalm) {
      pen.save()
      ellipse(pen, 0, -36, POND.wide, POND.deep)
      pen.clip()
      paintRings(pen, POND.ringX, POND.ringY, POND.wide, POND.deep, time, isCalm)
      pen.restore()
    },
  },
  {
    name: 'can', painter: paintCan, x: 0.2, y: 0.84, radius: 0.065, box: { left: -104, top: -108, width: 216, height: 126 }, shadow: 70,
    life(pen, time, isCalm) {
      paintRings(pen, CAN.puddleX, CAN.puddleY, 40, 7, time, isCalm, 2.4)
      if (isCalm) return
      // One drop at a time falls from the rose.
      const fallen = (time / 2.4) % 1
      if (fallen > 0.4) return
      ellipse(pen, CAN.roseX, lerp(CAN.roseY + 8, CAN.puddleY, (fallen / 0.4) ** 2), 2.6, 3.6)
      paint(pen, '#c4eef6', '#6fb7c9', 1)
    },
  },
]

/** Something against the glass: what it is and how far across (0 to 1). Baskets hang from the roof instead. */
interface Fitting { painter: Painter; across: number; isButt?: boolean }
interface Basket { across: number; drop: number; seed: number }
interface Plan extends RoomLayout { fittings: Fitting[]; baskets: Basket[] }

function layoutOf(width: number, height: number): Plan {
  const base = baseLayout(width, height)
  const span = width / base.room
  if (span >= 1250) {
    return {
      ...base,
      fittings: [
        { painter: paintBigLeaf(1), across: 0.03 }, { painter: paintPottingBench, across: 0.2 }, { painter: paintWaterButt, across: 0.345, isButt: true },
        { painter: paintStaging, across: 0.69 }, { painter: paintBigLeaf(2), across: 0.975 }, { painter: paintLemonTree, across: 0.83 },
      ],
      baskets: [{ across: 0.125, drop: 64, seed: 0 }, { across: 0.3, drop: 40, seed: 1 }, { across: 0.7, drop: 46, seed: 4 }, { across: 0.91, drop: 62, seed: 2 }],
    }
  }
  if (span >= 690) {
    return {
      ...base,
      fittings: [{ painter: paintBigLeaf(1), across: 0.02 }, { painter: paintPottingBench, across: 0.225 }, { painter: paintBigLeaf(2), across: 1 }, { painter: paintStaging, across: 0.775 }],
      baskets: [{ across: 0.14, drop: 60, seed: 0 }, { across: 0.3, drop: 38, seed: 1 }, { across: 0.72, drop: 42, seed: 4 }, { across: 0.88, drop: 66, seed: 2 }],
    }
  }
  return {
    ...base,
    fittings: [{ painter: paintBigLeaf(1), across: 0.05 }, { painter: paintPotCluster, across: 0.2 }, { painter: paintLemonTree, across: 0.86 }],
    baskets: [{ across: 0.24, drop: 44, seed: 0 }, { across: 0.76, drop: 58, seed: 1 }],
  }
}

/** The garden on a bright morning, as seen through the whole glass wall. */
function paintGarden(pen: CanvasRenderingContext2D, width: number, wallY: number, room: number, random: Random) {
  const sky = pen.createLinearGradient(0, 0, 0, wallY - 100 * room)
  sky.addColorStop(0, '#8fd0ee')
  sky.addColorStop(0.55, '#c3e9f2')
  sky.addColorStop(1, '#fdf2cf')
  pen.fillStyle = sky
  pen.fillRect(0, 0, width, wallY)
  const sunX = width * 0.215
  const sunY = wallY - 292 * room
  const halo = pen.createRadialGradient(sunX, sunY, 20 * room, sunX, sunY, 260 * room)
  halo.addColorStop(0, 'rgba(255,248,205,0.95)')
  halo.addColorStop(0.3, 'rgba(255,246,200,0.5)')
  halo.addColorStop(1, 'rgba(255,246,200,0)')
  pen.fillStyle = halo
  pen.fillRect(0, 0, width, wallY)
  // Flat-bottomed paper clouds.
  for (let cloud = 0; cloud < Math.max(Math.round(width / (330 * room)), 2); cloud += 1) {
    const cloudX = ((cloud + 0.55 + random() * 0.5) / Math.max(Math.round(width / (330 * room)), 2)) * width
    const cloudY = wallY - (250 + random() * 90) * room
    const big = (0.7 + random() * 0.5) * room
    pen.beginPath()
    for (const [puffX, puffY, puff] of [[-44, 0, 22], [-16, -14, 28], [18, -8, 24], [44, 2, 18]] as const) pen.ellipse(cloudX + puffX * big, cloudY + puffY * big, puff * big, puff * big, 0, 0, TAU)
    pen.rect(cloudX - 60 * big, cloudY, 120 * big, 20 * big)
    pen.save()
    pen.clip()
    pen.fillStyle = 'rgba(255,255,255,0.86)'
    pen.fillRect(cloudX - 80 * big, cloudY - 50 * big, 160 * big, 62 * big)
    pen.restore()
  }
  ellipse(pen, sunX, sunY, 44 * room, 44 * room)
  paint(pen, 'rgba(255,252,226,0.7)')
  ellipse(pen, sunX, sunY, 31 * room, 31 * room)
  paint(pen, '#ffe98a')
  // Far hills, the pond shining between them, and the garden's own hedge and trees.
  paintRidge(pen, width, wallY - 150 * room, 70 * room, 0.9, random() * 9, '#b9e2cf', wallY)
  paintRidge(pen, width, wallY - 142 * room, 44 * room, 1.9, random() * 9, '#9bd4ae', wallY)
  pen.fillStyle = '#9fdcea'
  pen.fillRect(0, wallY - 138 * room, width, 30 * room)
  for (let glint = 0; glint < Math.round(width / (60 * room)); glint += 1) {
    pen.beginPath()
    pen.roundRect(random() * width, wallY - (134 - random() * 22) * room, (14 + random() * 30) * room, 1.8 * room, room)
    paint(pen, 'rgba(255,255,255,0.75)')
  }
  paintRidge(pen, width, wallY - 112 * room, 16 * room, 2.6, random() * 9, '#7cc58a', wallY)
  for (let tree = 0; tree < Math.round(width / (120 * room)); tree += 1) {
    const treeX = random() * width
    const big = (18 + random() * 20) * room
    const footY = wallY - 104 * room
    pen.fillStyle = '#5b9a6c'
    pen.fillRect(treeX - big * 0.08, footY - big * 1.5, big * 0.16, big * 1.5)
    ellipse(pen, treeX, footY - big * 1.7, big, big * 1.1)
    paint(pen, '#62b077')
    ellipse(pen, treeX - big * 0.25, footY - big * 1.95, big * 0.5, big * 0.5)
    paint(pen, '#7cc58a')
  }
  // A path from the doors down to the water.
  const middle = width / 2
  pen.beginPath()
  tracePolygon(pen, [[middle - 86 * room, wallY], [middle + 86 * room, wallY], [middle + 16 * room, wallY - 108 * room], [middle - 4 * room, wallY - 108 * room]])
  paint(pen, '#f6e9c6')
  // The glass itself: a little haze, and a few streaks of shine.
  pen.fillStyle = 'rgba(255,255,255,0.24)'
  pen.fillRect(0, 0, width, wallY)
}

/** Glazing bars, the arch over the garden doors, the brick plinth and the roof beam. */
function paintGlasshouse(pen: CanvasRenderingContext2D, width: number, wallY: number, room: number) {
  const half = width / room / 2
  const top = -wallY / room
  pen.save()
  pen.translate(width / 2, wallY)
  pen.scale(room, room)
  // Streaks of shine, leaning the same way in every other bay.
  pen.fillStyle = 'rgba(255,255,255,0.16)'
  for (let bay = DOOR + BAY * 0.2; bay < half; bay += BAY * 2) {
    for (const side of [-1, 1]) {
      pen.beginPath()
      tracePolygon(pen, [[side * bay + 70, top], [side * bay + 104, top], [side * bay + 24, PLINTH], [side * bay - 10, PLINTH]])
      pen.fill()
      pen.beginPath()
      tracePolygon(pen, [[side * bay + 116, top], [side * bay + 126, top], [side * bay + 46, PLINTH], [side * bay + 36, PLINTH]])
      pen.fill()
    }
  }
  // The plinth, either side of the doors.
  for (const side of [-1, 1]) {
    const from = side === 1 ? DOOR : -half - 20
    const wide = half - DOOR + 20
    pen.fillStyle = BRICK
    pen.fillRect(from, PLINTH, wide, -PLINTH + 2)
    pen.beginPath()
    for (let course = 0; course < 4; course += 1) {
      const courseY = PLINTH + course * 16
      pen.moveTo(from, courseY)
      pen.lineTo(from + wide, courseY)
      for (let joint = (course % 2) * 22; joint < wide; joint += 44) {
        pen.moveTo(from + joint, courseY)
        pen.lineTo(from + joint, courseY + 16)
      }
    }
    paint(pen, null, tint(BRICK, 0.36), 1.4)
  }
  // Every bar is edged, then every bar is filled, so that they join cleanly.
  pen.beginPath()
  for (let bar = DOOR; bar < half + BAY; bar += BAY) {
    for (const side of [-1, 1]) {
      pen.moveTo(side * bar, top)
      pen.lineTo(side * bar, bar === DOOR ? 0 : PLINTH)
    }
  }
  pen.moveTo(-half, RAIL)
  pen.lineTo(half, RAIL)
  pen.moveTo(-DOOR, RAIL)
  pen.arc(0, RAIL, DOOR, Math.PI, 0)
  pen.moveTo(-44, RAIL)
  pen.arc(0, RAIL, 44, Math.PI, 0)
  for (let spoke = 1; spoke < 6; spoke += 1) {
    const turn = Math.PI + (spoke / 6) * Math.PI
    pen.moveTo(Math.cos(turn) * 44, RAIL + Math.sin(turn) * 44)
    pen.lineTo(Math.cos(turn) * DOOR, RAIL + Math.sin(turn) * DOOR)
  }
  // The doors: two leaves, each with a pane above and a panel below.
  pen.moveTo(0, RAIL)
  pen.lineTo(0, 0)
  for (const side of [-1, 1]) {
    pen.moveTo(side * 4, -78)
    pen.lineTo(side * DOOR, -78)
    pen.moveTo(side * 62, RAIL)
    pen.lineTo(side * 62, -78)
    pen.moveTo(side * 4, -158)
    pen.lineTo(side * DOOR, -158)
  }
  paintBars(pen, FRAME, 9, shade(FRAME, 0.42))
  for (const side of [-1, 1]) {
    pen.beginPath()
    pen.roundRect(side === 1 ? 7 : -DOOR + 7, -72, DOOR - 14, 72, 3)
    paint(pen, tint(IRON, 0.5), shade(FRAME, 0.42), LINE)
    pen.beginPath()
    pen.roundRect(side === 1 ? 22 : -DOOR + 22, -58, DOOR - 44, 44, 4)
    paint(pen, tint(IRON, 0.62), shade(IRON, 0.1), 1.6)
    ellipse(pen, side * 17, -78, 5.5, 5.5)
    paint(pen, '#d1a045', outline('#d1a045'), 1.6)
  }
  // The sun in the fanlight.
  pen.beginPath()
  pen.arc(0, RAIL, 39, Math.PI, 0)
  pen.closePath()
  paint(pen, '#ffe08a', shade(FRAME, 0.42), LINE)
  // The stone cap of the plinth.
  for (const side of [-1, 1]) {
    pen.beginPath()
    pen.roundRect(side === 1 ? DOOR + 6 : -half - 20, PLINTH - 9, half - DOOR + 14, 12, 4)
    paint(pen, tint(STONE, 0.3), outline(STONE), LINE)
  }
  pen.restore()
}

/** Checked tiles running away to the glass, with sunlight lying across them. */
function paintTiles(pen: CanvasRenderingContext2D, { width, height, wallY, room }: RoomLayout, random: Random) {
  const columns = Math.max(Math.round(width / (96 * room)), 6)
  const rows = Math.max(Math.round((height - wallY) / (50 * room)), 5)
  const fan = 1.32
  const edge = (column: number, depth: number) => width / 2 + (column / columns - 0.5) * width * lerp(1, fan, depth)
  const depthOf = (row: number) => (row / rows) ** 1.35
  const tones = ['#8cbfa6', '#ddd6b8'] as const
  for (let row = 0; row < rows; row += 1) {
    const [far, near] = [depthOf(row), depthOf(row + 1)]
    const [farY, nearY] = [lerp(wallY, height, far), lerp(wallY, height, near)]
    for (let column = -2; column < columns + 2; column += 1) {
      pen.beginPath()
      tracePolygon(pen, [[edge(column, far), farY], [edge(column + 1, far), farY], [edge(column + 1, near), nearY], [edge(column, near), nearY]])
      const tone = tones[(row + column + 4) % 2] as string
      paint(pen, random() < 0.2 ? tint(tone, 0.12) : random() < 0.18 ? shade(tone, 0.05) : tone, '#f1ecd9', 1.5)
      // Now and then a chipped corner, or moss in the joint.
      if (random() < 0.12) {
        ellipse(pen, lerp(edge(column, near), edge(column + 1, near), 0.1 + random() * 0.8), nearY, (4 + random() * 6) * room, 2 * room)
        paint(pen, 'rgba(95,160,110,0.6)')
      }
    }
  }
}

function paintRoom(pen: CanvasRenderingContext2D, plan: Plan) {
  const { width, height, wallY, room, floor, fittings, baskets } = plan
  const random = createRandom(41)
  paintGarden(pen, width, wallY, room, random)
  paintGlasshouse(pen, width, wallY, room)
  paintTiles(pen, plan, random)

  // A mosaic of a water lily, set into the middle of the floor, and a mat at the garden doors.
  const medal = onFloor(floor, -0.04, 0.53)
  const [medalWide, medalDeep] = [floor.nearHalf * 0.42, (floor.nearY - floor.farY) * 0.26]
  for (const [ring, colour] of [[1, CLAY], [0.92, '#f1ecd9'], [0.84, '#6fae96'], [0.5, '#f1ecd9'], [0.44, '#7cc4d0']] as const) {
    ellipse(pen, medal.x, medal.y, medalWide * ring, medalDeep * ring)
    paint(pen, colour, ring === 1 ? outline(CLAY) : null, 2)
  }
  pen.save()
  pen.translate(medal.x, medal.y)
  pen.scale(medalWide, medalDeep)
  for (let petal = 0; petal < 12; petal += 1) {
    const turn = (petal / 12) * TAU
    ellipse(pen, Math.cos(turn) * 0.66, Math.sin(turn) * 0.66, 0.13, 0.07, turn)
    paint(pen, petal % 2 === 0 ? '#f1ecd9' : '#a6d6b4')
  }
  for (let petal = 0; petal < 8; petal += 1) {
    const turn = (petal / 8) * TAU
    ellipse(pen, Math.cos(turn) * 0.2, Math.sin(turn) * 0.2, 0.17, 0.075, turn)
    paint(pen, petal % 2 === 0 ? '#f9b3cd' : '#fff7e6')
  }
  ellipse(pen, 0, 0, 0.09, 0.09)
  paint(pen, SUNNY)
  pen.restore()
  pen.beginPath()
  tracePolygon(pen, [[width / 2 - 78 * room, wallY + 7 * room], [width / 2 + 78 * room, wallY + 7 * room], [width / 2 + 86 * room, wallY + 34 * room], [width / 2 - 86 * room, wallY + 34 * room]])
  paint(pen, '#c9a06a', outline('#c9a06a'), 1.6)
  pen.beginPath()
  for (const stripe of [-0.5, 0, 0.5]) {
    pen.moveTo(width / 2 + stripe * 150 * room, wallY + 9 * room)
    pen.lineTo(width / 2 + stripe * 164 * room, wallY + 32 * room)
  }
  paint(pen, null, '#d9604c', 5 * room)

  // Sunlight through each bay lies across the floor, leaning away from the sun.
  const reach = (height - wallY) * 0.7
  const middle = width / 2
  const light = pen.createLinearGradient(0, wallY, 0, wallY + reach)
  light.addColorStop(0, 'rgba(255,249,206,0.5)')
  light.addColorStop(1, 'rgba(255,248,200,0)')
  pen.fillStyle = light
  for (let bay = -Math.ceil(width / room / BAY); bay * BAY * room < width; bay += 1) {
    const isDoor = bay === 0
    const from = isDoor ? -DOOR + 8 : bay > 0 ? DOOR + (bay - 1) * BAY + 8 : -DOOR + bay * BAY + 8
    const wide = isDoor ? DOOR * 2 - 16 : BAY - 16
    const [left, right] = [middle + from * room, middle + (from + wide) * room]
    pen.beginPath()
    tracePolygon(pen, [[left, wallY], [right, wallY], [right + reach * 0.5, wallY + reach], [left + reach * 0.5, wallY + reach]])
    pen.fill()
  }
  // The foot of the wall is in its own shade.
  const foot = pen.createLinearGradient(0, wallY, 0, wallY + (height - wallY) * 0.16)
  foot.addColorStop(0, 'rgba(40,84,76,0.34)')
  foot.addColorStop(1, 'rgba(40,84,76,0)')
  pen.fillStyle = foot
  pen.fillRect(0, wallY, width, (height - wallY) * 0.16)

  for (const { painter, across } of fittings) {
    pen.save()
    pen.translate(across * width, wallY + 5 * room)
    ellipse(pen, 0, 0, 78 * room, 7 * room)
    paint(pen, 'rgba(40,84,76,0.24)')
    pen.scale(room, room)
    painter(pen)
    pen.restore()
  }

  // The roof beam, with a vine trained along it between the basket hooks.
  pen.fillStyle = shade(IRON, 0.12)
  pen.fillRect(0, 0, width, 19 * room)
  pen.fillStyle = shade(IRON, 0.4)
  pen.fillRect(0, 17 * room, width, 3 * room)
  pen.fillStyle = 'rgba(255,255,255,0.22)'
  pen.fillRect(0, 3 * room, width, 2.5 * room)
  const hooks = [0, ...baskets.map(({ across }) => across), 1]
  for (let swag = 0; swag < hooks.length - 1; swag += 1) {
    const [from, to] = [(hooks[swag] as number) * width, (hooks[swag + 1] as number) * width]
    const sag = (along: number): Point => [lerp(from, to, along), (16 + Math.sin(along * Math.PI) * Math.min(26, (to - from) / room / 9)) * room]
    pen.beginPath()
    for (let step = 0; step <= 20; step += 1) pen.lineTo(...sag(step / 20))
    paint(pen, null, LEAF_DEEP, 2 * room + 0.6)
    const leaves = Math.max(Math.round((to - from) / (17 * room)), 3)
    for (let leaf = 0; leaf < leaves; leaf += 1) {
      const [leafX, leafY] = sag((leaf + 0.5) / leaves)
      const hangs = leaf % 2 === 0 ? 1 : -0.3
      ellipse(pen, leafX, leafY + hangs * 7 * room, 5 * room, 8.5 * room, (random() - 0.5) * 0.9)
      paint(pen, leaf % 3 === 0 ? LEAF_PALE : LEAF, outline(LEAF), 1.1)
    }
  }
  for (const { across } of baskets) {
    pen.beginPath()
    pen.roundRect(across * width - 5 * room, 12 * room, 10 * room, 9 * room, 2 * room)
    paint(pen, shade(IRON, 0.3))
  }
  // Morning light fills the room from the sunny side, and the near corners stay a touch cooler.
  const glow = pen.createRadialGradient(width * 0.2, 0, 0, width * 0.2, 0, Math.hypot(width, height) * 0.8)
  glow.addColorStop(0, 'rgba(255,250,214,0.3)')
  glow.addColorStop(1, 'rgba(255,250,214,0)')
  pen.fillStyle = glow
  pen.fillRect(0, 0, width, height)
  paintCorners(pen, width, height, '38,90,96', 0.2)
}

/** A butterfly: where it rests, and how it wanders from there. */
const FLUTTERS = [
  { across: 0.33, up: 150, wings: '#f28c5a', pace: 0.31, seed: 1.2 },
  { across: 0.63, up: 210, wings: '#b58be0', pace: 0.24, seed: 4.1 },
] as const

function stirRoom(pen: CanvasRenderingContext2D, { width, wallY, room, fittings, baskets }: Plan, time: number, isCalm: boolean, stamps: Stamps) {
  const scale = pixelScale(pen)
  // The baskets turn a little on their chains.
  for (const { across, drop, seed } of baskets) {
    const box = basketBox(drop)
    const stamp = stamps.get(`basket|${drop}|${seed}|${(room * scale).toFixed(3)}`, { left: box.left * room, top: box.top * room, width: box.width * room, height: box.height * room }, scale, (stampPen) => {
      stampPen.scale(room, room)
      paintBasket(drop, seed)(stampPen)
    })
    pen.save()
    pen.translate(across * width, 17 * room)
    if (!isCalm) pen.rotate(Math.sin(time * 0.9 + across * 30) * 0.035)
    drawStamp(pen, stamp)
    pen.restore()
  }
  // The tap on the rain butt drips into its pail.
  for (const { across, isButt } of fittings) {
    if (!isButt) continue
    const dripX = across * width + BUTT.dripX * room
    const fallen = (time / 2.8) % 1
    if (!isCalm && fallen < 0.3) {
      ellipse(pen, dripX, wallY + (5 + lerp(BUTT.dripY, BUTT.pailY, (fallen / 0.3) ** 2)) * room, 2.2 * room, 3 * room)
      paint(pen, '#d6f4fa', '#6fb7c9', 1)
    }
    const spread = isCalm ? 0.5 : (fallen + 0.7) % 1
    pen.beginPath()
    pen.ellipse(dripX + 2 * room, wallY + (5 + BUTT.pailY) * room, (3 + spread * 12) * room, (1 + spread * 3) * room, 0, 0, TAU)
    paint(pen, null, `rgba(255,255,255,${(0.8 * (1 - spread)).toFixed(3)})`, 1.2)
  }
  // Two butterflies wander about in front of the glass. Asked for calm, they sit with their wings open.
  for (const { across, up, wings, pace, seed } of FLUTTERS) {
    const turn = isCalm ? 0 : time * pace + seed
    const flyX = across * width + (isCalm ? 0 : Math.sin(turn) * 150 + Math.sin(turn * 2.3) * 40) * room
    const flyY = wallY - (up + (isCalm ? 0 : Math.cos(turn * 1.7) * 60 + Math.sin(turn * 3.1) * 18)) * room
    const open = isCalm ? 1 : 0.35 + Math.abs(Math.sin(time * 7 + seed)) * 0.65
    pen.save()
    pen.translate(flyX, flyY)
    pen.rotate(isCalm ? -0.3 : Math.cos(turn) * 0.4)
    pen.scale(room, room)
    for (const side of [-1, 1]) {
      ellipse(pen, side * 7 * open, -3, 7 * open, 8, side * 0.5)
      paint(pen, wings, outline(wings), 1.4)
      ellipse(pen, side * 5 * open, 6, 5 * open, 5, side * -0.4)
      paint(pen, tint(wings, 0.3), outline(wings), 1.4)
    }
    pen.beginPath()
    pen.roundRect(-1.6, -7, 3.2, 15, 1.6)
    paint(pen, '#4a3550')
    pen.restore()
  }
}

/** Specks of dust adrift in the sunlight, and now and then a leaf coming down. */
function veilRoom(pen: CanvasRenderingContext2D, { width, height, wallY, room }: Plan, time: number, isCalm: boolean) {
  const drift = isCalm ? 0 : time
  for (let mote = 0; mote < 18; mote += 1) {
    const moteX = ((mote * 0.618 + drift * (0.004 + (mote % 5) * 0.0016)) % 1) * width
    const moteY = ((mote * 0.377 + drift * 0.006 + Math.sin(drift * 0.3 + mote) * 0.02 + 1) % 1) * height * 0.86
    ellipse(pen, moteX, moteY, (1.2 + (mote % 3) * 0.7) * Math.max(room, 0.6), (1.2 + (mote % 3) * 0.7) * Math.max(room, 0.6))
    paint(pen, `rgba(255,251,222,${(0.34 + Math.sin(drift * 0.5 + mote * 2) * 0.2).toFixed(3)})`)
  }
  if (isCalm) return
  const every = 11
  const fallen = (time % every) / 7
  if (fallen > 1) return
  const from = (Math.floor(time / every) * 0.37 + 0.15) % 0.8 + 0.1
  const leafY = lerp(20 * room, lerp(wallY, height, 0.25), fallen)
  pen.save()
  pen.translate(from * width + Math.sin(fallen * 9) * 26 * room, leafY)
  pen.rotate(Math.sin(fallen * 9 + 1) * 0.9)
  pen.globalAlpha = Math.min((1 - fallen) * 5, 1)
  ellipse(pen, 0, 0, 8 * room, 4.4 * room)
  paint(pen, LEAF_PALE, outline(LEAF), 1.1)
  pen.restore()
}

export const greenhouse: Room<Plan> = { props: PROPS, shadow: 'rgba(40,84,76,0.3)', layoutOf, paint: paintRoom, stir: stirRoom, veil: veilRoom }
