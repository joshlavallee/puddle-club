import { between, type Random } from './random.ts'
import { rank, type GameRules } from './rules.ts'

export type SongPhase = 'ready' | 'listen' | 'repeat' | 'reveal' | 'over'
export const SONG_SEATS = 8
export const LANTERNS = 5
export const CANDLES = 2
export const SONG_ROUNDS = 12
const FIRST_LENGTH = 3
const READY = 3
const REVEAL = 2.4
/** How long each note of the tune takes: a little quicker every round. */
export const noteSeconds = (round: number) => Math.max(0.72 - round * 0.03, 0.42)
/** The part of a note that glows. The gap lets the same lantern sound twice. */
const GLOW = 0.72

export interface SongPlayer {
  id: string
  candles: number
  /** Notes played back so far, all of them right. */
  played: number
  /** How this round went; null while still playing. */
  result: 'right' | 'wrong' | null
  /** The last lantern they touched, counted so that touching one twice still shows. */
  touched: number | null
  touches: number
  right: number
  wrong: number
  outRound: number | null
  wait: number
}
export interface SongState { phase: SongPhase; round: number; left: number; tune: number[]; players: SongPlayer[] }
export interface SongInput { lantern: number }
export interface SongView {
  game: 'lantern-song'
  phase: SongPhase
  round: number
  rounds: number
  left: number
  total: number
  /** How many notes the tune has. The notes themselves are only ever shown one at a time. */
  length: number
  /** The note sounding now, while the tune plays or is shown again at the end. */
  note: { lantern: number; step: number } | null
  players: Pick<SongPlayer, 'id' | 'candles' | 'played' | 'result' | 'touched' | 'touches' | 'right' | 'wrong' | 'outRound'>[]
}

const isIn = ({ candles }: SongPlayer) => candles > 0
const lengthOf = ({ phase, round, tune }: SongState) =>
  phase === 'ready' ? READY : phase === 'listen' ? tune.length * noteSeconds(round) + 0.5 : phase === 'repeat' ? 3.5 + tune.length * 1.1 : REVEAL
const enter = (state: SongState, phase: SongPhase) => {
  state.phase = phase
  state.left = lengthOf(state)
}
const addNote = (state: SongState, random: Random) => { state.tune.push(Math.floor(random() * LANTERNS)) }

function fail(state: SongState, player: SongPlayer) {
  player.result = 'wrong'
  player.wrong += 1
  player.candles -= 1
  if (player.candles === 0) player.outRound = state.round
}

export const lanternSong: GameRules<SongState, SongInput, SongView> = {
  create(seats, random) {
    const state: SongState = {
      phase: 'ready', round: 0, left: READY, tune: [],
      players: seats.map(({ id }) => ({ id, candles: CANDLES, played: 0, result: null, touched: null, touches: 0, right: 0, wrong: 0, outRound: null, wait: 0 })),
    }
    for (let note = 0; note < FIRST_LENGTH; note++) addNote(state, random)
    return state
  },

  input(state, playerId, { lantern }) {
    const player = state.players.find(({ id }) => id === playerId)
    if (!player || state.phase !== 'repeat' || !isIn(player) || player.result) return
    if (!Number.isInteger(lantern) || lantern < 0 || lantern >= LANTERNS) return
    player.touched = lantern
    player.touches += 1
    if (lantern !== state.tune[player.played]) return fail(state, player)
    player.played += 1
    if (player.played < state.tune.length) return
    player.result = 'right'
    player.right += 1
  },

  tick(state, delta, random) {
    if (state.phase === 'over') return
    state.left -= delta
    const isAnswered = state.phase === 'repeat' && state.players.every((player) => !isIn(player) || player.result)
    if (state.left > 0 && !isAnswered) return
    if (state.phase === 'ready') enter(state, 'listen')
    else if (state.phase === 'listen') {
      for (const player of state.players) Object.assign(player, { played: 0, result: null, touched: null, wait: between(random, 0.5, 1.2) })
      enter(state, 'repeat')
    } else if (state.phase === 'repeat') {
      for (const player of state.players) if (isIn(player) && !player.result) fail(state, player)
      enter(state, 'reveal')
    } else {
      const left = state.players.filter(isIn).length
      const isSettled = state.players.length > 1 ? left <= 1 : left === 0
      if (isSettled || state.round + 1 >= SONG_ROUNDS) {
        Object.assign(state, { phase: 'over', left: 0 })
        return
      }
      state.round += 1
      addNote(state, random)
      enter(state, 'listen')
    }
  },

  view(state) {
    const { phase, round, left, tune, players } = state
    const total = lengthOf(state)
    const step = Math.floor((total - left) / noteSeconds(round))
    const isGlowing = phase === 'listen' && ((total - left) / noteSeconds(round)) % 1 < GLOW
    const lantern = tune[step]
    return {
      game: 'lantern-song', phase, round, rounds: SONG_ROUNDS, left: Math.max(left, 0), total, length: tune.length,
      note: isGlowing && lantern !== undefined ? { lantern, step } : null,
      players: players.map(({ id, candles, played, result, touched, touches, right, wrong, outRound }) => ({ id, candles, played, result, touched, touches, right, wrong, outRound })),
    }
  },

  placings(state) {
    if (state.phase !== 'over') return null
    // The last ones in win, split by candles left. Then whoever lasted longest.
    return rank(state.players.map(({ id, right, wrong, candles, outRound }) => ({ id, right, wrong, score: outRound === null ? 1000 + candles : outRound })))
  },

  bot(state, playerId, skill, delta, random) {
    const player = state.players.find(({ id }) => id === playerId)
    if (!player || state.phase !== 'repeat' || !isIn(player) || player.result) return null
    player.wait -= delta
    if (player.wait > 0) return null
    player.wait = between(random, 0.35, 0.75)
    const right = state.tune[player.played] ?? 0
    // Memory gives out as the tune grows: a slip is rare at four notes and likely by ten.
    const slip = Math.max(player.played - 2, 0) * (0.034 - skill * 0.024) + 0.006
    return { lantern: random() < slip ? (right + 1 + Math.floor(random() * (LANTERNS - 1))) % LANTERNS : right }
  },
}
