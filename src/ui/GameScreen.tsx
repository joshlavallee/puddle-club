import { useSyncExternalStore } from 'react'
import { GAMES, type GameView } from '../game/games.ts'
import type { Profile, Reward } from '../game/profile.ts'
import type { RoomConnection } from '../net/connection.ts'
import { HotAirGame } from './HotAirGame.tsx'
import { LanternSongGame } from './LanternSongGame.tsx'
import { OddDuckGame } from './OddDuckGame.tsx'
import { Results } from './Results.tsx'
import { SoundButton } from './SoundButton.tsx'
import { ThinIceGame } from './ThinIceGame.tsx'

interface Props { room: RoomConnection; reward: Reward | null; profile: Profile; onAgain(): void; onLeave(): void }

export function GameScreen({ room, reward, profile, onAgain, onLeave }: Props) {
  const view = useSyncExternalStore(room.subscribe, room.view)
  const isDone = isFinished(view, room.playerId)
  return (
    <div className="game">
      {view.game === 'thin-ice' && <ThinIceGame room={room} view={view} />}
      {view.game === 'odd-duck' && <OddDuckGame room={room} view={view} />}
      {view.game === 'lantern-song' && <LanternSongGame room={room} view={view} />}
      {view.game === 'hot-air' && <HotAirGame room={room} view={view} />}
      <button type="button" className="button quiet leave" onClick={onLeave} aria-label={`Leave ${GAMES[room.gameId].name}`}>Leave</button>
      <SoundButton />
      {isDone && !reward && room.skipToEnd && <button type="button" className="button skip" onClick={room.skipToEnd}>Skip to the end</button>}
      {reward && <Results room={room} reward={reward} profile={profile} onAgain={onAgain} onLeave={onLeave} />}
    </div>
  )
}

/** True once there is nothing left for this player to do but watch. */
function isFinished(view: GameView, playerId: string): boolean {
  if (view.game === 'thin-ice') return view.players.some(({ id, isOut }) => id === playerId && isOut)
  if (view.game === 'lantern-song') return view.players.some(({ id, candles }) => id === playerId && candles === 0)
  if (view.game === 'hot-air') return view.players.some(({ id, arrivedAt, splashedAt }) => id === playerId && (arrivedAt !== null || splashedAt !== null))
  return false
}
