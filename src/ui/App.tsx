import { useState } from 'react'
import type { GameId } from '../game/games.ts'
import { collect, readProfile, rewardFor, type Profile, type Reward } from '../game/profile.ts'
import type { RoomConnection } from '../net/connection.ts'
import { joinLocalRoom } from '../net/localRoom.ts'
import { Clubhouse } from './Clubhouse.tsx'
import { CreatureMaker } from './CreatureMaker.tsx'
import { cuesFor } from './cues.ts'
import { GameScreen } from './GameScreen.tsx'
import { playSound } from './sound.ts'

const SAVE_KEY = 'puddle-club'
const PLAYER_ID = 'you'

const load = () => {
  try { return readProfile(localStorage.getItem(SAVE_KEY)) } catch { return readProfile(null) }
}
const save = (profile: Profile) => {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(profile)) } catch { /* Private browsing: play on without saving. */ }
}

export function App() {
  const [profile, setProfile] = useState(load)
  const [screen, setScreen] = useState<'club' | 'maker'>('club')
  const [room, setRoom] = useState<RoomConnection | null>(null)
  const [reward, setReward] = useState<Reward | null>(null)

  const update = (next: Profile) => {
    setProfile(next)
    save(next)
  }
  const play = (gameId: GameId, seats: number) => {
    room?.leave()
    const joined = joinLocalRoom({ gameId, seats, seed: Math.floor(Math.random() * 2 ** 32), player: { id: PLAYER_ID, name: profile.name, look: profile.look } })
    let before = joined.view()
    joined.subscribe(() => {
      const after = joined.view()
      // Skipping ahead changes everything at once, which would be a din.
      if (!joined.placings()) cuesFor(before, after, PLAYER_ID).forEach(playSound)
      before = after
    })
    // Nothing else changes the profile while a game is on, so the one from the start is still right at the end.
    const stop = joined.subscribe(() => {
      const placing = joined.placings()?.find(({ id }) => id === PLAYER_ID)
      if (!placing) return
      stop()
      const earned = rewardFor(profile, gameId, placing, joined.seats.length)
      playSound(earned.place === 1 ? 'win' : 'finish')
      setReward(earned)
      update(collect(profile, earned))
    })
    setReward(null)
    setRoom(joined)
  }
  const leave = () => {
    room?.leave()
    setRoom(null)
    setReward(null)
  }

  if (!profile.name || screen === 'maker') {
    return <CreatureMaker profile={profile} onDone={(next) => { if (next.coins < profile.coins) playSound('coin'); update(next); setScreen('club') }} onCancel={profile.name ? () => setScreen('club') : undefined} />
  }
  if (room) return <GameScreen key={room.view().game + room.seats.map(({ name }) => name).join()} room={room} reward={reward} profile={profile} onAgain={() => play(room.gameId, room.seats.length)} onLeave={leave} />
  return <Clubhouse key={JSON.stringify(profile.look) + profile.name} profile={profile} onPlay={play} onEdit={() => setScreen('maker')} />
}
