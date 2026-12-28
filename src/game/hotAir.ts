import { PHRASES } from './phrases.ts'
import { shuffle } from './random.ts'
import { rank, type GameRules } from './rules.ts'

export type AirPhase = 'ready' | 'flying' | 'over'
export const AIR_SEATS = 8
export const READY_SECONDS = 3.5
export const FLIGHT_SECONDS = 90
/** Height needed to reach the clouds. */
export const CLOUDS = 100
const START_HEIGHT = 18
const LIFT_PER_LETTER = 0.62
const PHRASE_BONUS = 3
const LEAK_PER_MISTAKE = 1.6

export interface AirPlayer {
  id: string
  height: number
  phrase: number
  /** Letters typed correctly in the current phrase. */
  typed: number
  right: number
  wrong: number
  /** Counts up with every mistake, so a screen can show the puff of lost air. */
  leaks: number
  /** Seconds into the flight when they reached the clouds or the pond. */
  arrivedAt: number | null
  splashedAt: number | null
  /** For bots: seconds until the next letter. */
  wait: number
}
export interface AirState { phase: AirPhase; left: number; clock: number; phrases: string[]; players: AirPlayer[] }
/** The next letter typed. */
export interface AirInput { letter: string }
export interface AirView {
  game: 'hot-air'
  phase: AirPhase
  left: number
  phrases: string[]
  players: Pick<AirPlayer, 'id' | 'height' | 'phrase' | 'typed' | 'right' | 'wrong' | 'leaks' | 'arrivedAt' | 'splashedAt'>[]
}

const isFlying = (player: AirPlayer) => player.arrivedAt === null && player.splashedAt === null
/** Balloons sink a little faster the longer the flight goes on. */
export const sinkRate = (clock: number) => 0.9 + clock * 0.012
const phraseOf = (state: AirState, player: AirPlayer) => state.phrases[player.phrase % state.phrases.length] ?? ''

export const hotAir: GameRules<AirState, AirInput, AirView> = {
  create(seats, random) {
    return {
      phase: 'ready', left: READY_SECONDS, clock: 0, phrases: shuffle(random, PHRASES).slice(0, 24),
      players: seats.map(({ id }) => ({ id, height: START_HEIGHT, phrase: 0, typed: 0, right: 0, wrong: 0, leaks: 0, arrivedAt: null, splashedAt: null, wait: 0.6 })),
    }
  },

  input(state, playerId, { letter }) {
    const player = state.players.find(({ id }) => id === playerId)
    if (!player || state.phase !== 'flying' || !isFlying(player)) return
    if (typeof letter !== 'string' || letter.length !== 1) return
    const phrase = phraseOf(state, player)
    if (letter.toLowerCase() !== phrase[player.typed]) {
      player.wrong += 1
      player.leaks += 1
      player.height = Math.max(player.height - LEAK_PER_MISTAKE, 0)
      return
    }
    player.right += 1
    player.typed += 1
    player.height += LIFT_PER_LETTER
    if (player.typed === phrase.length) {
      player.height += PHRASE_BONUS
      player.phrase += 1
      player.typed = 0
    }
    if (player.height >= CLOUDS) {
      player.height = CLOUDS
      player.arrivedAt = state.clock
    }
  },

  tick(state, delta) {
    if (state.phase === 'over') return
    state.left -= delta
    if (state.phase === 'ready') {
      if (state.left > 0) return
      state.phase = 'flying'
      state.left = FLIGHT_SECONDS
      return
    }
    state.clock += delta
    for (const player of state.players) {
      if (!isFlying(player)) continue
      player.height = Math.max(player.height - sinkRate(state.clock) * delta, 0)
      if (player.height === 0) player.splashedAt = state.clock
    }
    if (state.left > 0 && state.players.some(isFlying)) return
    state.phase = 'over'
    state.left = 0
  },

  view({ phase, left, phrases, players }) {
    return {
      game: 'hot-air', phase, left: Math.max(left, 0), phrases,
      players: players.map(({ id, height, phrase, typed, right, wrong, leaks, arrivedAt, splashedAt }) => ({ id, height, phrase, typed, right, wrong, leaks, arrivedAt, splashedAt })),
    }
  },

  placings(state) {
    if (state.phase !== 'over') return null
    // First the ones who arrived, soonest first; then whoever is highest; then the splashed, longest flight first.
    const score = ({ arrivedAt, splashedAt, height }: AirPlayer) =>
      arrivedAt !== null ? 10_000 - arrivedAt : splashedAt !== null ? splashedAt - 1000 : height
    return rank(state.players.map((player) => ({ id: player.id, right: player.right, wrong: player.wrong, score: score(player) })))
  },

  bot(state, playerId, skill, delta, random) {
    const player = state.players.find(({ id }) => id === playerId)
    if (!player || state.phase !== 'flying' || !isFlying(player)) return null
    player.wait -= delta
    if (player.wait > 0) return null
    // From about 22 to 60 words a minute, with a breath between phrases.
    const lettersPerSecond = 1.8 + skill * 3.2
    player.wait += (0.6 + random() * 0.8) / lettersPerSecond + (player.typed === 0 ? 0.5 : 0)
    if (random() < 0.07 - skill * 0.05) return { letter: '#' }
    return { letter: phraseOf(state, player)[player.typed] ?? ' ' }
  },
}
