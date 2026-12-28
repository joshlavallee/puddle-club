import type { Placing } from './rules.ts'

export const FIRST_BRAIN = 100
export const LOWEST_BRAIN = 1
export const HIGHEST_BRAIN = 999

/** How many points a finished game moves the Brain score. Harder to climb, and easier to slip, the higher you are. */
export function brainChange(brain: number, { right, wrong }: Pick<Placing, 'right' | 'wrong'>): number {
  const answered = right + wrong
  if (answered === 0) return 0
  const climb = brain < 200 ? 3 : brain < 500 ? 2 : 1
  const slip = brain < 60 ? 2 : brain < 300 ? 5 : 8
  const next = Math.min(Math.max(brain + right * climb - wrong * slip, LOWEST_BRAIN), HIGHEST_BRAIN)
  return next - brain
}

/** The same for a typing race, judged on accuracy: letters come in the hundreds, so they cannot count one by one. */
export function typingBrainChange(brain: number, { right, wrong, place }: Placing): number {
  const letters = right + wrong
  if (letters < 20) return 0
  const accuracy = right / letters
  const change = Math.round((accuracy - 0.9) * 60) + (place === 1 ? 4 : place <= 3 ? 2 : 0)
  return Math.min(Math.max(brain + change, LOWEST_BRAIN), HIGHEST_BRAIN) - brain
}

/** Coins for a finished game: something for turning up, more for beating a bigger room. */
export function coinsFor(place: number, players: number): number {
  if (players <= 1) return 5
  const beaten = (players - place) / (players - 1)
  return 5 + Math.round(beaten * 20) + (place === 1 ? 15 : 0)
}
