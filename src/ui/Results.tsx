import { drawCreature } from '../art/creature.ts'
import type { Profile, Reward } from '../game/profile.ts'
import type { Seat } from '../game/rules.ts'
import type { RoomConnection } from '../net/connection.ts'
import { useCanvas } from './useCanvas.ts'

interface Props { room: RoomConnection; reward: Reward; profile: Profile; onAgain(): void; onLeave(): void }

const ordinal = (place: number) => {
  const ending = place % 100 >= 11 && place % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][place % 10] ?? 'th')
  return `${place}${ending}`
}

export function Results({ room, reward, profile, onAgain, onLeave }: Props) {
  const placings = room.placings() ?? []
  const seatOf = (id: string) => room.seats.find((seat) => seat.id === id)
  const winners = placings.filter(({ place }) => place === 1).flatMap(({ id }) => seatOf(id) ?? [])
  const isWinner = reward.place === 1
  return (
    <section className="results" role="dialog" aria-label="Results">
      <Winners seats={winners.slice(0, 5)} />
      <h2>{isWinner ? (winners.length > 1 ? 'You share the win!' : 'You win!') : `You came ${ordinal(reward.place)}`}</h2>
      <p>{isWinner ? `Out of ${reward.players} players.` : `${winners.slice(0, 3).map(({ name }) => name).join(', ')}${winners.length > 3 ? ` and ${winners.length - 3} more` : ''} won, out of ${reward.players} players.`}</p>
      <dl className="earned">
        <div><dt>Coins</dt><dd>+{reward.coins}</dd><dd className="total">{profile.coins} now</dd></div>
        <div><dt>Brain</dt><dd>{reward.brain >= 0 ? '+' : '−'}{Math.abs(reward.brain)}</dd><dd className="total">{profile.brain} now</dd></div>
      </dl>
      <div className="results-actions">
        <button type="button" className="button" onClick={onAgain}>Play again</button>
        <button type="button" className="button quiet" onClick={onLeave}>Clubhouse</button>
      </div>
    </section>
  )
}

function Winners({ seats }: { seats: Seat[] }) {
  const canvasRef = useCanvas(({ pen, width, height, time, isCalm }) => {
    pen.clearRect(0, 0, width, height)
    const gap = Math.min(width / (seats.length + 0.5), height)
    seats.forEach(({ look }, index) => drawCreature(pen, look, width / 2 + (index - (seats.length - 1) / 2) * gap, height * 0.94, Math.min(height * 0.5, gap * 0.7), { mood: isCalm ? 'idle' : 'cheer', time, facing: 1 }, index))
  })
  return <canvas ref={canvasRef} className="winners" aria-hidden="true" />
}
