import { useState, type PointerEvent } from 'react'
import { createOddScene } from '../art/oddScene.ts'
import type { OddView } from '../game/oddDuck.ts'
import type { RoomConnection } from '../net/connection.ts'
import { Scoreboard } from './Scoreboard.tsx'
import { useCanvas } from './useCanvas.ts'

export function OddDuckGame({ room, view }: { room: RoomConnection; view: OddView }) {
  const [scene] = useState(createOddScene)
  const canvasRef = useCanvas((frame) => scene.draw({ ...frame, view: room.view() as OddView, seats: room.seats, playerId: room.playerId }))
  const guess = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const cell = scene.at(event.clientX - box.left, event.clientY - box.top)
    if (cell !== null) room.send({ cell })
  }
  const own = view.players.find(({ id }) => id === room.playerId)
  const message = view.phase === 'ready' ? 'One of them is different. Tap it before the others do.'
    : view.phase !== 'look' ? (own?.foundAt == null ? 'There it is!' : `Got it in ${own.foundAt.toFixed(1)} seconds!`)
      : own?.foundAt != null ? 'Found it! Waiting for the others.' : own && own.dazed > 0 ? 'Not that one. Hold on a moment.' : 'Which one is different?'
  return (
    <>
      <canvas ref={canvasRef} className="stage" onPointerDown={guess} aria-label="A crowd of creatures. One is different. Tap it." />
      <div className="question">
        <p className="round">{view.phase === 'ready' ? 'Get ready' : `Round ${view.round + 1} of ${view.rounds}`}</p>
        <p className="statement" role="status">{message}</p>
        <div className={`timer ${view.phase === 'look' && view.left < 3 ? 'is-urgent' : ''}`}><i style={{ scale: `${view.phase === 'over' ? 0 : view.left / view.total} 1` }} /></div>
      </div>
      <Scoreboard view={view} seats={room.seats} playerId={room.playerId} />
    </>
  )
}
