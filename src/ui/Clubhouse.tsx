import { useState, type PointerEvent } from 'react'
import { createLobbyScene } from '../art/lobbyScene.ts'
import { GAMES, type GameId } from '../game/games.ts'
import { createLobby } from '../game/lobby.ts'
import type { Profile } from '../game/profile.ts'
import { createRandom } from '../game/random.ts'
import { useCanvas } from './useCanvas.ts'

interface Props { profile: Profile; onPlay(gameId: GameId, seats: number): void; onEdit(): void }

const SIZES: Record<GameId, number[]> = { 'thin-ice': [8, 16, 32], 'hot-air': [4, 8] }

export function Clubhouse({ profile, onPlay, onEdit }: Props) {
  const [{ scene, lobby }] = useState(() => ({
    scene: createLobbyScene(),
    lobby: createLobby({ id: 'you', name: profile.name, look: profile.look }, 11, createRandom(Date.now())),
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
  return (
    <div className="club">
      <header className="bar">
        <h1 className="logo">Puddle Club</h1>
        <dl className="purse">
          <div><dt>Brain</dt><dd>{profile.brain}</dd></div>
          <div><dt>Coins</dt><dd>{profile.coins}</dd></div>
        </dl>
        <button type="button" className="button quiet" onClick={onEdit}>My creature</button>
      </header>
      <canvas ref={canvasRef} className="stage" onPointerDown={walk} onPointerMove={walk} aria-label="The clubhouse. Tap the floor to walk about." />
      <section className="rooms" aria-label="Games">
        {(Object.keys(GAMES) as GameId[]).map((gameId) => <GameCard key={gameId} gameId={gameId} onPlay={onPlay} />)}
      </section>
    </div>
  )
}

function GameCard({ gameId, onPlay }: { gameId: GameId; onPlay: Props['onPlay'] }) {
  const sizes = SIZES[gameId]
  const [size, setSize] = useState(sizes.at(-1) ?? 8)
  const { name, blurb } = GAMES[gameId]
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
