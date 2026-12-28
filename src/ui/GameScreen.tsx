import { useSyncExternalStore } from 'react'
import { GAMES } from '../game/games.ts'
import type { Profile, Reward } from '../game/profile.ts'
import type { RoomConnection } from '../net/connection.ts'
import { HotAirGame } from './HotAirGame.tsx'
import { Results } from './Results.tsx'
import { ThinIceGame } from './ThinIceGame.tsx'

interface Props { room: RoomConnection; reward: Reward | null; profile: Profile; onAgain(): void; onLeave(): void }

export function GameScreen({ room, reward, profile, onAgain, onLeave }: Props) {
  const view = useSyncExternalStore(room.subscribe, room.view)
  const own = view.players.find(({ id }) => id === room.playerId)
  const isDone = own && ('isOut' in own ? own.isOut : own.arrivedAt !== null || own.splashedAt !== null)
  return (
    <div className="game">
      {view.game === 'thin-ice' ? <ThinIceGame room={room} view={view} /> : <HotAirGame room={room} view={view} />}
      <button type="button" className="button quiet leave" onClick={onLeave} aria-label={`Leave ${GAMES[room.gameId].name}`}>Leave</button>
      {isDone && !reward && room.skipToEnd && <button type="button" className="button skip" onClick={room.skipToEnd}>Skip to the end</button>}
      {reward && <Results room={room} reward={reward} profile={profile} onAgain={onAgain} onLeave={onLeave} />}
    </div>
  )
}
