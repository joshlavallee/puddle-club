import { pick, type Random } from './random.ts'

/** The body shapes, faces and clothes a creature can have. Prices are in coins; 0 is free from the start. */
export const BODIES = [
  { id: 'blob', label: 'Blob' }, { id: 'newt', label: 'Newt' }, { id: 'snail', label: 'Snail' },
  { id: 'puffer', label: 'Puffer' }, { id: 'tadpole', label: 'Tadpole' }, { id: 'duckling', label: 'Duckling' },
] as const
export const FACES = [
  { id: 'happy', label: 'Happy' }, { id: 'sleepy', label: 'Sleepy' }, { id: 'cheeky', label: 'Cheeky' },
  { id: 'starry', label: 'Starry' }, { id: 'grumpy', label: 'Grumpy' }, { id: 'dizzy', label: 'Dizzy' },
] as const
export const HATS = [
  { id: 'none', label: 'No hat', price: 0 }, { id: 'lilypad', label: 'Lily pad', price: 0 }, { id: 'acorn', label: 'Acorn cap', price: 0 },
  { id: 'beanie', label: 'Bobble hat', price: 40 }, { id: 'bucket', label: 'Bucket', price: 60 }, { id: 'mushroom', label: 'Mushroom', price: 90 },
  { id: 'teapot', label: 'Teapot', price: 140 }, { id: 'lantern', label: 'Lantern', price: 200 }, { id: 'crown', label: 'Reed crown', price: 320 },
] as const
export const OUTFITS = [
  { id: 'none', label: 'Nothing', price: 0 }, { id: 'scarf', label: 'Scarf', price: 0 }, { id: 'bowtie', label: 'Bow tie', price: 0 },
  { id: 'raincoat', label: 'Raincoat', price: 60 }, { id: 'jumper', label: 'Stripy jumper', price: 80 }, { id: 'floaty', label: 'Swim ring', price: 110 },
  { id: 'cape', label: 'Leaf cape', price: 180 }, { id: 'overalls', label: 'Overalls', price: 150 },
] as const
/** Body colours, each with the paler shade used for the belly. */
export const COLOURS = [
  { id: 'moss', label: 'Moss', body: '#7dbb5e', belly: '#dcefb8' }, { id: 'lagoon', label: 'Lagoon', body: '#45b3b0', belly: '#c5efe6' },
  { id: 'peach', label: 'Peach', body: '#f7a072', belly: '#ffe3cb' }, { id: 'berry', label: 'Berry', body: '#d9648f', belly: '#fbd3df' },
  { id: 'dusk', label: 'Dusk', body: '#8b7fd1', belly: '#dfd9fa' }, { id: 'butter', label: 'Butter', body: '#f2c14e', belly: '#fff0c2' },
  { id: 'pebble', label: 'Pebble', body: '#8d99a6', belly: '#e1e7ec' }, { id: 'brick', label: 'Brick', body: '#c8553d', belly: '#f8cdb9' },
] as const

type IdOf<List extends readonly { id: string }[]> = List[number]['id']
export interface CreatureLook {
  body: IdOf<typeof BODIES>
  colour: IdOf<typeof COLOURS>
  face: IdOf<typeof FACES>
  hat: IdOf<typeof HATS>
  outfit: IdOf<typeof OUTFITS>
}

export const FIRST_LOOK: CreatureLook = { body: 'blob', colour: 'lagoon', face: 'happy', hat: 'lilypad', outfit: 'none' }

export function randomLook(random: Random): CreatureLook {
  return {
    body: pick(random, BODIES).id, colour: pick(random, COLOURS).id, face: pick(random, FACES).id,
    hat: pick(random, HATS).id, outfit: pick(random, OUTFITS).id,
  }
}

const has = (list: readonly { id: string }[], id: unknown) => list.some((entry) => entry.id === id)

/** True when saved or received data really is a look. */
export function isLook(value: unknown): value is CreatureLook {
  if (typeof value !== 'object' || value === null) return false
  const look = value as Record<string, unknown>
  return has(BODIES, look.body) && has(COLOURS, look.colour) && has(FACES, look.face) && has(HATS, look.hat) && has(OUTFITS, look.outfit)
}
