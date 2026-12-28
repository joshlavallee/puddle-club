import { QUESTIONS, type Question } from './questions.ts'
import { between, shuffle, type Random } from './random.ts'
import { rank, type GameRules, type Seat } from './rules.ts'

/** The ice runs from -1 to 1 across and 0 to 1 deep. Left of the middle means true, right means false. */
export type IcePhase = 'gather' | 'question' | 'reveal' | 'over'
export const ICE_SEATS = 32
export const ICE_ROUNDS = 15
export const GATHER_SECONDS = 3
export const REVEAL_SECONDS = 3.2
const RUN_SPEED = 0.85
/** Seconds to answer: generous at first, tighter every round. */
export const answerSeconds = (round: number) => Math.max(9 - round * 0.3, 5.5)

export interface IcePlayer {
  id: string
  x: number
  y: number
  /** Where they are running to. */
  toX: number
  toY: number
  isOut: boolean
  /** The round they fell in, or null while still dry. */
  outRound: number | null
  right: number
  wrong: number
  /** For bots: when in the question they make up their mind, and where to go. */
  decideAt: number
  isDecided: boolean
}
export interface IceState {
  phase: IcePhase
  round: number
  /** Seconds left in this phase. */
  left: number
  deck: Question[]
  players: IcePlayer[]
  /** True when everyone still in got it wrong, so the ice held and nobody fell. */
  isMercy: boolean
}
export interface IceInput { x: number; y: number }
export interface IceView {
  game: 'thin-ice'
  phase: IcePhase
  round: number
  rounds: number
  left: number
  total: number
  statement: string
  /** Only told once the time is up. */
  answer: boolean | null
  note: string | null
  isMercy: boolean
  players: Pick<IcePlayer, 'id' | 'x' | 'y' | 'toX' | 'toY' | 'isOut' | 'outRound' | 'right'>[]
}

const clampTo = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high)
const isDry = (player: IcePlayer) => !player.isOut
const phaseLength = (state: IceState) =>
  state.phase === 'gather' ? GATHER_SECONDS : state.phase === 'question' ? answerSeconds(state.round) : REVEAL_SECONDS
const enter = (state: IceState, phase: IcePhase) => {
  state.phase = phase
  state.left = phaseLength(state)
}

function questionAt(state: IceState): Question {
  const question = state.deck[state.round]
  if (!question) throw new Error('Ran out of questions')
  return question
}

export const thinIce: GameRules<IceState, IceInput, IceView> = {
  create(seats: Seat[], random: Random) {
    const state: IceState = {
      phase: 'gather', round: 0, left: GATHER_SECONDS, isMercy: false,
      deck: shuffle(random, QUESTIONS).slice(0, ICE_ROUNDS),
      players: seats.map(({ id }) => {
        const x = between(random, -0.8, 0.8)
        const y = between(random, 0.1, 0.9)
        return { id, x, y, toX: x, toY: y, isOut: false, outRound: null, right: 0, wrong: 0, decideAt: 0, isDecided: true }
      }),
    }
    return state
  },

  input(state, playerId, { x, y }) {
    const player = state.players.find(({ id }) => id === playerId)
    // Once the time is up, feet are frozen: no dashing across after the answer shows.
    if (!player || player.isOut || state.phase === 'reveal' || state.phase === 'over') return
    if (!Number.isFinite(x) || !Number.isFinite(y)) return
    player.toX = clampTo(x, -0.96, 0.96)
    player.toY = clampTo(y, 0.03, 0.97)
  },

  tick(state, delta, random) {
    if (state.phase === 'over') return
    if (state.phase !== 'reveal') {
      for (const player of state.players) {
        if (player.isOut) continue
        const awayX = player.toX - player.x
        const awayY = player.toY - player.y
        const distance = Math.hypot(awayX, awayY)
        const stride = Math.min(RUN_SPEED * delta, distance)
        if (distance < 1e-4) continue
        player.x += (awayX / distance) * stride
        player.y += (awayY / distance) * stride
      }
    }
    state.left -= delta
    if (state.left > 0) return

    if (state.phase === 'gather') {
      startQuestion(state, random)
    } else if (state.phase === 'question') {
      judge(state)
      enter(state, 'reveal')
    } else {
      const dry = state.players.filter(isDry).length
      // Alone in the room, you play on until you fall.
      const isSettled = state.players.length > 1 ? dry <= 1 : dry === 0
      if (isSettled || state.round + 1 >= state.deck.length) {
        state.phase = 'over'
        state.left = 0
      } else {
        state.round += 1
        startQuestion(state, random)
      }
    }
  },

  view(state) {
    const question = questionAt(state)
    const isTold = state.phase === 'reveal' || state.phase === 'over'
    return {
      game: 'thin-ice', phase: state.phase, round: state.round, rounds: state.deck.length,
      left: Math.max(state.left, 0), total: phaseLength(state),
      statement: state.phase === 'gather' ? '' : question.text,
      answer: isTold ? question.isTrue : null, note: isTold ? question.note ?? null : null, isMercy: state.isMercy,
      players: state.players.map(({ id, x, y, toX, toY, isOut, outRound, right }) => ({ id, x, y, toX, toY, isOut, outRound, right })),
    }
  },

  placings(state) {
    if (state.phase !== 'over') return null
    return rank(state.players.map(({ id, outRound, right, wrong }) => ({ id, right, wrong, score: outRound ?? Infinity })))
  },

  bot(state, playerId, skill, _delta, random) {
    const player = state.players.find(({ id }) => id === playerId)
    if (!player || player.isOut || player.isDecided || state.phase !== 'question') return null
    if (answerSeconds(state.round) - state.left < player.decideAt) return null
    player.isDecided = true
    const isRight = random() < 0.5 + skill * 0.45
    const goesTrue = questionAt(state).isTrue === isRight
    return { x: (goesTrue ? -1 : 1) * between(random, 0.12, 0.9), y: between(random, 0.08, 0.92) }
  },
}

function startQuestion(state: IceState, random: Random) {
  state.isMercy = false
  enter(state, 'question')
  for (const player of state.players) {
    player.isDecided = false
    player.decideAt = between(random, 0.8, state.left - 2.6)
  }
}

function judge(state: IceState) {
  const { isTrue } = questionAt(state)
  const dry = state.players.filter(isDry)
  const isRight = (player: IcePlayer) => player.x < 0 === isTrue
  // If the ice would take everyone left, it holds instead, so there is always a last one standing.
  state.isMercy = state.players.length > 1 && dry.length > 0 && !dry.some(isRight)
  for (const player of dry) {
    player.toX = player.x
    player.toY = player.y
    if (isRight(player)) {
      player.right += 1
      continue
    }
    player.wrong += 1
    if (state.isMercy) continue
    player.isOut = true
    player.outRound = state.round
  }
}
