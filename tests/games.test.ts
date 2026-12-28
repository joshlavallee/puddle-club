import { describe, expect, it } from 'vitest'
import { FIRST_LOOK, isLook, randomLook } from '../src/game/creature.ts'
import { hotAir, CLOUDS, READY_SECONDS } from '../src/game/hotAir.ts'
import { PHRASES } from '../src/game/phrases.ts'
import { brainChange, coinsFor, HIGHEST_BRAIN, LOWEST_BRAIN, typingBrainChange } from '../src/game/progress.ts'
import { QUESTIONS } from '../src/game/questions.ts'
import { createRandom } from '../src/game/random.ts'
import { rank, type Seat } from '../src/game/rules.ts'
import { GATHER_SECONDS, ICE_ROUNDS, thinIce } from '../src/game/thinIce.ts'
import { createRoom, TICK_SECONDS } from '../src/net/localRoom.ts'

const seats = (count: number): Seat[] => Array.from({ length: count }, (_, index) => ({ id: `p${index}`, name: `P${index}`, look: FIRST_LOOK }))
const me = seats(1)[0]!

describe('questions and phrases', () => {
  it('has no repeats, stays short, and is a fair mix of true and false', () => {
    expect(new Set(QUESTIONS.map(({ text }) => text)).size).toBe(QUESTIONS.length)
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(200)
    for (const { text, note } of QUESTIONS) {
      expect(text.length).toBeLessThanOrEqual(90)
      expect(note?.length ?? 0).toBeLessThanOrEqual(90)
    }
    const share = QUESTIONS.filter(({ isTrue }) => isTrue).length / QUESTIONS.length
    expect(share).toBeGreaterThan(0.45)
    expect(share).toBeLessThan(0.55)
  })
  it('keeps typing lines to letters and spaces', () => {
    for (const phrase of PHRASES) expect(phrase).toMatch(/^[a-z]+( [a-z]+)*$/)
    expect(new Set(PHRASES).size).toBe(PHRASES.length)
  })
})

describe('Thin Ice', () => {
  const play = (count: number) => {
    const random = createRandom(5)
    const state = thinIce.create(seats(count), random)
    return { state, random, run: (seconds: number) => { for (let time = 0; time < seconds; time += TICK_SECONDS) thinIce.tick(state, TICK_SECONDS, random) } }
  }
  const standOn = (state: ReturnType<typeof play>['state'], index: number, isTrue: boolean) => {
    Object.assign(state.players[index]!, { x: isTrue ? -0.5 : 0.5, toX: isTrue ? -0.5 : 0.5 })
  }

  it('keeps the answer secret until the time is up', () => {
    const { state, run } = play(3)
    run(GATHER_SECONDS + 0.1)
    expect(state.phase).toBe('question')
    expect(thinIce.view(state).answer).toBeNull()
    expect(JSON.stringify(thinIce.view(state))).not.toContain('isTrue')
    run(state.left + 0.1)
    expect(thinIce.view(state).answer).toBe(state.deck[0]!.isTrue)
  })
  it('drops those on the wrong side and ends with the last one dry', () => {
    const { state, run } = play(3)
    run(GATHER_SECONDS + 0.1)
    const { isTrue } = state.deck[0]!
    standOn(state, 0, isTrue); standOn(state, 1, !isTrue); standOn(state, 2, !isTrue)
    run(state.left + 0.1)
    expect(state.players.map(({ isOut }) => isOut)).toEqual([false, true, true])
    run(4)
    expect(thinIce.placings(state)?.map(({ id, place }) => [id, place])).toEqual([['p0', 1], ['p1', 2], ['p2', 2]])
  })
  it('holds the ice when everyone is wrong', () => {
    const { state, run } = play(2)
    run(GATHER_SECONDS + 0.1)
    standOn(state, 0, !state.deck[0]!.isTrue); standOn(state, 1, !state.deck[0]!.isTrue)
    run(state.left + 0.1)
    expect(state.isMercy).toBe(true)
    expect(state.players.some(({ isOut }) => isOut)).toBe(false)
  })
  it('freezes feet once the answer shows, and ignores nonsense', () => {
    const { state, run } = play(2)
    run(GATHER_SECONDS + 0.1)
    thinIce.input(state, 'p0', { x: Number.NaN, y: 0 })
    thinIce.input(state, 'p0', { x: 99, y: -99 })
    expect(state.players[0]).toMatchObject({ toX: 0.96, toY: 0.03 })
    run(state.left + 0.1)
    const before = state.players[0]!.x
    thinIce.input(state, 'p0', { x: -0.9, y: 0.5 })
    run(1)
    expect(state.players[0]!.x).toBe(before)
  })
})

describe('Hot Air', () => {
  it('climbs with right letters, leaks with wrong ones, and lands someone in the clouds', () => {
    const random = createRandom(9)
    const state = hotAir.create(seats(2), random)
    const run = (seconds: number) => { for (let time = 0; time < seconds; time += TICK_SECONDS) hotAir.tick(state, TICK_SECONDS, random) }
    hotAir.input(state, 'p0', { letter: state.phrases[0]![0]! })
    expect(state.players[0]!.typed).toBe(0) // Not before the start.
    run(READY_SECONDS + 0.1)
    const start = state.players[0]!.height
    hotAir.input(state, 'p0', { letter: state.phrases[0]![0]!.toUpperCase() })
    expect(state.players[0]!.height).toBeGreaterThan(start)
    hotAir.input(state, 'p0', { letter: '#' })
    expect(state.players[0]!.height).toBeLessThan(start)
    expect(state.players[0]!.typed).toBe(1)
    while (state.players[0]!.arrivedAt === null) hotAir.input(state, 'p0', { letter: state.phrases[state.players[0]!.phrase]![state.players[0]!.typed]! })
    expect(state.players[0]!.height).toBe(CLOUDS)
    run(60)
    expect(state.players[1]!.splashedAt).not.toBeNull()
    expect(hotAir.placings(state)?.map(({ id }) => id)).toEqual(['p0', 'p1'])
  })
})

describe('rooms full of bots', () => {
  const playOut = (gameId: 'thin-ice' | 'hot-air', seed: number) => {
    const room = createRoom({ gameId, player: me, seed })
    let ticks = 0
    while (!room.placings() && ticks < 10_000) { room.advance(); ticks += 1 }
    return { room, seconds: ticks * TICK_SECONDS, placings: room.placings() }
  }
  it('always finishes, places everyone, and lasts a sensible time', () => {
    for (const gameId of ['thin-ice', 'hot-air'] as const) {
      const lengths = Array.from({ length: 40 }, (_, seed) => {
        const { room, seconds, placings } = playOut(gameId, seed)
        expect(placings).toHaveLength(room.seats.length)
        expect(placings![0]!.place).toBe(1)
        return seconds
      }).sort((first, second) => first - second)
      expect(lengths[0]).toBeGreaterThan(20)
      expect(lengths.at(-1)).toBeLessThan(ICE_ROUNDS * 13)
      console.log(gameId, 'seconds: shortest', lengths[0], 'middle', lengths[20], 'longest', lengths.at(-1))
    }
  })
  it('plays the same game from the same seed', () => {
    expect(playOut('thin-ice', 3).placings).toEqual(playOut('thin-ice', 3).placings)
  })
})

describe('progress', () => {
  it('moves the Brain score with answers and keeps it in range', () => {
    expect(brainChange(100, { right: 5, wrong: 1 })).toBe(10)
    expect(brainChange(LOWEST_BRAIN, { right: 0, wrong: 9 })).toBe(0)
    expect(brainChange(HIGHEST_BRAIN, { right: 9, wrong: 0 })).toBe(0)
    expect(typingBrainChange(100, { id: 'p', place: 1, right: 100, wrong: 0 })).toBeGreaterThan(0)
    expect(typingBrainChange(100, { id: 'p', place: 8, right: 60, wrong: 40 })).toBeLessThan(0)
  })
  it('pays more for beating more', () => {
    expect(coinsFor(1, 32)).toBe(40)
    expect(coinsFor(32, 32)).toBe(5)
    expect(rank([{ id: 'a', score: 1, right: 0, wrong: 0 }, { id: 'b', score: 1, right: 0, wrong: 0 }]).map(({ place }) => place)).toEqual([1, 1])
  })
  it('knows a real look from a broken one', () => {
    expect(isLook(randomLook(createRandom(1)))).toBe(true)
    expect(isLook({ ...FIRST_LOOK, hat: 'jetpack' })).toBe(false)
    expect(isLook(null)).toBe(false)
  })
})
