import { createRandom, type Random } from '../game/random.ts'
import { paintReeds, paintShore, paintSky, paintWater } from './scenery.ts'
import { INK, TAU, alpha, ellipse, paint, shade, tint, traceSmooth } from './shared.ts'

/**
 * The clubhouse's odd, homely furniture. Each piece is painted around (0, 0), the middle of where it
 * meets the floor, with y pointing down, in "room pixels" that the scene scales to fit.
 */
export type Painter = (pen: CanvasRenderingContext2D) => void

const WOOD = '#8a5a3c'
const BRASS = '#d1a045'
const CREAM = '#f3e4c9'
const LINE = 2.2
const outline = (colour: string) => shade(colour, 0.55)

/** A warm halo. Painted with ordinary see-through colour, so it never burns out to white. */
export function paintGlow(pen: CanvasRenderingContext2D, glowX: number, glowY: number, radius: number, strength = 0.5, colour = '255,205,120') {
  const glow = pen.createRadialGradient(glowX, glowY, radius * 0.08, glowX, glowY, radius)
  glow.addColorStop(0, `rgba(${colour},${strength})`)
  glow.addColorStop(1, `rgba(${colour},0)`)
  pen.fillStyle = glow
  pen.fillRect(glowX - radius, glowY - radius, radius * 2, radius * 2)
}

/** The pond at dusk, as seen through a window `wide` by `tall` whose top left corner is at (0, 0). */
function paintPondView(pen: CanvasRenderingContext2D, wide: number, tall: number, random: Random, moonX: number | null) {
  const horizon = tall * 0.62
  paintSky(pen, wide, horizon, random, moonX)
  paintShore(pen, wide, horizon, tall * 0.09, random)
  paintWater(pen, wide, horizon, tall, random)
  paintReeds(pen, wide * 0.12, tall * 1.02, tall * 0.42, random, '#2c3050')
  paintReeds(pen, wide * 0.93, tall * 1.02, tall * 0.3, random, '#2c3050')
}

/** A tall arched window with tied-back curtains and something on the sill. */
export function paintArchWindow(seed: number): Painter {
  return (pen) => {
    const random = createRandom(seed)
    const arch = (grow: number) => {
      pen.beginPath()
      pen.moveTo(-75 - grow, -118 + grow)
      pen.lineTo(-75 - grow, -240)
      pen.arc(0, -240, 75 + grow, Math.PI, 0)
      pen.lineTo(75 + grow, -118 + grow)
      pen.closePath()
    }
    arch(9)
    paint(pen, WOOD, outline(WOOD), LINE)
    pen.save()
    arch(0)
    pen.clip()
    pen.translate(-75, -315)
    paintPondView(pen, 150, 197, random, seed % 2 === 0 ? 0.68 : null)
    pen.restore()
    arch(0)
    paint(pen, null, outline(WOOD), LINE)
    // Glazing bars.
    pen.beginPath()
    pen.moveTo(0, -315)
    pen.lineTo(0, -118)
    pen.moveTo(-75, -222)
    pen.lineTo(75, -222)
    paint(pen, null, outline(WOOD), 8)
    paint(pen, null, WOOD, 4.5)
    // Curtains, tied back.
    const cloth = seed % 2 === 0 ? '#d9a441' : '#c9647e'
    for (const side of [-1, 1]) {
      pen.beginPath()
      pen.moveTo(side * 12, -326)
      pen.quadraticCurveTo(side * 50, -290, side * 80, -205)
      pen.quadraticCurveTo(side * 70, -160, side * 86, -122)
      pen.lineTo(side * 98, -122)
      pen.quadraticCurveTo(side * 90, -250, side * 96, -326)
      pen.closePath()
      paint(pen, cloth, outline(cloth), LINE)
      pen.beginPath()
      pen.moveTo(side * 76, -206)
      pen.lineTo(side * 96, -200)
      paint(pen, null, CREAM, 5)
    }
    pen.beginPath()
    pen.roundRect(-104, -338, 208, 14, 7)
    paint(pen, shade(WOOD, 0.25), outline(WOOD), LINE)
    pen.beginPath()
    pen.roundRect(-96, -120, 192, 15, 5)
    paint(pen, tint(WOOD, 0.2), outline(WOOD), LINE)
    if (seed % 2 === 0) {
      // A pot of reeds.
      paintReeds(pen, 44, -134, 46, random, '#5e9f5c')
      pen.beginPath()
      pen.roundRect(30, -140, 28, 21, 5)
      paint(pen, '#d9604c', outline('#d9604c'), LINE)
    } else {
      // A cup and saucer, steaming gently.
      ellipse(pen, -40, -121, 20, 4)
      paint(pen, CREAM, outline(CREAM), LINE * 0.8)
      pen.beginPath()
      pen.roundRect(-52, -140, 24, 18, [2, 2, 10, 10])
      paint(pen, '#5f97bd', outline('#5f97bd'), LINE)
    }
  }
}

/** A round porthole with a riveted brass rim. */
export const paintPorthole: Painter = (pen) => {
  ellipse(pen, 0, -228, 103, 103)
  paint(pen, BRASS, outline(BRASS), LINE)
  pen.save()
  ellipse(pen, 0, -228, 84, 84)
  pen.clip()
  pen.translate(-84, -312)
  paintPondView(pen, 168, 168, createRandom(31), 0.3)
  pen.restore()
  ellipse(pen, 0, -228, 84, 84)
  paint(pen, null, outline(BRASS), LINE)
  for (let rivet = 0; rivet < 12; rivet += 1) {
    ellipse(pen, Math.cos((rivet / 12) * TAU) * 93.5, -228 + Math.sin((rivet / 12) * TAU) * 93.5, 3.6, 3.6)
    paint(pen, tint(BRASS, 0.4), outline(BRASS), 1)
  }
  pen.beginPath()
  pen.arc(0, -228, 76, Math.PI * 1.1, Math.PI * 1.45)
  paint(pen, null, 'rgba(255,255,255,0.35)', 6)
}

/** A pot-bellied stove with a crooked flue and a kettle on top. The flue runs up out of sight. */
export const paintStove: Painter = (pen) => {
  const iron = '#453a5c'
  // The flue, with a kink in it.
  pen.beginPath()
  pen.moveTo(8, -150)
  pen.lineTo(8, -235)
  pen.lineTo(-22, -265)
  pen.lineTo(-22, -520)
  paint(pen, null, outline(iron), 30)
  paint(pen, null, iron, 25.5)
  pen.beginPath()
  pen.moveTo(1, -150)
  pen.lineTo(1, -233)
  pen.lineTo(-29, -263)
  pen.lineTo(-29, -520)
  paint(pen, null, 'rgba(255,255,255,0.13)', 5)
  for (const [bandX, bandY] of [[8, -200], [-22, -300], [-22, -400]] as const) {
    pen.beginPath()
    pen.roundRect(bandX - 17, bandY, 34, 9, 3)
    paint(pen, shade(iron, 0.25), outline(iron), LINE)
  }
  for (const side of [-1, 1]) {
    pen.beginPath()
    pen.moveTo(side * 30, -22)
    pen.quadraticCurveTo(side * 50, -10, side * 46, 6)
    paint(pen, null, outline(iron), 12)
    paint(pen, null, iron, 8)
  }
  paintGlow(pen, 0, -70, 150, 0.4, '255,150,80')
  pen.beginPath()
  traceSmooth(pen, [[0, -150], [44, -140], [62, -92], [56, -40], [34, -14], [-34, -14], [-56, -40], [-62, -92], [-44, -140]])
  paint(pen, iron, outline(iron), LINE)
  ellipse(pen, -32, -106, 9, 24, 0.35)
  paint(pen, 'rgba(255,255,255,0.14)')
  // The door, with the fire showing through its grille.
  pen.beginPath()
  pen.roundRect(-30, -104, 60, 58, 14)
  paint(pen, shade(iron, 0.3), outline(iron), LINE)
  pen.save()
  pen.beginPath()
  pen.roundRect(-22, -96, 44, 42, 9)
  pen.clip()
  const fire = pen.createLinearGradient(0, -96, 0, -54)
  fire.addColorStop(0, '#f26a3d')
  fire.addColorStop(1, '#ffe08a')
  pen.fillStyle = fire
  pen.fillRect(-30, -100, 60, 50)
  pen.beginPath()
  for (let bar = -1; bar <= 1; bar += 1) {
    pen.moveTo(bar * 11, -100)
    pen.lineTo(bar * 11, -50)
  }
  paint(pen, null, shade(iron, 0.3), 4)
  pen.restore()
  pen.beginPath()
  pen.roundRect(-52, -160, 104, 14, 6)
  paint(pen, shade(iron, 0.2), outline(iron), LINE)
  // The kettle.
  const enamel = '#3fa6a0'
  pen.beginPath()
  pen.arc(34, -190, 15, Math.PI, 0)
  paint(pen, null, outline(enamel), 5)
  pen.beginPath()
  traceSmooth(pen, [[52, -170], [62, -178], [68, -194], [74, -192], [70, -176], [58, -164]])
  paint(pen, enamel, outline(enamel), LINE)
  pen.beginPath()
  pen.roundRect(14, -188, 40, 28, [14, 14, 5, 5])
  paint(pen, enamel, outline(enamel), LINE)
  ellipse(pen, 34, -189, 5, 4)
  paint(pen, CREAM, outline(enamel), 1.5)
}
/** Where the kettle's steam and the stove's glow come from, for the scene to bring to life. */
export const STOVE = { spoutX: 72, spoutY: -198, fireY: -75 }

/** A grandfather clock that has settled at a slight lean. The pendulum is drawn by the scene. */
export const paintClock: Painter = (pen) => {
  const casing = '#7a4a45'
  pen.rotate(-0.035)
  for (const foot of [-26, 26]) {
    ellipse(pen, foot, 0, 9, 6)
    paint(pen, shade(casing, 0.3), outline(casing), LINE)
  }
  pen.beginPath()
  pen.roundRect(-33, -190, 66, 188, 6)
  paint(pen, casing, outline(casing), LINE)
  pen.beginPath()
  pen.roundRect(-20, -172, 40, 130, 18)
  paint(pen, shade(casing, 0.5), outline(casing), LINE)
  pen.beginPath()
  pen.roundRect(-43, -292, 86, 104, [38, 38, 6, 6])
  paint(pen, tint(casing, 0.12), outline(casing), LINE)
  // A lily pad for a face.
  pen.beginPath()
  pen.moveTo(0, -242)
  pen.arc(0, -242, 31, -Math.PI / 2 + 0.3, Math.PI * 1.5)
  pen.closePath()
  paint(pen, '#cfe8b0', '#4d8a57', 3)
  pen.beginPath()
  pen.moveTo(0, -242)
  pen.lineTo(-12, -252)
  pen.moveTo(0, -242)
  pen.lineTo(13, -262)
  paint(pen, null, INK, 3)
  for (let hour = 0; hour < 12; hour += 3) {
    ellipse(pen, Math.cos((hour / 12) * TAU) * 24, -242 + Math.sin((hour / 12) * TAU) * 24, 2.2, 2.2)
    paint(pen, '#4d8a57')
  }
  for (const curl of [-1, 1]) {
    pen.beginPath()
    pen.arc(curl * 15, -298, 13, curl === 1 ? Math.PI : 0, curl === 1 ? Math.PI * 2.4 : Math.PI * 0.6 - Math.PI * 2, curl === -1)
    paint(pen, null, outline(casing), 7)
    paint(pen, null, tint(casing, 0.12), 3.5)
  }
}
export const CLOCK = { pivotY: -168, long: 92, lean: -0.035 }

/** Half a rowing boat stood on end and fitted with shelves. */
export const paintBoatShelf: Painter = (pen) => {
  const hull = '#2f8f8f'
  const boat = (grow: number) => {
    pen.beginPath()
    pen.moveTo(-58 - grow, 0)
    pen.bezierCurveTo(-64 - grow, -190, -50 - grow, -270, 0, -322 - grow * 1.6)
    pen.bezierCurveTo(50 + grow, -270, 64 + grow, -190, 58 + grow, 0)
    pen.closePath()
  }
  boat(10)
  paint(pen, hull, outline(hull), LINE)
  pen.save()
  boat(10)
  pen.clip()
  pen.fillStyle = CREAM
  pen.fillRect(-80, -24, 160, 12)
  pen.restore()
  boat(0)
  paint(pen, shade(WOOD, 0.45), outline(hull), LINE)
  pen.save()
  boat(0)
  pen.clip()
  const random = createRandom(8)
  const spines = ['#d9604c', '#f4c24d', '#5f97bd', '#8d5bb5', '#77b85c', '#e36a94', CREAM]
  for (const shelfY of [-12, -92, -172, -246]) {
    // Books, some leaning, on each shelf.
    let bookX = -52
    while (bookX < 46 && shelfY > -240) {
      const thick = 8 + random() * 8
      const tall = 40 + random() * 22
      if (random() < 0.82) {
        pen.beginPath()
        pen.roundRect(bookX, shelfY - tall, thick, tall, 2)
        paint(pen, spines[Math.floor(random() * spines.length)] as string, 'rgba(42,27,61,0.5)', 1.2)
      }
      bookX += thick + 1
    }
    pen.beginPath()
    pen.roundRect(-70, shelfY, 140, 9, 2)
    paint(pen, tint(WOOD, 0.15), outline(WOOD), LINE * 0.8)
  }
  // A jar of fireflies on the top shelf.
  paintGlow(pen, 0, -272, 46, 0.6, '214,255,150')
  pen.beginPath()
  pen.roundRect(-12, -286, 24, 40, 8)
  paint(pen, 'rgba(214,255,190,0.45)', 'rgba(230,255,220,0.8)', 1.6)
  for (const [flyX, flyY] of [[-4, -262], [5, -274], [1, -254]] as const) {
    ellipse(pen, flyX, flyY, 2.2, 2.2)
    paint(pen, '#f2ffb0')
  }
  pen.restore()
  boat(0)
  paint(pen, null, outline(hull), LINE)
}

/** A claw-footed bath, one side cut low, filled with cushions: the club's best sofa. */
export const paintTubSofa: Painter = (pen) => {
  const tub = '#efe2cc'
  for (const foot of [-104, 104]) {
    pen.beginPath()
    traceSmooth(pen, [[foot - 13, -22], [foot + 13, -22], [foot + 9, -4], [foot + 15, 8], [foot - 15, 8], [foot - 9, -4]])
    paint(pen, BRASS, outline(BRASS), LINE)
  }
  // The tall back, cushions, then the low front.
  pen.beginPath()
  traceSmooth(pen, [[-142, -108], [-110, -128], [110, -128], [142, -108], [132, -30], [-132, -30]])
  paint(pen, shade(tub, 0.14), outline(tub), LINE)
  for (const [cushionX, colour, turn] of [[-74, '#c9647e', -0.12], [-8, '#e2b04a', 0.06], [62, '#5fa3a0', 0.14]] as const) {
    pen.save()
    pen.translate(cushionX, -84)
    pen.rotate(turn)
    pen.beginPath()
    pen.roundRect(-36, -30, 72, 60, 18)
    paint(pen, colour, outline(colour), LINE)
    ellipse(pen, 0, 0, 5, 5)
    paint(pen, shade(colour, 0.3))
    pen.restore()
  }
  pen.beginPath()
  traceSmooth(pen, [[-146, -112], [-128, -64], [128, -64], [146, -112], [152, -60], [124, -14], [-124, -14], [-152, -60]])
  paint(pen, tub, outline(tub), LINE)
  pen.beginPath()
  pen.moveTo(-118, -48)
  pen.quadraticCurveTo(0, -40, 118, -48)
  paint(pen, null, 'rgba(255,255,255,0.7)', 5)
  // A blanket thrown over one end.
  pen.beginPath()
  traceSmooth(pen, [[70, -70], [122, -72], [150, -100], [156, -52], [140, -18], [86, -22]])
  paint(pen, '#8d5bb5', outline('#8d5bb5'), LINE)
  pen.beginPath()
  for (let stripe = 0; stripe < 3; stripe += 1) {
    pen.moveTo(92 + stripe * 20, -66 - stripe * 4)
    pen.lineTo(100 + stripe * 18, -22)
  }
  paint(pen, null, '#f2c14e', 4)
}

/** A squashy armchair in patchwork. */
export const paintArmchair: Painter = (pen) => {
  const cloth = '#c66a55'
  for (const foot of [-44, 44]) {
    pen.beginPath()
    pen.roundRect(foot - 7, -8, 14, 14, 3)
    paint(pen, shade(WOOD, 0.3), outline(WOOD), LINE)
  }
  const back = () => {
    pen.beginPath()
    traceSmooth(pen, [[-50, -138], [0, -150], [50, -138], [62, -90], [56, -30], [-56, -30], [-62, -90]])
  }
  back()
  paint(pen, cloth, outline(cloth), LINE)
  pen.save()
  back()
  pen.clip()
  const patches = ['#e2b04a', '#5fa3a0', '#8d5bb5', '#f3d9b0', '#77b85c']
  const random = createRandom(21)
  for (let patch = 0; patch < 7; patch += 1) {
    pen.save()
    pen.translate(-46 + random() * 92, -140 + random() * 80)
    pen.rotate((random() - 0.5) * 0.6)
    pen.beginPath()
    pen.roundRect(-13, -13, 26, 26, 4)
    paint(pen, patches[patch % patches.length] as string)
    pen.setLineDash([4, 3])
    paint(pen, null, 'rgba(42,27,61,0.45)', 1.3)
    pen.setLineDash([])
    pen.restore()
  }
  pen.restore()
  pen.beginPath()
  pen.roundRect(-48, -62, 96, 50, 16)
  paint(pen, tint(cloth, 0.14), outline(cloth), LINE)
  for (const side of [-1, 1]) {
    pen.beginPath()
    pen.roundRect(side * 58 - 19, -84, 38, 76, 17)
    paint(pen, cloth, outline(cloth), LINE)
    ellipse(pen, side * 58, -66, 11, 11)
    paint(pen, tint(cloth, 0.2), outline(cloth), 1.5)
  }
}

/** A peg rail with things left on it, and a pair of wellies underneath. */
export const paintPegs: Painter = (pen) => {
  pen.beginPath()
  pen.roundRect(-78, -270, 156, 16, 6)
  paint(pen, WOOD, outline(WOOD), LINE)
  // A swim ring.
  pen.lineCap = 'butt'
  ellipse(pen, -44, -214, 30, 30)
  paint(pen, null, outline('#ff8a7a'), 20)
  paint(pen, null, '#fff3df', 15.5)
  for (let band = 0; band < 4; band += 1) {
    pen.beginPath()
    pen.arc(-44, -214, 30, band * (TAU / 4), band * (TAU / 4) + TAU / 8)
    paint(pen, null, '#ff8a7a', 15.5)
  }
  pen.lineCap = 'round'
  // A scarf.
  pen.beginPath()
  pen.moveTo(2, -256)
  pen.quadraticCurveTo(-8, -200, 2, -150)
  pen.moveTo(16, -256)
  pen.quadraticCurveTo(26, -210, 18, -172)
  paint(pen, null, outline('#e4572e'), 17)
  paint(pen, null, '#e4572e', 12.5)
  pen.setLineDash([9, 14])
  paint(pen, null, '#ffe9c4', 12.5)
  pen.setLineDash([])
  // A rain hat.
  pen.beginPath()
  traceSmooth(pen, [[36, -226], [50, -258], [72, -258], [86, -226], [61, -218]])
  paint(pen, '#ffc526', outline('#ffc526'), LINE)
  for (const peg of [-44, 9, 61]) {
    ellipse(pen, peg, -262, 6.5, 6.5)
    paint(pen, tint(WOOD, 0.3), outline(WOOD), LINE)
  }
}
export const paintWellies: Painter = (pen) => {
  for (const [bootX, colour] of [[-16, '#ffc526'], [14, '#ffc526']] as const) {
    pen.beginPath()
    traceSmooth(pen, [[bootX - 9, -44], [bootX + 9, -44], [bootX + 10, -16], [bootX + 24, -8], [bootX + 23, 2], [bootX - 10, 2]])
    paint(pen, colour, outline(colour), LINE)
    pen.beginPath()
    pen.moveTo(bootX - 9, -37)
    pen.lineTo(bootX + 9, -37)
    paint(pen, null, outline(colour), 1.6)
  }
}

/** A small round table with a doily and a pot plant. */
export const paintSideTable: Painter = (pen) => {
  pen.beginPath()
  pen.moveTo(0, -58)
  pen.lineTo(0, -6)
  pen.moveTo(-24, 2)
  pen.quadraticCurveTo(0, -18, 24, 2)
  paint(pen, null, outline(WOOD), 10)
  paint(pen, null, WOOD, 6)
  ellipse(pen, 0, -62, 40, 10)
  paint(pen, tint(WOOD, 0.2), outline(WOOD), LINE)
  ellipse(pen, 0, -64, 26, 6)
  paint(pen, CREAM)
  paintReeds(pen, 0, -76, 56, createRandom(3), '#5e9f5c')
  pen.beginPath()
  pen.roundRect(-14, -86, 28, 22, 5)
  paint(pen, '#5f97bd', outline('#5f97bd'), LINE)
}

/** A paper lantern on a cord from the ceiling, `drop` room pixels long. */
export function paintLantern(drop: number): Painter {
  return (pen) => {
    pen.beginPath()
    pen.moveTo(0, 0)
    pen.lineTo(0, drop)
    paint(pen, null, '#3a2540', 2.5)
    paintGlow(pen, 0, drop + 30, 150, 0.42)
    const paper = pen.createRadialGradient(0, drop + 30, 3, 0, drop + 30, 34)
    paper.addColorStop(0, '#fff8cf')
    paper.addColorStop(0.6, '#ffc85a')
    paper.addColorStop(1, '#f0903f')
    ellipse(pen, 0, drop + 30, 27, 30)
    paint(pen, paper, '#b9652c', LINE)
    pen.beginPath()
    for (const squeeze of [0.42, 0.78]) {
      pen.moveTo(0, drop)
      pen.ellipse(0, drop + 30, 27 * squeeze, 30, 0, -Math.PI / 2, Math.PI / 2)
      pen.ellipse(0, drop + 30, 27 * squeeze, 30, 0, Math.PI / 2, Math.PI * 1.5)
    }
    paint(pen, null, 'rgba(200,104,40,0.5)', 1.4)
    for (const capY of [drop - 4, drop + 56]) {
      pen.beginPath()
      pen.roundRect(-13, capY, 26, 8, 3)
      paint(pen, '#6b4152', outline('#6b4152'), 1.6)
    }
    // A tassel.
    pen.beginPath()
    pen.moveTo(0, drop + 64)
    pen.lineTo(0, drop + 84)
    paint(pen, null, '#d9604c', 4)
  }
}

/** A small picture in an oval frame. */
export function paintPicture(seed: number): Painter {
  return (pen) => {
    ellipse(pen, 0, -300, 27, 33)
    paint(pen, BRASS, outline(BRASS), LINE)
    ellipse(pen, 0, -300, 20, 26)
    paint(pen, seed % 2 === 0 ? '#bfe3d8' : '#f6d2c2', outline(BRASS), 1.5)
    if (seed % 2 === 0) {
      // A lily pad.
      pen.beginPath()
      pen.moveTo(0, -296)
      pen.ellipse(0, -296, 13, 8, 0, 0.5, TAU)
      pen.closePath()
      paint(pen, '#6cc070', '#3f8a55', 1.5)
    } else {
      // A bulrush.
      pen.beginPath()
      pen.moveTo(0, -280)
      pen.lineTo(0, -318)
      paint(pen, null, '#4d8a57', 2)
      pen.beginPath()
      pen.roundRect(-3.5, -316, 7, 18, 3.5)
      paint(pen, '#7c4a2c')
    }
  }
}

/** Things that stand out on the floor, which guests can walk behind. */
export const paintTeaTable: Painter = (pen) => {
  // Two toadstool seats and a tree-stump table.
  for (const [stoolX, colour] of [[-74, '#5fa3a0'], [76, '#e2b04a']] as const) {
    pen.beginPath()
    pen.roundRect(stoolX - 9, -30, 18, 30, 6)
    paint(pen, CREAM, outline(CREAM), LINE)
    pen.beginPath()
    traceSmooth(pen, [[stoolX - 30, -28], [stoolX - 22, -46], [stoolX, -52], [stoolX + 22, -46], [stoolX + 30, -28], [stoolX, -24]])
    paint(pen, colour, outline(colour), LINE)
    for (const spot of [-13, 4, 16]) {
      ellipse(pen, stoolX + spot, -38 - (spot === 4 ? 6 : 0), 4.5, 3.5)
      paint(pen, CREAM)
    }
  }
  const bark = '#7b5238'
  pen.beginPath()
  traceSmooth(pen, [[-44, -52], [44, -52], [46, -14], [56, 2], [22, -2], [0, 6], [-24, -2], [-56, 2], [-46, -14]])
  paint(pen, bark, outline(bark), LINE)
  pen.beginPath()
  for (const groove of [-24, -4, 20]) {
    pen.moveTo(groove, -40)
    pen.lineTo(groove + 3, -10)
  }
  paint(pen, null, shade(bark, 0.3), 2)
  ellipse(pen, 0, -54, 48, 15)
  paint(pen, '#e6c08e', outline(bark), LINE)
  for (const ring of [0.72, 0.44, 0.18]) {
    ellipse(pen, 2, -54, 48 * ring, 15 * ring)
    paint(pen, null, '#c79a63', 1.4)
  }
  // A teapot and two cups.
  const china = '#f8ead0'
  pen.beginPath()
  traceSmooth(pen, [[14, -66], [24, -72], [28, -86], [34, -86], [32, -72], [22, -60]])
  paint(pen, china, outline(china), LINE)
  ellipse(pen, -12, -72, 9, 10)
  paint(pen, null, outline(china), 6)
  paint(pen, null, china, 2.8)
  ellipse(pen, 2, -72, 17, 15)
  paint(pen, china, outline(china), LINE)
  pen.fillStyle = '#5f97bd'
  pen.fillRect(-13, -76, 30, 6)
  ellipse(pen, 2, -88, 5, 4)
  paint(pen, '#d9604c', outline('#d9604c'), 1.5)
  for (const cupX of [-30, 34]) {
    pen.beginPath()
    pen.roundRect(cupX - 7, -62, 14, 11, [1, 1, 6, 6])
    paint(pen, china, outline(china), 1.6)
  }
}

/** A standard lamp with a crooked neck and a fringed shade. */
export const paintFloorLamp: Painter = (pen) => {
  paintGlow(pen, 14, -196, 170, 0.36)
  ellipse(pen, 0, -2, 26, 8)
  paint(pen, BRASS, outline(BRASS), LINE)
  pen.beginPath()
  pen.moveTo(0, -4)
  pen.bezierCurveTo(-8, -90, 14, -120, 2, -170)
  pen.quadraticCurveTo(0, -196, 14, -206)
  paint(pen, null, outline(BRASS), 9)
  paint(pen, null, BRASS, 5)
  const shadeCloth = '#e2a03f'
  // The shade glows from inside, brightest at its open foot.
  const lit = pen.createLinearGradient(0, -250, 0, -180)
  lit.addColorStop(0, shadeCloth)
  lit.addColorStop(1, '#ffe7a0')
  pen.beginPath()
  pen.moveTo(-1, -250)
  pen.lineTo(31, -250)
  pen.lineTo(57, -186)
  pen.quadraticCurveTo(15, -174, -27, -186)
  pen.closePath()
  paint(pen, lit, outline(shadeCloth), LINE)
  pen.beginPath()
  pen.moveTo(4, -244)
  pen.lineTo(-10, -196)
  paint(pen, null, alpha('#ffffff', 0.3), 4)
  pen.beginPath()
  pen.setLineDash([3, 5])
  pen.moveTo(-26, -178)
  pen.quadraticCurveTo(14, -166, 56, -178)
  paint(pen, null, '#d9604c', 7)
  pen.setLineDash([])
}

/** A heap of floor cushions with a book left on top. */
export const paintCushions: Painter = (pen) => {
  for (const [cushionX, cushionY, wide, colour, turn] of [[0, -12, 66, '#8d5bb5', 0.03], [-8, -34, 56, '#5fa3a0', -0.08], [8, -54, 46, '#c9647e', 0.1]] as const) {
    pen.save()
    pen.translate(cushionX, cushionY)
    pen.rotate(turn)
    pen.beginPath()
    pen.roundRect(-wide, -13, wide * 2, 26, 13)
    paint(pen, colour, outline(colour), LINE)
    pen.beginPath()
    pen.moveTo(-wide + 12, 0)
    pen.lineTo(wide - 12, 0)
    paint(pen, null, shade(colour, 0.22), 1.6)
    pen.restore()
  }
  pen.save()
  pen.translate(6, -72)
  pen.rotate(-0.12)
  pen.beginPath()
  pen.roundRect(-20, -7, 40, 12, 2)
  paint(pen, '#f2c14e', outline('#f2c14e'), LINE)
  pen.fillStyle = CREAM
  pen.fillRect(-17, 0, 34, 3)
  pen.restore()
}
