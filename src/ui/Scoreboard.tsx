import type { OddView } from '../game/oddDuck.ts'
import type { Seat } from '../game/rules.ts'

/** The leaders, plus the player if they are further down. */
export function Scoreboard({ view, seats, playerId }: { view: OddView; seats: readonly Seat[]; playerId: string }) {
  const order = [...view.players].sort((first, second) => second.score - first.score).map((player, index) => ({ ...player, place: index + 1 }))
  const shown = order.filter(({ id, place }) => place <= 6 || id === playerId)
  return (
    <ol className="scores" aria-label="Scores">
      {shown.map(({ id, place, score, foundAt }) => (
        <li key={id} value={place} className={id === playerId ? 'is-you' : undefined}>
          <span>{place}</span><b>{seats.find((seat) => seat.id === id)?.name}</b>
          <i aria-label={foundAt === null ? undefined : 'found it'}>{foundAt === null ? '' : '✓'}</i><em>{score}</em>
        </li>
      ))}
    </ol>
  )
}
