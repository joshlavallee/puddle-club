import { useRef, useState, type FormEvent } from 'react'
import { createAirScene } from '../art/airScene.ts'
import type { AirView } from '../game/hotAir.ts'
import type { RoomConnection } from '../net/connection.ts'
import { useCanvas } from './useCanvas.ts'

export function HotAirGame({ room, view }: { room: RoomConnection; view: AirView }) {
  const [scene] = useState(createAirScene)
  const canvasRef = useCanvas((frame) => scene.draw({ ...frame, view: room.view() as AirView, seats: room.seats, playerId: room.playerId }))
  const boxRef = useRef<HTMLInputElement>(null)
  const seen = useRef('')

  /** Sends only what is new in the box. Phone keyboards may rewrite a whole word at once, so the text is compared, never cleared. */
  const type = (event: FormEvent<HTMLInputElement>) => {
    const text = event.currentTarget.value
    const added = text.startsWith(seen.current) ? text.slice(seen.current.length) : ''
    seen.current = text
    for (const letter of added) room.send({ letter })
  }
  const own = view.players.find(({ id }) => id === room.playerId)
  if (!own) return null
  const phrase = view.phrases[own.phrase % view.phrases.length] ?? ''
  const next = view.phrases[(own.phrase + 1) % view.phrases.length] ?? ''
  const isFlying = view.phase === 'flying' && own.arrivedAt === null && own.splashedAt === null
  return (
    <>
      <canvas ref={canvasRef} className="stage" onPointerDown={(event) => { event.preventDefault(); boxRef.current?.focus() }} aria-label="Balloons climbing from the pond to the clouds." />
      <p className="clock" role="timer">{view.phase === 'ready' ? `Take off in ${Math.ceil(view.left)}` : `${Math.ceil(view.left)}s`}</p>
      {/* The label makes the whole panel bring up a phone's keyboard. */}
      <label className="typing">
        <span className="caption">{own.arrivedAt !== null ? 'You reached the clouds!' : own.splashedAt !== null ? 'Splash! Back in the pond.' : <><span className="when-ready">Type this to climb</span><span className="when-away">Tap here to start typing</span></>}</span>
        <span className={`line ${isFlying || view.phase === 'ready' ? '' : 'is-idle'}`} key={own.leaks} data-leaked={own.leaks > 0}>
          <b>{phrase.slice(0, own.typed)}</b><mark>{phrase[own.typed]?.replace(' ', '␣')}</mark><span>{phrase.slice(own.typed + 1)}</span>
        </span>
        <span className="next">{next}</span>
        <input
          ref={boxRef} onInput={type} aria-label="Type the line here" readOnly={view.phase === 'over'}
          autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
          // eslint-disable-next-line jsx-a11y/no-autofocus -- The game is typing, and it starts within seconds.
          autoFocus
        />
      </label>
    </>
  )
}
