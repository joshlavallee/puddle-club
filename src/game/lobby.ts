import type { LobbyGuest } from '../art/types.ts'
import { createBots } from './bots.ts'
import { between, type Random } from './random.ts'
import type { Seat } from './rules.ts'

const STROLL = 0.16
/** Something standing on the floor that nobody can walk through, in the same units as the guests. */
export interface Block { x: number; y: number; radius: number }

interface Wanderer extends LobbyGuest { toX: number; toY: number; rest: number; isPlayer: boolean }

/** The clubhouse floor: everyone potters about, and the player walks where they are sent. */
export function createLobby(player: Seat, others: number, random: Random, blocks: readonly Block[] = []) {
  /** Moves a point that is inside a block to its nearest edge, sliding anyone who walks into it round the side. */
  const stepOut = (guest: { x: number; y: number }) => {
    for (const { x, y, radius } of blocks) {
      const distance = Math.hypot(guest.x - x, guest.y - y)
      if (distance >= radius) continue
      const [awayX, awayY] = distance > 1e-6 ? [(guest.x - x) / distance, (guest.y - y) / distance] : [0, 1]
      // The nudge along the edge keeps someone walking straight at the middle from getting stuck.
      guest.x = Math.min(Math.max(x + awayX * radius - awayY * 0.002, 0.03), 0.97)
      guest.y = Math.min(Math.max(y + awayY * radius + awayX * 0.002, 0.03), 0.97)
    }
  }

  const enter = ({ id, name, look }: Seat, isPlayer: boolean): Wanderer => {
    const x = isPlayer ? 0.5 : between(random, 0.06, 0.94)
    const y = isPlayer ? 0.62 : between(random, 0.05, 0.95)
    return { id, name, look, x, y, toX: x, toY: y, isWalking: false, facing: random() < 0.5 ? -1 : 1, rest: between(random, 0, 6), isPlayer }
  }
  const guests: Wanderer[] = [enter(player, true), ...createBots(others, random).map((bot) => enter(bot, false))]
  guests.forEach((guest) => {
    stepOut(guest)
    Object.assign(guest, { toX: guest.x, toY: guest.y })
  })
  return {
    guests,
    walkTo(x: number, y: number) {
      const own = guests[0]
      if (!own) return
      own.toX = Math.min(Math.max(x, 0.04), 0.96)
      own.toY = Math.min(Math.max(y, 0.04), 0.96)
      const goal = { x: own.toX, y: own.toY }
      stepOut(goal)
      Object.assign(own, { toX: goal.x, toY: goal.y })
    },
    tick(delta: number) {
      for (const guest of guests) {
        const awayX = guest.toX - guest.x
        const awayY = guest.toY - guest.y
        const distance = Math.hypot(awayX, awayY)
        guest.isWalking = distance > 0.004
        if (guest.isWalking) {
          const stride = Math.min(STROLL * (guest.isPlayer ? 2.2 : 1) * delta, distance)
          guest.x += (awayX / distance) * stride
          guest.y += (awayY / distance) * stride
          stepOut(guest)
          if (Math.abs(awayX) > 0.004) guest.facing = awayX < 0 ? -1 : 1
        } else if (!guest.isPlayer) {
          guest.rest -= delta
          if (guest.rest > 0) continue
          guest.rest = between(random, 2, 9)
          guest.toX = Math.min(Math.max(guest.x + between(random, -0.3, 0.3), 0.05), 0.95)
          guest.toY = Math.min(Math.max(guest.y + between(random, -0.35, 0.35), 0.05), 0.95)
          const goal = { x: guest.toX, y: guest.toY }
          stepOut(goal)
          Object.assign(guest, { toX: goal.x, toY: goal.y })
        }
      }
    },
  }
}
