import { createRandom, type Random } from '../../game/random.ts'
import { paintGlow, type Painter } from '../furniture.ts'
import { TAU, drawStamp, ellipse, lerp, onFloor, paint, pixelScale, shade, smoothStep, tint, tracePolygon, traceSmooth, type Point } from '../shared.ts'
import { LINE, baseLayout, outline, paintBars, paintCorners, paintRidge, type Room, type RoomLayout, type RoomProp, type Stamps } from './room.ts'

/** The grotto: a sunken cave with a sandy floor, lit from a gap in its roof and by its own glowing plants. */

const ROCK = '#333f8c'
const ROCK_DEEP = '#232b66'
const ROCK_LIT = '#5468bd'
const SAND = '#d6d3a6'
const SHELL = '#f6c9c0'
const CORAL = '#ff8f7a'
const KELP = '#2f9a84'
const CHINA = '#f8ead0'
const WHORL = ['#f6c9c0', '#fff3df', '#a9b4c6', '#b9a3ea'] as const
/** Glows, as the three numbers `paintGlow` asks for, and the same as colours. */
const AQUA = '150,255,232'
const GLOWS = ['#9dffe6', '#d8ff9a', '#ffc4ea', '#a8d8ff'] as const

/** A glowing pod, round or drop-shaped, with its own small halo. */
function paintPod(pen: CanvasRenderingContext2D, podX: number, podY: number, big: number, colour: string, halo = 3) {
  paintGlow(pen, podX, podY, big * halo, 0.42, AQUA)
  ellipse(pen, podX, podY, big * 0.86, big)
  paint(pen, colour, shade(colour, 0.42), 1.5)
  ellipse(pen, podX - big * 0.28, podY - big * 0.3, big * 0.24, big * 0.32)
  paint(pen, 'rgba(255,255,255,0.75)')
}

/** Tall weed that carries glowing pods, like lanterns on a stalk. */
function paintLanternKelp(seed: number): Painter {
  return (pen) => {
    const random = createRandom(seed)
    for (let stalk = 0; stalk < 4; stalk += 1) {
      const rootX = (stalk - 1.5) * 20
      const tall = 180 + random() * 150
      const sway = (random() - 0.5) * 70
      const bend = (along: number): Point => [rootX + Math.sin(along * 3.4 + stalk) * 14 + sway * along * along, -tall * along]
      pen.beginPath()
      for (let step = 0; step <= 16; step += 1) pen.lineTo(...bend(step / 16))
      paintBars(pen, stalk % 2 === 0 ? KELP : tint(KELP, 0.2), 5.5, outline(KELP))
      // Blades down the stalk, and a pod or two.
      for (let blade = 1; blade < 7; blade += 1) {
        const [bladeX, bladeY] = bend(blade / 7.4)
        const side = blade % 2 === 0 ? 1 : -1
        ellipse(pen, bladeX + side * 13, bladeY - 5, 14, 5, side * -0.5)
        paint(pen, blade % 3 === 0 ? tint(KELP, 0.26) : KELP, outline(KELP), 1.4)
      }
      const [tipX, tipY] = bend(1)
      paintPod(pen, tipX, tipY - 6, 9 + random() * 3, GLOWS[(stalk + seed) % 2] as string)
      const [midX, midY] = bend(0.58)
      if (stalk % 2 === 0) paintPod(pen, midX + 12, midY, 6.5, GLOWS[(stalk + seed + 1) % 2] as string)
    }
  }
}

/** A sea fan: a flat, branching coral, on a knob of rock. */
function paintSeaFan(colour: string, seed: number): Painter {
  return (pen) => {
    const random = createRandom(seed)
    const tips: Point[] = []
    pen.beginPath()
    const grow = (fromX: number, fromY: number, turn: number, long: number, depth: number) => {
      const toX = fromX + Math.sin(turn) * long
      const toY = fromY - Math.cos(turn) * long
      pen.moveTo(fromX, fromY)
      pen.quadraticCurveTo(fromX + Math.sin(turn) * long * 0.4, fromY - Math.cos(turn) * long * 0.7, toX, toY)
      if (depth === 0) {
        tips.push([toX, toY])
        return
      }
      const forks = depth > 2 ? 3 : 2
      for (let fork = 0; fork < forks; fork += 1) grow(toX, toY, turn + (fork - (forks - 1) / 2) * 0.62 + (random() - 0.5) * 0.24, long * (0.66 + random() * 0.14), depth - 1)
    }
    grow(0, -14, (random() - 0.5) * 0.2, 50, 3)
    paintBars(pen, colour, 5, outline(colour))
    for (const [tipX, tipY] of tips) {
      ellipse(pen, tipX, tipY, 4.5, 4.5)
      paint(pen, tint(colour, 0.6), outline(colour), 1.3)
    }
    pen.beginPath()
    traceSmooth(pen, [[-34, 0], [-22, -22], [4, -28], [28, -16], [36, 0]])
    paint(pen, ROCK, outline(ROCK), LINE)
    ellipse(pen, -8, -17, 12, 4, -0.2)
    paint(pen, ROCK_LIT)
  }
}

/** A cluster of tube sponges, each with a dark mouth. */
const paintSponges: Painter = (pen) => {
  const sponge = '#f2a04a'
  for (const [tubeX, tall, wide, lean] of [[-28, 62, 20, -0.16], [22, 74, 22, 0.12], [-2, 96, 26, -0.02], [44, 44, 16, 0.3]] as const) {
    pen.save()
    pen.translate(tubeX, 0)
    pen.rotate(lean)
    pen.beginPath()
    pen.roundRect(-wide / 2, -tall, wide, tall + 2, [wide * 0.4, wide * 0.4, 4, 4])
    paint(pen, tubeX === -2 ? tint(sponge, 0.16) : sponge, outline(sponge), LINE)
    ellipse(pen, 0, -tall + 5, wide * 0.36, 4.5)
    paint(pen, shade(sponge, 0.5))
    pen.beginPath()
    for (const dot of [0.3, 0.52, 0.74]) {
      pen.moveTo(-wide * 0.2, -tall * dot)
      pen.lineTo(-wide * 0.2, -tall * dot - 0.01)
      pen.moveTo(wide * 0.16, -tall * (dot + 0.08))
      pen.lineTo(wide * 0.16, -tall * (dot + 0.08) - 0.01)
    }
    paint(pen, null, shade(sponge, 0.25), 3)
    pen.restore()
  }
}

/** A great scallop shell, open, with cushions in it: the best seat in the grotto. */
const paintShellSeat: Painter = (pen) => {
  // The upright half: a fan of ribs.
  const ribs = 9
  const rim = (rib: number, far: number): Point => {
    const turn = Math.PI * (1.04 + (rib / ribs) * 0.92)
    return [Math.cos(turn) * 138 * far, -52 + Math.sin(turn) * 128 * far]
  }
  pen.beginPath()
  pen.moveTo(...rim(0, 1))
  for (let rib = 0; rib < ribs; rib += 1) {
    const [bumpX, bumpY] = rim(rib + 0.5, 1.09)
    pen.quadraticCurveTo(bumpX, bumpY, ...rim(rib + 1, 1))
  }
  pen.lineTo(30, -44)
  pen.lineTo(-30, -44)
  pen.closePath()
  paint(pen, SHELL, outline(SHELL), LINE)
  pen.beginPath()
  for (let rib = 1; rib < ribs; rib += 1) {
    pen.moveTo((rib / ribs - 0.5) * 50, -48)
    pen.lineTo(...rim(rib, 0.97))
  }
  paint(pen, null, shade(SHELL, 0.2), 1.8)
  pen.beginPath()
  for (let rib = 0; rib < ribs; rib += 1) {
    pen.moveTo(...rim(rib + 0.2, 0.8))
    pen.quadraticCurveTo(...rim(rib + 0.5, 0.86), ...rim(rib + 0.8, 0.8))
  }
  paint(pen, null, tint(SHELL, 0.5), 3)
  // Cushions, then the lower half, like the lip of a bowl.
  for (const [cushionX, colour, turn] of [[-66, '#7fd6c8', -0.12], [0, '#fff3df', 0.05], [64, '#b79ae8', 0.13]] as const) {
    pen.save()
    pen.translate(cushionX, -80)
    pen.rotate(turn)
    pen.beginPath()
    pen.roundRect(-34, -27, 68, 54, 20)
    paint(pen, colour, outline(colour), LINE)
    ellipse(pen, 0, 0, 5, 5)
    paint(pen, shade(colour, 0.26))
    pen.restore()
  }
  pen.beginPath()
  traceSmooth(pen, [[-140, -74], [-112, -58], [-56, -50], [0, -48], [56, -50], [112, -58], [140, -74], [132, -34], [84, -12], [0, -6], [-84, -12], [-132, -34]])
  paint(pen, tint(SHELL, 0.3), outline(SHELL), LINE)
  pen.beginPath()
  for (let rib = -4; rib <= 4; rib += 1) {
    pen.moveTo(rib * 27, -48 - Math.abs(rib) * 2.4)
    pen.lineTo(rib * 21, -10 - Math.abs(rib) * 1.6)
  }
  paint(pen, null, shade(SHELL, 0.16), 1.6)
  // It rests on two knobs of rock.
  for (const foot of [-78, 78]) {
    pen.beginPath()
    traceSmooth(pen, [[foot - 26, 4], [foot - 16, -14], [foot + 14, -16], [foot + 28, 4]])
    paint(pen, ROCK, outline(ROCK), LINE)
  }
}

/** An old anchor, leaning where it fell, with weed grown round it. */
const paintAnchor: Painter = (pen) => {
  const iron = '#6f7fa6'
  pen.save()
  pen.translate(0, -8)
  pen.rotate(0.2)
  pen.beginPath()
  pen.moveTo(0, -20)
  pen.lineTo(0, -168)
  pen.moveTo(-32, -138)
  pen.lineTo(32, -138)
  pen.moveTo(-58, -62)
  pen.quadraticCurveTo(-50, -12, 0, -10)
  pen.quadraticCurveTo(50, -12, 58, -62)
  paintBars(pen, iron, 9)
  for (const side of [-1, 1]) {
    pen.beginPath()
    tracePolygon(pen, [[side * 58, -84], [side * 72, -52], [side * 44, -56]])
    paint(pen, iron, outline(iron), LINE)
  }
  ellipse(pen, 0, -182, 14, 14)
  paint(pen, null, outline(iron), 9)
  paint(pen, null, iron, 5)
  pen.beginPath()
  pen.moveTo(-3, -40)
  pen.lineTo(-3, -128)
  paint(pen, null, 'rgba(255,255,255,0.2)', 2.4)
  for (const [spotX, spotY] of [[4, -60], [-28, -22], [38, -30], [3, -110]] as const) {
    ellipse(pen, spotX, spotY, 3.4, 3.4)
    paint(pen, '#cfd8ea', outline(iron), 1)
  }
  pen.restore()
  // Weed at its foot.
  for (const [bladeX, tall, lean] of [[-40, 54, -0.3], [-26, 76, 0.1], [30, 60, 0.3], [44, 40, 0.5]] as const) {
    pen.beginPath()
    pen.moveTo(bladeX - 5, 2)
    pen.quadraticCurveTo(bladeX + lean * 20, -tall * 0.6, bladeX + lean * 50, -tall)
    pen.quadraticCurveTo(bladeX + 8 + lean * 20, -tall * 0.5, bladeX + 5, 2)
    paint(pen, KELP, outline(KELP), 1.6)
  }
}

/** The bow of a rowing boat, long sunk, with sea grass in it and a glowing jar still aboard. */
const paintSunkBoat: Painter = (pen) => {
  const hull = '#3f9c9c'
  for (const [bladeX, tall, lean] of [[-58, 96, -0.2], [-40, 128, 0.06], [-20, 104, 0.24], [6, 84, 0.1]] as const) {
    pen.beginPath()
    pen.moveTo(bladeX - 6, -30)
    pen.quadraticCurveTo(bladeX + lean * 30, -30 - tall * 0.6, bladeX + lean * 70, -30 - tall)
    pen.quadraticCurveTo(bladeX + 9 + lean * 30, -30 - tall * 0.5, bladeX + 6, -30)
    paint(pen, bladeX === -40 ? tint(KELP, 0.2) : KELP, outline(KELP), 1.6)
  }
  paintPod(pen, -4, -66, 11, GLOWS[1])
  pen.save()
  pen.rotate(-0.13)
  const shape: Point[] = [[-110, -4], [-106, -52], [-40, -58], [40, -64], [118, -92], [96, -40], [60, -8], [0, 2]]
  pen.beginPath()
  traceSmooth(pen, shape)
  paint(pen, hull, outline(hull), LINE)
  pen.save()
  pen.beginPath()
  traceSmooth(pen, shape)
  pen.clip()
  pen.beginPath()
  traceSmooth(pen, [[-112, -54], [-40, -54], [40, -60], [124, -92]], false)
  paint(pen, null, CHINA, 9)
  pen.beginPath()
  traceSmooth(pen, [[-112, -30], [-30, -30], [50, -34], [110, -54]], false)
  traceSmooth(pen, [[-112, -14], [-20, -12], [50, -16], [100, -34]], false)
  paint(pen, null, shade(hull, 0.24), 1.6)
  // A hole stove in her side.
  pen.beginPath()
  traceSmooth(pen, [[18, -40], [34, -46], [50, -36], [44, -22], [24, -20]])
  paint(pen, shade(hull, 0.6), outline(hull), 1.6)
  pen.restore()
  pen.restore()
  // Sand drifted against her.
  pen.beginPath()
  traceSmooth(pen, [[-128, 8], [-96, -14], [-40, -8], [20, -4], [80, -10], [124, 8]])
  paint(pen, shade(SAND, 0.08), shade(SAND, 0.4), 1.6)
}

/** A vine from the roof, `drop` room pixels long, ending in a big glowing pod. */
function paintGlowVine(drop: number, colour: string): Painter {
  return (pen) => {
    const sway = (along: number): Point => [Math.sin(along * 5) * 7, along * drop]
    pen.beginPath()
    for (let step = 0; step <= 12; step += 1) pen.lineTo(...sway(step / 12))
    paintBars(pen, KELP, 3.4, outline(KELP))
    for (let leaf = 1; leaf < 5; leaf += 1) {
      const [leafX, leafY] = sway(leaf / 5.4)
      ellipse(pen, leafX + (leaf % 2 === 0 ? 9 : -9), leafY + 4, 9, 4, leaf % 2 === 0 ? 0.6 : -0.6)
      paint(pen, tint(KELP, 0.2), outline(KELP), 1.3)
    }
    const [midX, midY] = sway(0.55)
    paintPod(pen, midX - 12, midY + 8, 7, colour)
    paintGlow(pen, 0, drop + 16, 130, 0.3, AQUA)
    paintPod(pen, 0, drop + 16, 17, colour, 2.4)
  }
}

/** A giant clam, open, with a pearl the size of a football shining in it. */
const paintClam: Painter = (pen) => {
  const shell = '#b9a3ea'
  const ribs = 7
  const rim = (rib: number, far: number): Point => {
    const turn = Math.PI * (1.06 + (rib / ribs) * 0.88)
    return [Math.cos(turn) * 98 * far, -40 + Math.sin(turn) * 84 * far]
  }
  // The lid, thrown back.
  pen.beginPath()
  pen.moveTo(...rim(0, 1))
  for (let rib = 0; rib < ribs; rib += 1) pen.quadraticCurveTo(...rim(rib + 0.5, 1.12), ...rim(rib + 1, 1))
  pen.closePath()
  paint(pen, shade(shell, 0.14), outline(shell), LINE)
  pen.beginPath()
  for (let rib = 1; rib < ribs; rib += 1) {
    pen.moveTo((rib / ribs - 0.5) * 60, -42)
    pen.lineTo(...rim(rib, 0.96))
  }
  paint(pen, null, shade(shell, 0.34), 1.8)
  ellipse(pen, 0, -42, 90, 20)
  paint(pen, '#5c4796', outline(shell), LINE)
  // The pearl.
  paintGlow(pen, 0, -60, 104, 0.5, '214,240,255')
  const pearl = pen.createRadialGradient(-8, -70, 2, 0, -60, 27)
  pearl.addColorStop(0, '#ffffff')
  pearl.addColorStop(0.55, '#e6f2ff')
  pearl.addColorStop(1, '#b4c8f0')
  ellipse(pen, 0, -60, 25, 25)
  paint(pen, pearl, '#7f8fc6', 1.8)
  // The lower shell, with a wavy lip.
  pen.beginPath()
  pen.moveTo(-98, -42)
  for (let wave = 0; wave < ribs; wave += 1) {
    const [fromX, toX] = [-98 + (wave / ribs) * 196, -98 + ((wave + 1) / ribs) * 196]
    pen.quadraticCurveTo((fromX + toX) / 2, -30 + Math.abs(wave - 3) * -2.4, toX, -42)
  }
  pen.bezierCurveTo(92, -8, 50, 4, 0, 4)
  pen.bezierCurveTo(-50, 4, -92, -8, -98, -42)
  pen.closePath()
  paint(pen, shell, outline(shell), LINE)
  pen.beginPath()
  for (let rib = -3; rib <= 3; rib += 1) {
    pen.moveTo(rib * 28, -32 - Math.abs(rib))
    pen.lineTo(rib * 20, -2 - Math.abs(rib) * 2)
  }
  paint(pen, null, shade(shell, 0.26), 1.6)
  pen.beginPath()
  pen.moveTo(-70, -22)
  pen.quadraticCurveTo(-40, -12, -8, -12)
  paint(pen, null, 'rgba(255,255,255,0.4)', 3)
}

/** Coral standing tall on a rock, its tips aglow, with anemones at its foot. */
const paintCoralLamp: Painter = (pen) => {
  paintGlow(pen, 4, -176, 160, 0.2, AQUA)
  const tips: Point[] = []
  pen.beginPath()
  const grow = (fromX: number, fromY: number, turn: number, long: number, depth: number) => {
    const toX = fromX + Math.sin(turn) * long
    const toY = fromY - Math.cos(turn) * long
    pen.moveTo(fromX, fromY)
    pen.quadraticCurveTo(fromX, fromY - long * 0.6, toX, toY)
    if (depth === 0) {
      tips.push([toX, toY])
      return
    }
    for (const fork of [-1, 1]) grow(toX, toY, turn * 0.6 + fork * (0.34 + depth * 0.07) + (depth % 2 === 0 ? 0.08 : -0.06), long * (fork === 1 ? 0.76 : 0.66), depth - 1)
  }
  grow(0, -26, 0.04, 78, 4)
  paintBars(pen, CORAL, 10, outline(CORAL))
  pen.beginPath()
  pen.moveTo(-4, -34)
  pen.lineTo(-4, -96)
  paint(pen, null, tint(CORAL, 0.4), 3)
  tips.forEach(([tipX, tipY], tip) => {
    if (tip % 3 !== 1) paintPod(pen, tipX, tipY - 3, 8, GLOWS[tip % 2] as string, 2.6)
  })
  pen.beginPath()
  traceSmooth(pen, [[-46, 2], [-36, -24], [-6, -36], [30, -28], [46, 2]])
  paint(pen, ROCK, outline(ROCK), LINE)
  ellipse(pen, -12, -24, 16, 5, -0.2)
  paint(pen, ROCK_LIT)
  // An anemone or two.
  for (const [rootX, colour] of [[-34, '#c9a3f0'], [34, '#ffb3cf']] as const) {
    pen.beginPath()
    for (let arm = 0; arm < 5; arm += 1) {
      const lean = (arm - 2) * 0.34
      pen.moveTo(rootX + (arm - 2) * 3, -2)
      pen.quadraticCurveTo(rootX + lean * 10, -18, rootX + Math.sin(lean) * 26, -4 - Math.cos(lean) * 26)
    }
    paintBars(pen, colour, 4.4, outline(colour))
  }
}

/** The club's lost teapot, half buried, with a starfish for company. */
const paintLostTeapot: Painter = (pen) => {
  for (const [bladeX, tall, lean] of [[-58, 54, -0.3], [-46, 72, 0.05], [58, 46, 0.3]] as const) {
    pen.beginPath()
    pen.moveTo(bladeX - 4, 0)
    pen.quadraticCurveTo(bladeX + lean * 20, -tall * 0.6, bladeX + lean * 46, -tall)
    pen.quadraticCurveTo(bladeX + 7 + lean * 20, -tall * 0.5, bladeX + 4, 0)
    paint(pen, KELP, outline(KELP), 1.5)
  }
  pen.save()
  pen.translate(-4, -30)
  pen.rotate(-0.22)
  // Spout, handle, body.
  pen.beginPath()
  traceSmooth(pen, [[30, -4], [52, -20], [58, -46], [70, -44], [66, -14], [40, 12]])
  paint(pen, CHINA, outline(CHINA), LINE)
  ellipse(pen, -38, -4, 18, 20)
  paint(pen, null, outline(CHINA), 10)
  paint(pen, null, CHINA, 5.6)
  ellipse(pen, 0, 0, 42, 37)
  paint(pen, CHINA, outline(CHINA), LINE)
  pen.save()
  ellipse(pen, 0, 0, 42, 37)
  pen.clip()
  pen.fillStyle = '#5f97bd'
  pen.fillRect(-44, -12, 88, 11)
  pen.restore()
  ellipse(pen, 0, -35, 17, 5)
  paint(pen, shade(CHINA, 0.5), outline(CHINA), 1.6)
  ellipse(pen, -16, -14, 6, 12, 0.5)
  paint(pen, 'rgba(255,255,255,0.6)')
  pen.restore()
  // The sand it has settled into, its lid, and a starfish.
  pen.beginPath()
  traceSmooth(pen, [[-84, 8], [-58, -10], [-20, -14], [20, -8], [52, -12], [84, 8]])
  paint(pen, shade(SAND, 0.06), shade(SAND, 0.4), 1.6)
  ellipse(pen, 52, -12, 16, 6, 0.1)
  paint(pen, CHINA, outline(CHINA), LINE)
  ellipse(pen, 52, -18, 5, 4.4)
  paint(pen, '#d9604c', outline('#d9604c'), 1.5)
  paintStar(pen, -44, -6, 15, 0.3, CORAL)
}
/** Where bubbles leave the teapot's spout. */
const SPOUT = { x: 56, y: -86 }

function paintStar(pen: CanvasRenderingContext2D, starX: number, starY: number, big: number, turn: number, colour: string) {
  pen.beginPath()
  for (let point = 0; point < 10; point += 1) {
    const spin = turn + (point / 10) * TAU
    const far = point % 2 === 0 ? big : big * 0.46
    pen.lineTo(starX + Math.sin(spin) * far, starY - Math.cos(spin) * far * 0.62)
  }
  pen.closePath()
  paint(pen, colour, outline(colour), Math.max(big * 0.12, 1.2))
  ellipse(pen, starX, starY, big * 0.14, big * 0.1)
  paint(pen, tint(colour, 0.5))
}

/** A bubble with a bright edge. */
function paintBubble(pen: CanvasRenderingContext2D, bubbleX: number, bubbleY: number, big: number, strength: number) {
  ellipse(pen, bubbleX, bubbleY, big, big)
  paint(pen, `rgba(214,250,255,${(strength * 0.22).toFixed(3)})`, `rgba(236,255,255,${(strength * 0.8).toFixed(3)})`, Math.max(big * 0.2, 1))
  ellipse(pen, bubbleX - big * 0.34, bubbleY - big * 0.34, big * 0.22, big * 0.22)
  paint(pen, `rgba(255,255,255,${(strength * 0.9).toFixed(3)})`)
}

/** Bubbles climbing from (0, 0) to `rise` above it, wobbling as they go. Asked for calm, they hang where they are. */
function paintBubbles(pen: CanvasRenderingContext2D, rise: number, count: number, time: number, isCalm: boolean, seed: number, big = 1) {
  for (let bubble = 0; bubble < count; bubble += 1) {
    const risen = isCalm ? (bubble + 0.5) / count : (time * (0.1 + (bubble % 3) * 0.018) + bubble / count + seed) % 1
    paintBubble(pen, Math.sin(risen * 9 + bubble * 2 + seed) * (5 + risen * 12) * big, -risen * rise, (2.4 + ((bubble * 7) % 4) + risen * 2) * big, Math.min(risen * 8, 1) * (1 - risen) ** 0.6)
  }
}

const PROPS: readonly RoomProp[] = [
  { name: 'clam', painter: paintClam, x: 0.215, y: 0.48, radius: 0.09, box: { left: -116, top: -172, width: 232, height: 190 }, shadow: 96 },
  { name: 'coral', painter: paintCoralLamp, x: 0.94, y: 0.43, radius: 0.045, box: { left: -160, top: -340, width: 320, height: 354 }, shadow: 46 },
  {
    name: 'teapot', painter: paintLostTeapot, x: 0.71, y: 0.85, radius: 0.065, box: { left: -90, top: -108, width: 180, height: 124 }, shadow: 0,
    life(pen, time, isCalm) {
      pen.save()
      pen.translate(SPOUT.x, SPOUT.y)
      paintBubbles(pen, 120, 4, time, isCalm, 0.3)
      pen.restore()
    },
  },
]

/** Something against the cave wall: what it is and how far across (0 to 1). */
interface Fitting { painter: Painter; across: number }
interface Vine { across: number; drop: number; colour: string }
interface Plan extends RoomLayout { fittings: Fitting[]; vines: Vine[]; vents: number[]; lightX: number }

function layoutOf(width: number, height: number): Plan {
  const base = baseLayout(width, height)
  const span = width / base.room
  if (span >= 1250) {
    return {
      ...base, lightX: 0.4, vents: [0.14, 0.61, 0.88],
      fittings: [
        { painter: paintLanternKelp(2), across: 0.045 }, { painter: paintAnchor, across: 0.16 }, { painter: paintSeaFan('#f06f9a', 4), across: 0.27 }, { painter: paintSponges, across: 0.355 },
        { painter: paintShellSeat, across: 0.5 }, { painter: paintSeaFan('#b58be0', 9), across: 0.635 }, { painter: paintSunkBoat, across: 0.76 }, { painter: paintLanternKelp(5), across: 0.9 },
      ],
      vines: [{ across: 0.225, drop: 96, colour: GLOWS[0] }, { across: 0.615, drop: 70, colour: GLOWS[1] }, { across: 0.835, drop: 112, colour: GLOWS[0] }],
    }
  }
  if (span >= 690) {
    return {
      ...base, lightX: 0.42, vents: [0.2, 0.9],
      fittings: [
        { painter: paintLanternKelp(2), across: 0.06 }, { painter: paintSeaFan('#f06f9a', 4), across: 0.2 }, { painter: paintShellSeat, across: 0.47 },
        { painter: paintSunkBoat, across: 0.79 }, { painter: paintLanternKelp(5), across: 0.95 },
      ],
      vines: [{ across: 0.27, drop: 84, colour: GLOWS[0] }, { across: 0.7, drop: 60, colour: GLOWS[1] }],
    }
  }
  return {
    ...base, lightX: 0.45, vents: [0.2],
    fittings: [{ painter: paintLanternKelp(2), across: 0.08 }, { painter: paintShellSeat, across: 0.5 }, { painter: paintSeaFan('#f06f9a', 4), across: 0.86 }, { painter: paintSponges, across: 0.95 }],
    vines: [{ across: 0.24, drop: 70, colour: GLOWS[0] }, { across: 0.77, drop: 92, colour: GLOWS[1] }],
  }
}

/** A shaft of light from the gap in the roof: `beam` counts across the fan of them. */
function traceShaft(pen: CanvasRenderingContext2D, { width, height, room, lightX }: Plan, beam: number, lean: number) {
  const spread = beam - 1.5
  const top = lightX * width + spread * 44 * room
  const foot = top + (spread * 150 + 90 + lean) * room + height * 0.1
  pen.beginPath()
  tracePolygon(pen, [[top - 15 * room, 0], [top + 15 * room, 0], [foot + (62 + beam * 10) * room, height * 0.94], [foot - (62 + beam * 10) * room, height * 0.94]])
}

/** The net of light that ripples make on the sand, painted once and then slid about. `margin` is spare net at each side. */
function paintCaustics(pen: CanvasRenderingContext2D, wide: number, deep: number, room: number, margin: number) {
  const random = createRandom(88)
  const rows = Math.max(Math.round(deep / (58 * room)), 4)
  // Knots of the net, row by row: closer together further off, and never quite in line.
  const knots: Point[][] = []
  for (let row = 0; row <= rows; row += 1) {
    const depth = row / rows
    const cell = (86 + depth * 90) * room
    const knotY = depth ** 1.25 * deep
    const line: Point[] = []
    for (let knotX = -margin - cell * (row % 2 === 0 ? 0.5 : 1); knotX < wide + margin + cell; knotX += cell) {
      line.push([knotX + (random() - 0.5) * cell * 0.5, knotY + (random() - 0.5) * (deep / rows) * 0.6])
    }
    knots.push(line)
  }
  pen.beginPath()
  knots.forEach((line, row) => {
    line.forEach(([knotX, knotY], knot) => {
      const next = line[knot + 1]
      if (next) {
        pen.moveTo(knotX, knotY)
        pen.quadraticCurveTo((knotX + next[0]) / 2, (knotY + next[1]) / 2 + (random() - 0.5) * 16 * room, next[0], next[1])
      }
      // Every other knot is tied to the row below.
      const below = knots[row + 1]?.[knot + (row % 2)]
      if (below && knot % 2 === 0) {
        pen.moveTo(knotX, knotY)
        pen.quadraticCurveTo(knotX + (random() - 0.5) * 20 * room, (knotY + below[1]) / 2, below[0], below[1])
      }
    })
  })
  paint(pen, null, 'rgba(250,255,226,0.55)', 4 * room + 1)
}

function paintSand(pen: CanvasRenderingContext2D, { width, height, wallY, room, floor, lightX }: Plan, random: Random) {
  const sand = pen.createLinearGradient(0, wallY, 0, height)
  sand.addColorStop(0, '#a9c4b0')
  sand.addColorStop(0.3, SAND)
  sand.addColorStop(1, '#c3c79c')
  pen.fillStyle = sand
  pen.fillRect(0, wallY, width, height - wallY)
  // Where the light from the roof lands.
  pen.save()
  pen.translate((lightX + 0.1) * width, lerp(wallY, height, 0.5))
  pen.scale(1, 0.5)
  paintGlow(pen, 0, 0, width * 0.5, 0.4, '255,252,222')
  pen.restore()
  // Ripples in the sand, closer together further off.
  const rows = Math.max(Math.round((height - wallY) / (26 * room)), 8)
  pen.beginPath()
  for (let row = 1; row < rows; row += 1) {
    const depth = (row / rows) ** 1.4
    const rowY = lerp(wallY, height, depth)
    let markX = random() * 120 * room
    while (markX < width) {
      const long = (60 + random() * 120) * room * (0.6 + depth * 0.6)
      pen.moveTo(markX, rowY)
      pen.bezierCurveTo(markX + long * 0.3, rowY - (3 + depth * 4) * room, markX + long * 0.7, rowY + (3 + depth * 4) * room, markX + long, rowY)
      markX += long + (140 + random() * 260) * room
    }
  }
  paint(pen, null, 'rgba(128,128,96,0.4)', 1.6)
  // Pebbles, shells and a starfish or two.
  const bits = Math.round((width * (height - wallY)) / (15000 * room * room + 4000))
  for (let bit = 0; bit < bits; bit += 1) {
    const depth = 0.04 + random() * 0.94
    const bitX = random() * width
    const bitY = lerp(wallY, height, depth)
    const big = (5 + random() * 5) * room * (0.6 + depth * 0.6)
    const kind = random()
    if (kind < 0.45) {
      ellipse(pen, bitX, bitY, big, big * 0.56, random() - 0.5)
      paint(pen, random() < 0.5 ? '#a9b4c6' : '#c9b8a4', 'rgba(90,84,110,0.6)', 1.2)
    } else if (kind < 0.8) {
      // A little fan shell.
      const colour = random() < 0.5 ? '#f6c9c0' : '#fff3df'
      pen.beginPath()
      pen.moveTo(bitX, bitY + big * 0.5)
      pen.arc(bitX, bitY + big * 0.2, big * 1.1, Math.PI * 1.12, Math.PI * 1.88)
      pen.closePath()
      paint(pen, colour, outline(colour), 1.2)
      pen.beginPath()
      for (const rib of [-0.4, 0, 0.4]) {
        pen.moveTo(bitX, bitY + big * 0.4)
        pen.lineTo(bitX + Math.sin(rib) * big, bitY + big * 0.2 - Math.cos(rib) * big)
      }
      paint(pen, null, shade(colour, 0.24), 1)
    } else if (kind < 0.9) {
      paintStar(pen, bitX, bitY, big * 1.7, random() * TAU, random() < 0.5 ? CORAL : '#f2a04a')
    } else {
      // A tuft of sea grass.
      pen.beginPath()
      for (const lean of [-0.5, 0, 0.5]) {
        pen.moveTo(bitX, bitY)
        pen.quadraticCurveTo(bitX + lean * big, bitY - big * 1.4, bitX + lean * big * 2.6, bitY - big * 2.4)
      }
      paint(pen, null, KELP, Math.max(2 * room, 1.2))
    }
  }
  // Somebody has laid out shells and pebbles in a spiral.
  const whorl = onFloor(floor, 0.02, 0.53)
  const [whorlWide, whorlDeep] = [floor.nearHalf * 0.36, (floor.nearY - floor.farY) * 0.24]
  for (let laid = 0; laid < 44; laid += 1) {
    const turn = laid * 0.3 + Math.sqrt(laid) * 0.5
    const far = 0.14 + (laid / 43) * 0.86
    const laidX = whorl.x + Math.cos(turn) * far * whorlWide
    const laidY = whorl.y + Math.sin(turn) * far * whorlDeep
    const big = (3.4 + laid * 0.1) * room
    const colour = WHORL[laid % WHORL.length] as string
    if (laid % 4 === 2) {
      ellipse(pen, laidX, laidY, big * 1.1, big * 0.66, turn)
      paint(pen, colour, 'rgba(90,84,110,0.6)', 1.2)
    } else {
      pen.beginPath()
      pen.moveTo(laidX, laidY + big * 0.6)
      pen.arc(laidX, laidY + big * 0.3, big * 1.2, Math.PI * 1.12, Math.PI * 1.88)
      pen.closePath()
      paint(pen, colour, outline(colour), 1.2)
    }
  }
  paintStar(pen, whorl.x, whorl.y, 13 * room, 0.2, CORAL)
  const dim = pen.createLinearGradient(0, wallY, 0, height)
  dim.addColorStop(0, 'rgba(24,44,104,0.55)')
  dim.addColorStop(0.24, 'rgba(24,44,104,0.06)')
  dim.addColorStop(1, 'rgba(24,44,104,0.24)')
  pen.fillStyle = dim
  pen.fillRect(0, wallY, width, height - wallY)
}

/** How far the roof hangs down at `along` (in room pixels across), drawn back to nothing where the light gets in. */
function roofDrop(along: number, gap: number, shift: number) {
  const open = smoothStep(70, 190, Math.abs(along - gap))
  const hang = 24 + Math.abs(Math.sin(along / 67 + shift)) ** 2.4 * 46 + Math.abs(Math.sin(along / 29 + shift * 2)) ** 3 * 22 + Math.sin(along / 140 + shift) * 8
  return hang * open - 8 * (1 - open)
}
/** How far a side of the cave reaches in at `down` (0 at the roof, 1 at the sand), in room pixels. */
const wallReach = (down: number, shift: number) => 58 + Math.sin(down * 5.2 + shift) * 20 + Math.sin(down * 12 + shift * 3) * 8 + down ** 3 * 64 + (1 - down) ** 4 * 50

function paintCave(pen: CanvasRenderingContext2D, plan: Plan, random: Random) {
  const { width, wallY, room, lightX, vents } = plan
  // Open water beyond the cave, brightest under the gap in the roof.
  const water = pen.createLinearGradient(0, 0, 0, wallY)
  water.addColorStop(0, '#3fb2bf')
  water.addColorStop(0.45, '#2a8fac')
  water.addColorStop(1, '#1a5788')
  pen.fillStyle = water
  pen.fillRect(0, 0, width, wallY)
  paintGlow(pen, lightX * width, 0, wallY * 1.25, 0.62, '206,255,238')
  // Stacks of rock and ribbons of weed far off, pale with distance.
  for (const [colour, low, high, footY] of [['#2c8ea8', 150, 300, 0], ['#237a9d', 90, 210, 0]] as const) {
    let stackX = -random() * 60 * room
    while (stackX < width) {
      const wide = (46 + random() * 70) * room
      const tall = (low + random() * (high - low)) * room
      pen.beginPath()
      pen.roundRect(stackX, wallY - tall, wide, tall + footY + 4, [wide * 0.5, wide * 0.42, 0, 0])
      paint(pen, colour)
      stackX += wide * (0.7 + random() * 1.5)
    }
    if (colour !== '#2c8ea8') continue
    for (let frond = 0; frond < Math.round(width / (170 * room)); frond += 1) {
      const rootX = random() * width
      const tall = (190 + random() * 120) * room
      pen.beginPath()
      for (let step = 0; step <= 10; step += 1) pen.lineTo(rootX + Math.sin(step * 0.9 + frond) * 9 * room, wallY - 60 * room - (step / 10) * tall)
      paint(pen, null, '#27849f', 7 * room)
    }
  }
  // The back of the cave: a shelf of rock, lit along its top.
  const shelf = (baseY: number, tall: number, ripple: number, shift: number, colour: string, lit: string) => {
    paintRidge(pen, width, baseY, tall, ripple, shift, colour, wallY)
    pen.beginPath()
    for (let step = 0; step <= 64; step += 1) {
      const along = step / 64
      const bump = Math.sin(along * ripple * 5 + shift) * 0.5 + Math.sin(along * ripple * 11 + shift * 2) * 0.25 + 0.75
      pen.lineTo(along * width, baseY - tall * (0.2 + bump * 0.53) + 2 * room)
    }
    paint(pen, null, lit, 3 * room)
  }
  shelf(wallY - 74 * room, 64 * room, 1.5, random() * 9, ROCK, ROCK_LIT)
  shelf(wallY - 22 * room, 50 * room, 2.6, random() * 9, shade(ROCK, 0.16), tint(ROCK, 0.14))
  // The sides of the cave and its roof, hung with stone: a paler layer behind a darker one.
  const span = width / room
  const tall = wallY / room
  pen.save()
  pen.scale(room, room)
  for (const [colour, lit, grow, shift] of [[ROCK, ROCK_LIT, 1.5, 1.3], [ROCK_DEEP, tint(ROCK_DEEP, 0.2), 1, 4.1]] as const) {
    for (const side of [-1, 1]) {
      pen.beginPath()
      pen.moveTo(side === -1 ? -10 : span + 10, -10)
      for (let step = 0; step <= 40; step += 1) {
        const reach = wallReach(step / 40, shift + side) * grow
        pen.lineTo(side === -1 ? reach : span - reach, (step / 40) * (tall + 6))
      }
      pen.lineTo(side === -1 ? -10 : span + 10, tall + 6)
      pen.closePath()
      paint(pen, colour, lit, 2.2)
    }
    pen.beginPath()
    pen.moveTo(-10, -10)
    for (let along = -10; along <= span + 10; along += 5) pen.lineTo(along, roofDrop(along, lightX * span, shift) * grow)
    pen.lineTo(span + 10, -10)
    pen.closePath()
    paint(pen, colour, lit, 2.2)
  }
  pen.restore()
  // Specks of glowing moss on the rock.
  for (let speck = 0; speck < Math.round(width / (36 * room)); speck += 1) {
    const speckX = random() * width
    const speckY = wallY - random() * 96 * room
    const colour = GLOWS[speck % GLOWS.length] as string
    paintGlow(pen, speckX, speckY, 10 * room, 0.4, AQUA)
    ellipse(pen, speckX, speckY, 2.2 * room, 2.2 * room)
    paint(pen, colour)
  }
  // Cracks in the shelf that bubbles rise from.
  for (const across of vents) {
    ellipse(pen, across * width, wallY - 44 * room, 15 * room, 5 * room)
    paint(pen, ROCK_DEEP, tint(ROCK, 0.14), 1.6)
  }
}

function paintRoom(pen: CanvasRenderingContext2D, plan: Plan) {
  const { width, height, wallY, room, floor, fittings, vines } = plan
  const random = createRandom(29)
  paintCave(pen, plan, random)
  paintSand(pen, plan, random)
  // Light falls through the gap in the roof.
  for (let beam = 0; beam < 4; beam += 1) {
    const shaft = pen.createLinearGradient(0, 0, 0, height * 0.94)
    shaft.addColorStop(0, 'rgba(214,255,240,0.2)')
    shaft.addColorStop(0.7, 'rgba(214,255,240,0.07)')
    shaft.addColorStop(1, 'rgba(214,255,240,0)')
    traceShaft(pen, plan, beam, 0)
    paint(pen, shaft)
  }
  for (const { painter, across } of fittings) {
    pen.save()
    pen.translate(across * width, wallY + 5 * room)
    ellipse(pen, 0, 0, 76 * room, 7 * room)
    paint(pen, 'rgba(20,36,96,0.3)')
    pen.scale(room, room)
    painter(pen)
    pen.restore()
  }
  for (const { across, drop, colour } of vines) {
    pen.save()
    pen.translate(across * width, 16 * room)
    pen.scale(room, room)
    paintGlowVine(drop, colour)(pen)
    pen.restore()
    // Each big pod throws a pool of light on the sand.
    pen.save()
    pen.translate(across * width, lerp(floor.farY, floor.nearY, 0.28))
    pen.scale(1, 0.34)
    paintGlow(pen, 0, 0, 230 * room, 0.26, AQUA)
    pen.restore()
  }
  paintCorners(pen, width, height, '10,20,70', 0.55)
}

/** Small fish that cross the back of the cave together: how far behind the leader, and how far above or below. */
const SHOAL = [[0, 0], [-26, -12], [-30, 12], [-58, -4], [-64, 20], [-90, 8]] as const

function stirRoom(pen: CanvasRenderingContext2D, plan: Plan, time: number, isCalm: boolean, stamps: Stamps) {
  const { width, height, wallY, room, vines, vents } = plan
  const scale = pixelScale(pen)
  // Ripples of light slide over the sand: one net of them, laid down twice and moved against itself.
  const deep = height - wallY
  const margin = 40 * room
  const net = stamps.get(`grotto|net|${Math.round(width)}x${Math.round(deep)}@${scale.toFixed(2)}`, { left: -margin, top: 0, width: width + margin * 2, height: deep }, scale * 0.5, (stampPen) => paintCaustics(stampPen, width, deep, room, margin))
  pen.save()
  pen.beginPath()
  pen.rect(0, wallY, width, deep)
  pen.clip()
  const slide = isCalm ? 0 : time
  for (const turn of [0, 1]) {
    pen.globalAlpha = isCalm ? 0.24 : 0.24 + Math.sin(slide * 0.5 + turn * 2.6) * 0.09
    pen.save()
    pen.translate((turn === 0 ? 1 : -1) * (Math.sin(slide * 0.17 + turn) * 26 * room) + (turn === 1 ? width : 0), wallY + Math.cos(slide * 0.13 + turn * 2) * 5 * room)
    if (turn === 1) pen.scale(-1, 1)
    drawStamp(pen, net)
    pen.restore()
  }
  pen.restore()
  pen.globalAlpha = 1

  // A shoal crosses the back of the cave and comes round again.
  const lap = width + 300 * room
  const swum = ((isCalm ? 0.42 : (time * 0.022) % 1) * lap) - 150 * room
  for (const [behind, above] of SHOAL) {
    const fishX = swum + behind * room
    const fishY = 150 * room + (above + (isCalm ? 0 : Math.sin(time * 0.8 + behind) * 5)) * room
    pen.beginPath()
    pen.ellipse(fishX, fishY, 11 * room, 5 * room, 0, 0, TAU)
    tracePolygon(pen, [[fishX - 9 * room, fishY], [fishX - 19 * room, fishY - 6 * room], [fishX - 19 * room, fishY + 6 * room]])
    paint(pen, 'rgba(24,84,120,0.75)')
  }
  // The pods on the vines breathe, and bubbles climb from cracks in the rock.
  for (const { across, drop } of vines) {
    if (isCalm) break
    pen.globalAlpha = 0.5 + Math.sin(time * 1.1 + across * 40) * 0.5
    paintGlow(pen, across * width, (32 + drop) * room, 110 * room, 0.2, AQUA)
  }
  pen.globalAlpha = 1
  vents.forEach((across, vent) => {
    pen.save()
    pen.translate(across * width, wallY - 46 * room)
    pen.scale(room, room)
    paintBubbles(pen, (wallY / room) * 0.9, 7, time, isCalm, vent * 0.37)
    pen.restore()
  })
}

/** The shafts of light sway a little over everything, and a few specks drift in the water. */
function veilRoom(pen: CanvasRenderingContext2D, plan: Plan, time: number, isCalm: boolean) {
  const { width, height, room } = plan
  for (let beam = 0; beam < 4; beam += 1) {
    const strength = isCalm ? 0.05 : 0.05 + Math.sin(time * 0.4 + beam * 1.7) * 0.025
    const shaft = pen.createLinearGradient(0, 0, 0, height * 0.94)
    shaft.addColorStop(0, `rgba(214,255,240,${(strength * 1.6).toFixed(3)})`)
    shaft.addColorStop(0.75, `rgba(214,255,240,${(strength * 0.6).toFixed(3)})`)
    shaft.addColorStop(1, 'rgba(214,255,240,0)')
    traceShaft(pen, plan, beam, isCalm ? 0 : Math.sin(time * 0.23 + beam) * 16)
    paint(pen, shaft)
  }
  const drift = isCalm ? 0 : time
  const big = Math.max(room, 0.6)
  for (let speck = 0; speck < 16; speck += 1) {
    const speckX = ((speck * 0.618 + Math.sin(drift * 0.11 + speck) * 0.02 + 1) % 1) * width
    const speckY = ((speck * 0.377 - drift * (0.004 + (speck % 4) * 0.0015) + 100) % 1) * height
    ellipse(pen, speckX, speckY, (1.1 + (speck % 3) * 0.6) * big, (1.1 + (speck % 3) * 0.6) * big)
    paint(pen, `rgba(226,255,246,${(0.3 + Math.sin(drift * 0.5 + speck * 2) * 0.16).toFixed(3)})`)
  }
}

export const grotto: Room<Plan> = { props: PROPS, shadow: 'rgba(20,36,96,0.28)', layoutOf, paint: paintRoom, stir: stirRoom, veil: veilRoom }
