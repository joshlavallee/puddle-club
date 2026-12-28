import { useEffect, useState, type PointerEvent } from 'react'
import { createSongScene } from '../art/songScene.ts'
import { LANTERNS, type SongView } from '../game/lanternSong.ts'
import type { RoomConnection } from '../net/connection.ts'
import { useCanvas } from './useCanvas.ts'

export function LanternSongGame({ room, view }: { room: RoomConnection; view: SongView }) {
  const [scene] = useState(createSongScene)
  const canvasRef = useCanvas((frame) => scene.draw({ ...frame, view: room.view() as SongView, seats: room.seats, playerId: room.playerId }))
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const lantern = Number(event.key) - 1
      if (!event.repeat && Number.isInteger(lantern) && lantern >= 0 && lantern < LANTERNS) room.send({ lantern })
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [room])
  const touch = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const lantern = scene.at(event.clientX - box.left, event.clientY - box.top)
    if (lantern !== null) room.send({ lantern })
  }
  const own = view.players.find(({ id }) => id === room.playerId)
  const isIn = own !== undefined && own.candles > 0
  const message = view.phase === 'ready' ? 'Watch the lanterns, then play the tune back.'
    : view.phase === 'listen' ? 'Watch and listen'
      : own?.result === 'right' ? 'Perfect!'
        : own?.result === 'wrong' && own.outRound === null ? 'Not quite. You lose a candle.'
          : !isIn ? 'Your candles are out. Enjoy the music.'
            : `Your turn: ${own.played} of ${view.length}`
  const isTimed = view.phase === 'repeat'
  return (
    <>
      <canvas ref={canvasRef} className="stage" onPointerDown={touch} aria-label="Five lanterns. Tap them, or press 1 to 5, to play the tune back." />
      <div className="question">
        <p className="round">{view.phase === 'ready' ? 'Get ready' : `Round ${view.round + 1} · ${view.length} notes`}</p>
        <p className="statement" role="status">{message}</p>
        {/* Kept in place while the tune plays, so the panel does not jump. */}
        <div className={`timer ${isTimed && view.left < 3 ? 'is-urgent' : ''}`}><i style={{ scale: `${isTimed ? view.left / view.total : 0} 1` }} /></div>
      </div>
    </>
  )
}
