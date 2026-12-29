import { pick, type Random } from './random.ts'

/** The body shapes, faces and colours a creature can have. All free: only clothes cost coins. */
export const BODIES = [
  { id: 'blob', label: 'Blob' }, { id: 'newt', label: 'Newt' }, { id: 'snail', label: 'Snail' },
  { id: 'puffer', label: 'Puffer' }, { id: 'tadpole', label: 'Tadpole' }, { id: 'duckling', label: 'Duckling' },
] as const
export const FACES = [
  { id: 'happy', label: 'Happy' }, { id: 'sleepy', label: 'Sleepy' }, { id: 'cheeky', label: 'Cheeky' },
  { id: 'starry', label: 'Starry' }, { id: 'grumpy', label: 'Grumpy' }, { id: 'dizzy', label: 'Dizzy' },
] as const
/** Body colours, each with the paler shade used for the belly. */
export const COLOURS = [
  { id: 'moss', label: 'Moss', body: '#7dbb5e', belly: '#dcefb8' }, { id: 'lagoon', label: 'Lagoon', body: '#45b3b0', belly: '#c5efe6' },
  { id: 'peach', label: 'Peach', body: '#f7a072', belly: '#ffe3cb' }, { id: 'berry', label: 'Berry', body: '#d9648f', belly: '#fbd3df' },
  { id: 'dusk', label: 'Dusk', body: '#8b7fd1', belly: '#dfd9fa' }, { id: 'butter', label: 'Butter', body: '#f2c14e', belly: '#fff0c2' },
  { id: 'pebble', label: 'Pebble', body: '#8d99a6', belly: '#e1e7ec' }, { id: 'brick', label: 'Brick', body: '#c8553d', belly: '#f8cdb9' },
] as const

/** How special a thing is. `odds` is how often guests turn up in something this rare, next to the others. */
export const RARITIES = [
  { id: 'common', label: 'Common', odds: 60 }, { id: 'uncommon', label: 'Uncommon', odds: 25 }, { id: 'rare', label: 'Rare', odds: 10 },
  { id: 'epic', label: 'Epic', odds: 4 }, { id: 'legendary', label: 'Legendary', odds: 1 },
] as const
export type Rarity = (typeof RARITIES)[number]['id']

/**
 * The looks clothes can come in: one main colour, sometimes with a pattern in a second. `classic` is how the thing
 * was made. Each item lists its own few, fewer the rarer it is, and whoever owns it can switch between them.
 */
export const TINTS = [
  { id: 'classic', label: 'Classic', colour: null, accent: null, pattern: null },
  { id: 'red', label: 'Red', colour: '#e2503f', accent: null, pattern: null },
  { id: 'orange', label: 'Orange', colour: '#f28c38', accent: null, pattern: null },
  { id: 'yellow', label: 'Yellow', colour: '#f6cb3c', accent: null, pattern: null },
  { id: 'green', label: 'Green', colour: '#58b368', accent: null, pattern: null },
  { id: 'mint', label: 'Mint', colour: '#9fe0c4', accent: null, pattern: null },
  { id: 'blue', label: 'Blue', colour: '#3f86d6', accent: null, pattern: null },
  { id: 'navy', label: 'Navy', colour: '#33477f', accent: null, pattern: null },
  { id: 'purple', label: 'Purple', colour: '#8f62cf', accent: null, pattern: null },
  { id: 'lilac', label: 'Lilac', colour: '#c9b2f0', accent: null, pattern: null },
  { id: 'pink', label: 'Pink', colour: '#f283b0', accent: null, pattern: null },
  { id: 'brown', label: 'Brown', colour: '#94623f', accent: null, pattern: null },
  { id: 'black', label: 'Black', colour: '#3b3a4a', accent: null, pattern: null },
  { id: 'white', label: 'White', colour: '#f3efe6', accent: null, pattern: null },
  { id: 'silver', label: 'Silver', colour: '#b9c4d0', accent: null, pattern: null },
  { id: 'copper', label: 'Copper', colour: '#d0804f', accent: null, pattern: null },
  { id: 'rosegold', label: 'Rose gold', colour: '#eda99a', accent: null, pattern: null },
  { id: 'candy', label: 'Candy stripes', colour: '#f7a3c0', accent: '#fff3ea', pattern: 'stripes' },
  { id: 'humbug', label: 'Humbug stripes', colour: '#3b3a4a', accent: '#f3efe6', pattern: 'stripes' },
  { id: 'seaside', label: 'Seaside stripes', colour: '#3f86d6', accent: '#f3efe6', pattern: 'stripes' },
  { id: 'polka', label: 'Polka dots', colour: '#e2503f', accent: '#fff3dc', pattern: 'spots' },
  { id: 'bubbles', label: 'Bubbles', colour: '#3fa7a3', accent: '#d3f5ee', pattern: 'spots' },
  { id: 'tortoise', label: 'Tortoiseshell', colour: '#8a5230', accent: '#e9a94f', pattern: 'spots' },
  { id: 'gingham', label: 'Gingham', colour: '#e2503f', accent: '#fff3dc', pattern: 'checks' },
  { id: 'picnic', label: 'Picnic checks', colour: '#58b368', accent: '#f7f3dc', pattern: 'checks' },
  { id: 'plaid', label: 'Lagoon plaid', colour: '#33477f', accent: '#f6cb3c', pattern: 'checks' },
  { id: 'daisies', label: 'Daisies', colour: '#f6cb3c', accent: '#ffffff', pattern: 'flowers' },
  { id: 'meadow', label: 'Meadow flowers', colour: '#58b368', accent: '#f9b6d0', pattern: 'flowers' },
  { id: 'blossom', label: 'Blossom', colour: '#f7a3c0', accent: '#fff7f2', pattern: 'flowers' },
  { id: 'starry', label: 'Night stars', colour: '#33477f', accent: '#ffe08a', pattern: 'stars' },
  { id: 'ripples', label: 'Ripples', colour: '#3f86d6', accent: '#bfe6f5', pattern: 'waves' },
  { id: 'sweethearts', label: 'Sweethearts', colour: '#fbd3df', accent: '#e2503f', pattern: 'hearts' },
  { id: 'autumn', label: 'Autumn leaves', colour: '#d98436', accent: '#7c3f24', pattern: 'leaves' },
] as const
export type TintId = (typeof TINTS)[number]['id']

/** Clothes, by where they are worn. Prices are in coins; 0 is free from the start. */
export const HATS = [
  { id: 'none', label: 'No hat', price: 0, rarity: 'common', tints: ['classic'] },
  { id: 'lilypad', label: 'Lily pad', price: 0, rarity: 'common', tints: ['classic', 'mint', 'yellow', 'pink', 'autumn'] },
  { id: 'acorn', label: 'Acorn cap', price: 0, rarity: 'common', tints: ['classic', 'red', 'green', 'black'] },
  { id: 'beanie', label: 'Bobble hat', price: 40, rarity: 'common', tints: ['classic', 'red', 'navy', 'mint', 'candy', 'humbug', 'starry'] },
  { id: 'paperboat', label: 'Paper boat', price: 45, rarity: 'common', tints: ['classic', 'yellow', 'mint', 'polka', 'seaside', 'gingham'] },
  { id: 'sunhat', label: 'Sun hat', price: 50, rarity: 'common', tints: ['classic', 'white', 'pink', 'daisies', 'gingham', 'blossom'] },
  { id: 'beret', label: 'Beret', price: 55, rarity: 'common', tints: ['classic', 'red', 'navy', 'black', 'tortoise', 'plaid'] },
  { id: 'bucket', label: 'Bucket', price: 60, rarity: 'common', tints: ['classic', 'red', 'yellow', 'blue', 'polka', 'copper'] },
  { id: 'mushroom', label: 'Mushroom', price: 120, rarity: 'uncommon', tints: ['classic', 'purple', 'blue', 'brown', 'polka'] },
  { id: 'nightcap', label: 'Nightcap', price: 130, rarity: 'uncommon', tints: ['classic', 'lilac', 'candy', 'starry', 'sweethearts'] },
  { id: 'teapot', label: 'Teapot', price: 140, rarity: 'uncommon', tints: ['classic', 'blossom', 'seaside', 'mint', 'black'] },
  { id: 'chef', label: 'Baker’s hat', price: 160, rarity: 'uncommon', tints: ['classic', 'pink', 'picnic', 'sweethearts'] },
  { id: 'lantern', label: 'Lantern', price: 200, rarity: 'uncommon', tints: ['classic', 'red', 'green', 'lilac', 'blossom'] },
  { id: 'crown', label: 'Reed crown', price: 400, rarity: 'rare', tints: ['classic', 'copper', 'silver'] },
  { id: 'propeller', label: 'Propeller cap', price: 450, rarity: 'rare', tints: ['classic', 'seaside', 'candy'] },
  { id: 'cupcake', label: 'Cupcake', price: 500, rarity: 'rare', tints: ['classic', 'mint', 'brown'] },
  { id: 'stargazer', label: 'Stargazer hat', price: 600, rarity: 'rare', tints: ['classic', 'purple', 'black'] },
  { id: 'raincloud', label: 'Raincloud', price: 1400, rarity: 'epic', tints: ['classic', 'pink'] },
  { id: 'jellyfish', label: 'Jellyfish', price: 1800, rarity: 'epic', tints: ['classic', 'mint'] },
  { id: 'fireflies', label: 'Firefly halo', price: 5000, rarity: 'legendary', tints: ['classic'] },
  { id: 'moon', label: 'Captured moon', price: 6500, rarity: 'legendary', tints: ['classic', 'rosegold'] },
] as const
export const EYEWEAR = [
  { id: 'none', label: 'Nothing', price: 0, rarity: 'common', tints: ['classic'] },
  { id: 'specs', label: 'Round specs', price: 0, rarity: 'common', tints: ['classic', 'red', 'blue', 'black', 'tortoise', 'copper'] },
  { id: 'patch', label: 'Eye patch', price: 50, rarity: 'common', tints: ['classic', 'red', 'navy', 'polka', 'sweethearts'] },
  { id: 'sunglasses', label: 'Sunglasses', price: 60, rarity: 'common', tints: ['classic', 'red', 'blue', 'yellow', 'white', 'tortoise', 'humbug'] },
  { id: 'goggles', label: 'Swim goggles', price: 70, rarity: 'common', tints: ['classic', 'orange', 'yellow', 'green', 'pink', 'bubbles'] },
  { id: 'hearts', label: 'Heart glasses', price: 150, rarity: 'uncommon', tints: ['classic', 'pink', 'purple', 'black', 'polka'] },
  { id: 'monocle', label: 'Monocle', price: 160, rarity: 'uncommon', tints: ['classic', 'silver', 'rosegold', 'copper'] },
  { id: 'stars', label: 'Star glasses', price: 180, rarity: 'uncommon', tints: ['classic', 'blue', 'pink', 'silver', 'starry'] },
  { id: 'snorkel', label: 'Snorkel', price: 480, rarity: 'rare', tints: ['classic', 'yellow', 'pink'] },
  { id: 'mothmask', label: 'Moth mask', price: 560, rarity: 'rare', tints: ['classic', 'mint', 'rosegold'] },
  { id: 'visor', label: 'Glow visor', price: 1300, rarity: 'epic', tints: ['classic', 'pink'] },
  { id: 'prism', label: 'Prism lenses', price: 4500, rarity: 'legendary', tints: ['classic'] },
] as const
export const OUTFITS = [
  { id: 'none', label: 'Nothing', price: 0, rarity: 'common', tints: ['classic'] },
  { id: 'scarf', label: 'Scarf', price: 0, rarity: 'common', tints: ['classic', 'green', 'navy', 'humbug', 'plaid', 'candy'] },
  { id: 'bowtie', label: 'Bow tie', price: 0, rarity: 'common', tints: ['classic', 'red', 'yellow', 'polka', 'starry', 'tortoise'] },
  { id: 'apron', label: 'Apron', price: 50, rarity: 'common', tints: ['classic', 'blue', 'gingham', 'picnic', 'daisies', 'blossom'] },
  { id: 'raincoat', label: 'Raincoat', price: 60, rarity: 'common', tints: ['classic', 'red', 'green', 'blue', 'polka', 'bubbles'] },
  { id: 'pyjamas', label: 'Pyjamas', price: 70, rarity: 'common', tints: ['classic', 'mint', 'seaside', 'starry', 'sweethearts', 'candy'] },
  { id: 'jumper', label: 'Stripy jumper', price: 80, rarity: 'common', tints: ['classic', 'navy', 'green', 'pink', 'humbug', 'autumn', 'plaid'] },
  { id: 'floaty', label: 'Swim ring', price: 120, rarity: 'uncommon', tints: ['classic', 'yellow', 'bubbles', 'candy', 'tortoise'] },
  { id: 'holiday', label: 'Holiday shirt', price: 140, rarity: 'uncommon', tints: ['classic', 'pink', 'ripples', 'meadow', 'autumn'] },
  { id: 'overalls', label: 'Overalls', price: 150, rarity: 'uncommon', tints: ['classic', 'brown', 'green', 'pink', 'humbug'] },
  { id: 'waistcoat', label: 'Waistcoat', price: 170, rarity: 'uncommon', tints: ['classic', 'navy', 'purple', 'plaid', 'autumn'] },
  { id: 'tutu', label: 'Petal tutu', price: 420, rarity: 'rare', tints: ['classic', 'lilac', 'yellow'] },
  { id: 'sailor', label: 'Sailor suit', price: 460, rarity: 'rare', tints: ['classic', 'red', 'mint'] },
  { id: 'poncho', label: 'Patchwork poncho', price: 560, rarity: 'rare', tints: ['classic', 'autumn', 'ripples'] },
  { id: 'diver', label: 'Diving suit', price: 1300, rarity: 'epic', tints: ['classic', 'copper'] },
  { id: 'armour', label: 'Tin-can armour', price: 1600, rarity: 'epic', tints: ['classic', 'copper'] },
  { id: 'aurora', label: 'Northern lights robe', price: 5000, rarity: 'legendary', tints: ['classic', 'rosegold'] },
  { id: 'starcoat', label: 'Starlight coat', price: 6000, rarity: 'legendary', tints: ['classic'] },
] as const
export const BACKWEAR = [
  { id: 'none', label: 'Nothing', price: 0, rarity: 'common', tints: ['classic'] },
  { id: 'satchel', label: 'Satchel', price: 0, rarity: 'common', tints: ['classic', 'red', 'green', 'navy', 'plaid'] },
  { id: 'backpack', label: 'Backpack', price: 50, rarity: 'common', tints: ['classic', 'red', 'yellow', 'blue', 'meadow', 'bubbles'] },
  { id: 'balloon', label: 'Balloon', price: 60, rarity: 'common', tints: ['classic', 'blue', 'green', 'yellow', 'polka', 'starry'] },
  { id: 'kite', label: 'Kite', price: 170, rarity: 'uncommon', tints: ['classic', 'green', 'purple', 'candy', 'ripples'] },
  { id: 'cape', label: 'Leaf cape', price: 180, rarity: 'uncommon', tints: ['classic', 'autumn', 'pink', 'blossom', 'navy'] },
  { id: 'parasol', label: 'Parasol', price: 420, rarity: 'rare', tints: ['classic', 'seaside', 'blossom'] },
  { id: 'butterfly', label: 'Butterfly wings', price: 480, rarity: 'rare', tints: ['classic', 'blue', 'pink'] },
  { id: 'dragonfly', label: 'Dragonfly wings', price: 580, rarity: 'rare', tints: ['classic', 'green', 'rosegold'] },
  { id: 'windup', label: 'Wind-up key', price: 1200, rarity: 'epic', tints: ['classic', 'silver'] },
  { id: 'koi', label: 'Floating koi', price: 1700, rarity: 'epic', tints: ['classic', 'black'] },
  { id: 'comet', label: 'Comet tail', price: 7000, rarity: 'legendary', tints: ['classic', 'purple'] },
] as const

export const SLOTS = { hat: HATS, eyes: EYEWEAR, outfit: OUTFITS, back: BACKWEAR } as const
export type Slot = keyof typeof SLOTS
export const SLOT_NAMES = Object.keys(SLOTS) as Slot[]
export interface Item { id: string; label: string; price: number; rarity: Rarity; tints: readonly TintId[] }
export const itemOf = (slot: Slot, id: string): Item | undefined => SLOTS[slot].find((item) => item.id === id)

type IdOf<List extends readonly { id: string }[]> = List[number]['id']
export interface CreatureLook {
  body: IdOf<typeof BODIES>
  colour: IdOf<typeof COLOURS>
  face: IdOf<typeof FACES>
  hat: IdOf<typeof HATS>
  eyes: IdOf<typeof EYEWEAR>
  outfit: IdOf<typeof OUTFITS>
  back: IdOf<typeof BACKWEAR>
  tints: Readonly<Record<Slot, TintId>>
}

export const FIRST_LOOK: CreatureLook = {
  body: 'blob', colour: 'lagoon', face: 'happy', hat: 'lilypad', eyes: 'none', outfit: 'none', back: 'none',
  tints: { hat: 'classic', eyes: 'classic', outfit: 'classic', back: 'classic' },
}

/** Something to wear, rare things rarely. `bare` is the chance of wearing nothing there. */
function dress<List extends readonly Item[]>(random: Random, list: List, bare: number): List[number] {
  if (random() < bare) return list[0]!
  let roll = random() * 100
  const rarity = RARITIES.find(({ odds }) => (roll -= odds) < 0) ?? RARITIES[0]
  return pick(random, list.filter((item) => item.id !== 'none' && item.rarity === rarity.id))
}
/** Puts one thing on. The colour carries over when the new thing comes in it too, and is classic otherwise. */
export function putOn(look: CreatureLook, slot: Slot, id: string, tint: TintId = look.tints[slot]): CreatureLook {
  const item = itemOf(slot, id)
  if (!item) return look
  return { ...look, [slot]: item.id, tints: { ...look.tints, [slot]: item.tints.includes(tint) ? tint : 'classic' } }
}

export function randomLook(random: Random): CreatureLook {
  const bare: CreatureLook = { ...FIRST_LOOK, body: pick(random, BODIES).id, colour: pick(random, COLOURS).id, face: pick(random, FACES).id }
  const clothes: [Slot, Item][] = [['hat', dress(random, HATS, 0.12)], ['eyes', dress(random, EYEWEAR, 0.6)], ['outfit', dress(random, OUTFITS, 0.2)], ['back', dress(random, BACKWEAR, 0.65)]]
  return clothes.reduce((look, [slot, item]) => putOn(look, slot, item.id, pick(random, item.tints)), bare)
}

const has = (list: readonly { id: string }[], id: unknown) => list.some((entry) => entry.id === id)

/** True when saved or received data really is a look. */
export function isLook(value: unknown): value is CreatureLook {
  if (typeof value !== 'object' || value === null) return false
  const look = value as Record<string, unknown>
  const tints = look.tints
  if (typeof tints !== 'object' || tints === null) return false
  return has(BODIES, look.body) && has(COLOURS, look.colour) && has(FACES, look.face)
    && SLOT_NAMES.every((slot) => SLOTS[slot].some((item: Item) => item.id === look[slot] && item.tints.some((tint) => tint === (tints as Record<string, unknown>)[slot])))
}

/** Reads a saved look, including one from before glasses, back items and dyes. Anything unreadable becomes the first look. */
export function readLook(value: unknown): CreatureLook {
  if (typeof value !== 'object' || value === null) return FIRST_LOOK
  const saved = value as Record<string, unknown>
  // The leaf cape used to be an outfit.
  const moved = saved.outfit === 'cape' ? { outfit: 'none', back: 'cape' } : {}
  const look = { eyes: 'none', back: 'none', tints: FIRST_LOOK.tints, ...saved, ...moved }
  return isLook(look) ? look : FIRST_LOOK
}
