import { randomLook } from './creature.ts'
import { between, shuffle, type Random } from './random.ts'
import type { Seat } from './rules.ts'

const NAMES = [
  'Bogsworth', 'Pipkin', 'Squelch', 'Marmaduck', 'Dribble', 'Fernando', 'Gloop', 'Tansy', 'Wickett', 'Plop', 'Sedge', 'Noodle',
  'Barnaby', 'Moppet', 'Ripple', 'Tuppence', 'Gumbo', 'Willow', 'Biscuit', 'Splodge', 'Juniper', 'Dabble', 'Crumpet', 'Mistle',
  'Otto', 'Puddin', 'Reedy', 'Snorkel', 'Truffle', 'Umber', 'Waddle', 'Yarrow', 'Bubbles', 'Clover', 'Figgy', 'Hopscotch',
]

export interface Bot extends Seat { skill: number }

export function createBots(count: number, random: Random): Bot[] {
  return shuffle(random, NAMES).slice(0, count).map((name, index) => ({ id: `bot-${index}`, name, look: randomLook(random), skill: between(random, 0.1, 0.95) }))
}
