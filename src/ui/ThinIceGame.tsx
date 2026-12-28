import { useEffect, useState, type PointerEvent } from 'react'
import { createIceScene } from '../art/iceScene.ts'
import type { IceView } from '../game/thinIce.ts'
import type { RoomConnection } from '../net/connection.ts'
import { useCanvas } from './useCanvas.ts'

const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
}
const latest = (room: RoomConnection) => room.view() as IceView

export function ThinIceGame({ room, view }: { room: RoomConnection; view: IceView }) {
  const [scene] = useState(createIceScene)
  const canvasRef = useCanvas((frame) => scene.draw({ ...frame, view: latest(room), seats: room.seats, playerId: room.playerId }))

  // Held keys run in that direction; letting go stops.
  useEffect(() => {
    const held = new Set<string>()
    const steer = () => {
      const own = latest(room).players.find(({ id }) => id === room.playerId)
      if (!own) return
      const [x, y] = [...held].reduce(([sumX, sumY], key) => [sumX + (KEYS[key]?.[0] ?? 0), sumY + (KEYS[key]?.[1] ?? 0)], [0, 0])
      room.send({ x: own.x + x * 0.3, y: own.y + y * 0.3 })
    }
    const nameOf = (event: KeyboardEvent) => (event.key.length === 1 ? event.key.toLowerCase() : event.key)
    const press = (event: KeyboardEvent) => {
      if (!KEYS[nameOf(event)] || event.metaKey || event.ctrlKey || event.altKey) return
      event.preventDefault()
      held.add(nameOf(event))
      steer()
    }
    const release = (event: KeyboardEvent) => { if (held.delete(nameOf(event))) steer() }
    const forget = () => held.clear()
    const stop = room.subscribe(() => { if (held.size > 0) steer() })
    window.addEventListener('keydown', press)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', forget)
    return () => {
      stop()
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', forget)
    }
  }, [room])

  const run = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.type === 'pointermove' && event.buttons === 0) return
    const box = event.currentTarget.getBoundingClientRect()
    room.send(scene.toIce(event.clientX - box.left, event.clientY - box.top, box.width, box.height))
  }
  const own = view.players.find(({ id }) => id === room.playerId)
  const dry = view.players.filter(({ isOut }) => !isOut).length
  const verdict = view.answer === null ? null
    : view.isMercy ? 'Everyone was wrong. The ice holds!'
      : own?.isOut ? (own.outRound === view.round ? 'Splash! You fell in.' : 'You are watching from the water.') : 'You are safe!'
  return (
    <>
      <canvas ref={canvasRef} className="stage" onPointerDown={run} onPointerMove={run} aria-label="The ice. Left is true, right is false. Use the arrow keys, or tap where to run." />
      <div className="question">
        <p className="round">{view.phase === 'gather' ? 'Get ready' : `Question ${view.round + 1} of ${view.rounds}`} · {dry} dry</p>
        <p className="statement" role="status">{view.phase === 'gather' ? 'Left is true, right is false. Tap or use the arrow keys to run.' : view.statement}</p>
        {view.answer === null
          ? <div className={`timer ${view.phase === 'question' && view.left < 2.5 ? 'is-urgent' : ''}`}><i style={{ scale: `${view.left / view.total} 1` }} /></div>
          : <p className="verdict" role="status"><b>{view.answer ? 'True' : 'False'}.</b> {view.note} <em>{verdict}</em></p>}
      </div>
    </>
  )
}
