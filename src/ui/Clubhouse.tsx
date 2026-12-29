import { useEffect, useState, type PointerEvent } from 'react'
import { createLobbyScene, LOBBY_BLOCKS, paintBackdropPreview } from '../art/lobbyScene.ts'
import { BACKDROPS, type BackdropId } from '../game/backdrops.ts'
import { GAMES, type GameId } from '../game/games.ts'
import { createLobby } from '../game/lobby.ts'
import type { Profile } from '../game/profile.ts'
import { createRandom } from '../game/random.ts'
import { startMusic } from './sound.ts'
import { SoundButton } from './SoundButton.tsx'
import { useCanvas } from './useCanvas.ts'

interface Props { profile: Profile; onPlay(gameId: GameId, seats: number): void; onStore(): void; onBackdrop(backdrop: BackdropId): void }

export function Clubhouse({ profile, onPlay, onStore, onBackdrop }: Props) {
  useEffect(startMusic, [])
  return (
    <div className="club">
      <header className="bar">
        <h1 className="logo">Puddle Club</h1>
        <dl className="purse">
          <div><dt>Brain</dt><dd>{profile.brain}</dd></div>
          <div><dt>Coins</dt><dd>{profile.coins.toLocaleString()}</dd></div>
        </dl>
        <SoundButton />
        <button type="button" className="button" onClick={onStore}>Store</button>
      </header>
      <div className="lounge">
        <Lounge key={profile.backdrop} profile={profile} />
        <button type="button" className="button quiet change-room" popoverTarget="room-picker">Change room</button>
        <div id="room-picker" className="room-picker" popover="auto" aria-label="Rooms">
          {BACKDROPS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={id === profile.backdrop} popoverTarget="room-picker" popoverTargetAction="hide" onClick={() => onBackdrop(id)}>
              <BackdropPreview backdrop={id} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>
      <section className="rooms" aria-label="Games">
        {(Object.keys(GAMES) as GameId[]).map((gameId) => <GameCard key={gameId} gameId={gameId} onPlay={onPlay} />)}
      </section>
    </div>
  )
}

/** The room everyone potters about in. Mounted afresh for each backdrop, since the furniture to walk round differs. */
function Lounge({ profile: { name, look, backdrop } }: { profile: Profile }) {
  const [{ scene, lobby }] = useState(() => ({
    scene: createLobbyScene(backdrop),
    lobby: createLobby({ id: 'you', name, look }, 11, createRandom(Date.now()), LOBBY_BLOCKS[backdrop]),
  }))
  const canvasRef = useCanvas((frame) => {
    lobby.tick(frame.delta)
    scene.draw({ ...frame, view: lobby, seats: [], playerId: 'you' })
  })
  const walk = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.type === 'pointermove' && event.buttons === 0) return
    const box = event.currentTarget.getBoundingClientRect()
    const { x, y } = scene.toFloor(event.clientX - box.left, event.clientY - box.top, box.width, box.height)
    lobby.walkTo(x, y)
  }
  return <canvas ref={canvasRef} className="stage" onPointerDown={walk} onPointerMove={walk} aria-label="The club. Tap the floor to walk about." />
}

const PREVIEW = { width: 150, height: 90 }
const paintPreview = (backdrop: BackdropId) => (canvas: HTMLCanvasElement | null) => {
  const pen = canvas?.getContext('2d')
  if (!pen) return
  pen.setTransform(2, 0, 0, 2, 0, 0)
  paintBackdropPreview(pen, backdrop, PREVIEW.width, PREVIEW.height)
}
const PREVIEW_PAINTERS = Object.fromEntries(BACKDROPS.map(({ id }) => [id, paintPreview(id)])) as Record<BackdropId, ReturnType<typeof paintPreview>>
const BackdropPreview = ({ backdrop }: { backdrop: BackdropId }) => <canvas ref={PREVIEW_PAINTERS[backdrop]} width={PREVIEW.width * 2} height={PREVIEW.height * 2} aria-hidden="true" />

function GameCard({ gameId, onPlay }: { gameId: GameId; onPlay: Props['onPlay'] }) {
  const { name, blurb, sizes, usual } = GAMES[gameId]
  const [size, setSize] = useState<number>(usual)
  return (
    <article className={`card ${gameId}`}>
      <h2>{name}</h2>
      <p>{blurb}</p>
      <div className="card-row">
        <div className="sizes" role="group" aria-label={`Players in ${name}`}>
          {sizes.map((option) => <button key={option} type="button" aria-pressed={option === size} onClick={() => setSize(option)}>{option}</button>)}
          <span>players</span>
        </div>
        <button type="button" className="button" onClick={() => onPlay(gameId, size)}>Play</button>
      </div>
    </article>
  )
}
