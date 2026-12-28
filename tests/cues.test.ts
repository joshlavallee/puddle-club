import { describe, expect, it } from 'vitest'
import { FIRST_LOOK } from '../src/game/creature.ts'
import { GAMES, type GameId } from '../src/game/games.ts'
import { createRoom } from '../src/net/localRoom.ts'
import { cuesFor } from '../src/ui/cues.ts'

/** Plays a room out and collects what the player would have heard. */
function listen(gameId: GameId) {
  const room = createRoom({ gameId, seed: 8, player: { id: 'you', name: 'You', look: FIRST_LOOK } })
  const heard: string[] = []
  let before = room.view()
  while (!room.placings()) {
    room.advance()
    heard.push(...cuesFor(before, room.view(), 'you'))
    before = room.view()
  }
  return heard
}

describe('sound cues', () => {
  it('gives every game something to hear, without a constant din', () => {
    for (const gameId of Object.keys(GAMES) as GameId[]) {
      const heard = listen(gameId)
      expect(heard.length, gameId).toBeGreaterThan(3)
      expect(heard.length, gameId).toBeLessThan(200)
    }
  })
  it('sounds the lantern tune note for note', () => {
    const notes = listen('lantern-song').filter((cue) => cue.startsWith('note'))
    const [first, second] = [notes.slice(0, 3), notes.slice(3, 7)]
    expect(second.slice(0, 3)).toEqual(first) // The next round starts with the same tune.
  })
  it('is quiet when nothing changes', () => {
    const room = createRoom({ gameId: 'thin-ice', seed: 1, player: { id: 'you', name: 'You', look: FIRST_LOOK } })
    expect(cuesFor(room.view(), room.view(), 'you')).toEqual([])
  })
})
