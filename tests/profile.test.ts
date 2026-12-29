import { describe, expect, it } from 'vitest'
import { addPack, COIN_PACKS } from '../src/game/coinPacks.ts'
import { FIRST_LOOK, isLook, putOn, RARITIES, SLOT_NAMES, SLOTS } from '../src/game/creature.ts'
import { createLobby } from '../src/game/lobby.ts'
import { buy, collect, FIRST_PROFILE, owns, readProfile, rewardFor, surpriseLook, wear } from '../src/game/profile.ts'
import { createRandom } from '../src/game/random.ts'

describe('saved profile', () => {
  it('survives missing and damaged saves', () => {
    for (const text of [null, '', '{', '7', 'null', '[]']) expect(readProfile(text)).toEqual(FIRST_PROFILE)
    expect(readProfile('{"name":"Pip","coins":-4,"look":{"hat":"jetpack"},"owned":[1,"hat:crown"]}')).toEqual({ ...FIRST_PROFILE, name: 'Pip', owned: ['hat:crown'] })
    expect(readProfile(JSON.stringify({ ...FIRST_PROFILE, coins: 12 })).coins).toBe(12)
  })
  it('sells clothes once, and never on credit', () => {
    const bucket = { slot: 'hat', id: 'bucket' } as const
    expect(buy({ ...FIRST_PROFILE, coins: 59 }, bucket).owned).toEqual([])
    const bought = buy({ ...FIRST_PROFILE, coins: 70 }, bucket)
    expect(bought).toMatchObject({ coins: 10, owned: ['hat:bucket'] })
    expect(buy({ ...bought, coins: 500 }, bucket).coins).toBe(500)
    expect(buy({ ...FIRST_PROFILE, coins: 9999 }, { slot: 'hat', id: 'jetpack' }).coins).toBe(9999)
  })
  it('keeps only what is owned when leaving the store', () => {
    const profile = buy({ ...FIRST_PROFILE, coins: 60 }, { slot: 'eyes', id: 'sunglasses' })
    const tried = { ...FIRST_LOOK, hat: 'moon', eyes: 'sunglasses', tints: { ...FIRST_LOOK.tints, hat: 'rosegold', eyes: 'blue' } } as const
    expect(wear(profile, tried).look).toEqual({ ...FIRST_LOOK, eyes: 'sunglasses', tints: { ...FIRST_LOOK.tints, eyes: 'blue' } })
  })
  it('only surprises with owned things', () => {
    const random = createRandom(9)
    for (let round = 0; round < 200; round++) {
      const look = surpriseLook(FIRST_PROFILE, random)
      expect(isLook(look) && SLOT_NAMES.every((slot) => owns(FIRST_PROFILE, { slot, id: look[slot] }))).toBe(true)
    }
  })
  it('brings an older save up to date, moving the leaf cape to the back', () => {
    const old = { name: 'Pip', coins: 5, look: { body: 'newt', colour: 'moss', face: 'happy', hat: 'acorn', outfit: 'cape' }, owned: ['outfit:cape'] }
    const profile = readProfile(JSON.stringify(old))
    expect(profile).toMatchObject({ look: { body: 'newt', hat: 'acorn', outfit: 'none', back: 'cape', eyes: 'none' }, owned: ['back:cape'], backdrop: 'clubhouse' })
    expect(owns(profile, { slot: 'back', id: 'cape' })).toBe(true)
  })
  it('prices rarer things higher, in every slot', () => {
    for (const slot of SLOT_NAMES) {
      const prices = RARITIES.map(({ id }) => SLOTS[slot].filter(({ rarity }) => rarity === id).map(({ price }) => price))
      for (let step = 1; step < prices.length; step++) expect(Math.min(...prices[step]!)).toBeGreaterThan(Math.max(...prices[step - 1]!))
    }
  })
  it('offers fewer styles the rarer a thing is, and one extra at most for the rarest', () => {
    const most = { common: 7, uncommon: 5, rare: 3, epic: 2, legendary: 2 }
    for (const slot of SLOT_NAMES) {
      const items = SLOTS[slot].filter(({ id }) => id !== 'none')
      for (const { rarity, tints } of items) {
        expect(tints[0]).toBe('classic')
        expect(new Set(tints).size).toBe(tints.length)
        expect(tints.length).toBeLessThanOrEqual(most[rarity])
      }
      expect(new Set(items.map(({ tints }) => tints.join())).size).toBeGreaterThan(items.length / 2)
    }
  })
  it('never leaves a thing in a style it does not come in', () => {
    const red = putOn(FIRST_LOOK, 'hat', 'beanie', 'red')
    expect(putOn(red, 'hat', 'beret').tints.hat).toBe('red')
    expect(putOn(red, 'hat', 'fireflies').tints.hat).toBe('classic')
    expect(isLook({ ...FIRST_LOOK, hat: 'fireflies', tints: { ...FIRST_LOOK.tints, hat: 'red' } })).toBe(false)
  })
  it('adds a pack of coins', () => { expect(addPack(FIRST_PROFILE, COIN_PACKS[0]).coins).toBe(550) })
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
