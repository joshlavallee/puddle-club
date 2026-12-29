import { BODIES, COLOURS, EYEWEAR, FACES, HATS, OUTFITS, putOn, randomLook, type CreatureLook } from './creature.ts'
import { between, pick, type Random } from './random.ts'
import { rank, type GameRules } from './rules.ts'

export type OddPhase = 'ready' | 'look' | 'reveal' | 'over'
export const ODD_SEATS = 12
export const ODD_ROUNDS = 10
export const LOOK_SECONDS = 12
const READY = 3
const REVEAL = 2.4
/** Seconds of not being allowed to guess after a wrong one, so tapping everything does not pay. */
export const DAZE_SECONDS = 2
const WRONG_COST = 15

export interface OddPlayer {
  id: string
  score: number
  right: number
  wrong: number
  /** Seconds they took this round, or null while still looking. */
  foundAt: number | null
  dazed: number
  /** For bots: when in the round they will spot it, and whether they slip first. */
  spotAt: number
  slipAt: number | null
}
export interface OddState {
  phase: OddPhase
  round: number
  left: number
  columns: number
  crowd: CreatureLook[]
  odd: number
  players: OddPlayer[]
}
export interface OddInput { cell: number }
export interface OddView {
  game: 'odd-duck'
  phase: OddPhase
  round: number
  rounds: number
  left: number
  total: number
  columns: number
  crowd: CreatureLook[]
  /** Only told in the reveal. */
  odd: number | null
  players: Pick<OddPlayer, 'id' | 'score' | 'right' | 'wrong' | 'foundAt' | 'dazed'>[]
}

/** Columns and rows, growing with the rounds. Never more than five across, so each one can be tapped on a phone. */
const SIZES: [number, number][] = [[3, 2], [3, 3], [4, 3], [4, 4], [4, 4], [5, 4], [5, 4], [5, 5], [5, 5], [5, 6]]
/** What differs. Easy things first, small things later. */
const EASY = ['colour', 'body', 'hat'] as const
const HARD = ['face', 'outfit', 'hat', 'eyes'] as const
const LISTS = { body: BODIES, colour: COLOURS, face: FACES, hat: HATS, eyes: EYEWEAR, outfit: OUTFITS } as const

const lengthOf = (phase: OddPhase) => (phase === 'ready' ? READY : phase === 'look' ? LOOK_SECONDS : REVEAL)
/** Quicker is worth more: 100 at once, down to 40 at the last moment. */
export const pointsFor = (seconds: number) => Math.round(100 - 60 * Math.min(seconds / LOOK_SECONDS, 1))

function deal(state: OddState, random: Random) {
  const [columns, rows] = SIZES[Math.min(state.round, SIZES.length - 1)] ?? [5, 5]
  const part = pick<keyof typeof LISTS>(random, state.round < 4 ? EASY : HARD)
  const dressed = randomLook(random)
  // Glasses would hide the very thing to look for.
  const usual: CreatureLook = part === 'face' ? { ...dressed, eyes: 'none' } : dressed
  const others = LISTS[part].map(({ id }) => id).filter((id) => id !== usual[part])
  state.columns = columns
  state.odd = Math.floor(random() * columns * rows)
  state.crowd = Array.from({ length: columns * rows }, () => usual)
  const other = pick<string>(random, others)
  state.crowd[state.odd] = part === 'hat' || part === 'eyes' || part === 'outfit' ? putOn(usual, part, other) : { ...usual, [part]: other } as CreatureLook
  for (const player of state.players) Object.assign(player, { foundAt: null, dazed: 0, spotAt: between(random, 1.6, 10.5), slipAt: random() < 0.16 ? between(random, 1, 5) : null })
}
const enter = (state: OddState, phase: OddPhase) => {
  state.phase = phase
  state.left = lengthOf(phase)
}

export const oddDuck: GameRules<OddState, OddInput, OddView> = {
  create(seats, random) {
    const state: OddState = {
      phase: 'ready', round: 0, left: READY, columns: 3, crowd: [], odd: 0,
      players: seats.map(({ id }) => ({ id, score: 0, right: 0, wrong: 0, foundAt: null, dazed: 0, spotAt: 0, slipAt: null })),
    }
    deal(state, random)
    return state
  },

  input(state, playerId, { cell }) {
    const player = state.players.find(({ id }) => id === playerId)
    if (!player || state.phase !== 'look' || player.foundAt !== null || player.dazed > 0) return
    if (!Number.isInteger(cell) || cell < 0 || cell >= state.crowd.length) return
    if (cell !== state.odd) {
      player.wrong += 1
      player.score = Math.max(player.score - WRONG_COST, 0)
      player.dazed = DAZE_SECONDS
      return
    }
    player.foundAt = LOOK_SECONDS - state.left
    player.right += 1
    player.score += pointsFor(player.foundAt)
  },

  tick(state, delta, random) {
    if (state.phase === 'over') return
    state.left -= delta
    for (const player of state.players) player.dazed = Math.max(player.dazed - delta, 0)
    const isFound = state.phase === 'look' && state.players.every(({ foundAt }) => foundAt !== null)
    if (state.left > 0 && !isFound) return
    if (state.phase === 'ready') enter(state, 'look')
    else if (state.phase === 'look') enter(state, 'reveal')
    else if (state.round + 1 >= ODD_ROUNDS) Object.assign(state, { phase: 'over', left: 0 })
    else {
      state.round += 1
      deal(state, random)
      enter(state, 'look')
    }
  },

  view(state) {
    const isTold = state.phase === 'reveal' || state.phase === 'over'
    return {
      game: 'odd-duck', phase: state.phase, round: state.round, rounds: ODD_ROUNDS, left: Math.max(state.left, 0), total: lengthOf(state.phase),
      columns: state.columns, crowd: state.phase === 'ready' ? [] : state.crowd, odd: isTold ? state.odd : null,
      players: state.players.map(({ id, score, right, wrong, foundAt, dazed }) => ({ id, score, right, wrong, foundAt, dazed })),
    }
  },

  placings: (state) => (state.phase === 'over' ? rank(state.players) : null),

  bot(state, playerId, skill, _delta, random) {
    const player = state.players.find(({ id }) => id === playerId)
    if (!player || state.phase !== 'look' || player.foundAt !== null || player.dazed > 0) return null
    const elapsed = LOOK_SECONDS - state.left
    if (player.slipAt !== null && elapsed > player.slipAt) {
      player.slipAt = null
      return { cell: (state.odd + 1 + Math.floor(random() * (state.crowd.length - 1))) % state.crowd.length }
    }
    // Bigger crowds take longer; sharper bots take less.
    return elapsed > player.spotAt * (1.25 - skill * 0.6) * (0.75 + state.round * 0.05) ? { cell: state.odd } : null
  },
}
