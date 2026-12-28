import { describe, expect, it } from 'vitest'
import { FIRST_LOOK } from '../src/game/creature.ts'
import { createLobby } from '../src/game/lobby.ts'
import { collect, FIRST_PROFILE, readProfile, rewardFor, unpaid, wear } from '../src/game/profile.ts'
import { createRandom } from '../src/game/random.ts'

describe('saved profile', () => {
  it('survives missing and damaged saves', () => {
    for (const text of [null, '', '{', '7', 'null', '[]']) expect(readProfile(text)).toEqual(FIRST_PROFILE)
    expect(readProfile('{"name":"Pip","coins":-4,"look":{"hat":"jetpack"},"owned":[1,"hat:crown"]}')).toEqual({ ...FIRST_PROFILE, name: 'Pip', owned: ['hat:crown'] })
    expect(readProfile(JSON.stringify({ ...FIRST_PROFILE, coins: 12 })).coins).toBe(12)
  })
  it('sells clothes once, and never on credit', () => {
    const wanted = { ...FIRST_LOOK, hat: 'bucket', outfit: 'raincoat' } as const
    expect(wear(FIRST_PROFILE, wanted)).toBe(FIRST_PROFILE)
    const dressed = wear({ ...FIRST_PROFILE, coins: 130 }, wanted)
    expect(dressed).toMatchObject({ coins: 10, look: wanted })
    expect(unpaid(dressed, wanted)).toEqual([])
    expect(wear(dressed, wanted).coins).toBe(10)
  })
  it('pays out a win', () => {
    const reward = rewardFor(FIRST_PROFILE, 'thin-ice', { id: 'you', place: 1, right: 6, wrong: 0 }, 32)
    expect(collect(FIRST_PROFILE, reward)).toMatchObject({ coins: 90, brain: 118, played: 1, won: 1 })
  })
})

describe('the clubhouse floor', () => {
  it('walks the player where they are sent and keeps everyone inside', () => {
    const lobby = createLobby({ id: 'you', name: 'Pip', look: FIRST_LOOK }, 11, createRandom(4))
    lobby.walkTo(5, 0.2)
    for (let step = 0; step < 3000; step++) lobby.tick(1 / 30)
    expect(lobby.guests[0]).toMatchObject({ isWalking: false, facing: 1 })
    expect(lobby.guests[0]!.x).toBeCloseTo(0.96, 1)
    for (const { x, y } of lobby.guests) expect(Math.min(x, y, 1 - x, 1 - y)).toBeGreaterThan(0)
  })
  it('walks everyone round the furniture, never through it', () => {
    const table = { x: 0.5, y: 0.4, radius: 0.1 }
    const lobby = createLobby({ id: 'you', name: 'Pip', look: FIRST_LOOK }, 11, createRandom(4), [table])
    lobby.walkTo(0.5, 0.1)
    for (let step = 0; step < 3000; step++) {
      lobby.tick(1 / 30)
      for (const { x, y } of lobby.guests) expect(Math.hypot(x - table.x, y - table.y)).toBeGreaterThan(table.radius - 0.001)
    }
    expect(lobby.guests[0]!.y).toBeCloseTo(0.1, 1)
  })
})
