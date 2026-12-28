import type { LobbyGuest } from '../art/types.ts'
import { createBots } from './bots.ts'
import { between, type Random } from './random.ts'
import type { Seat } from './rules.ts'

const STROLL = 0.16

interface Wanderer extends LobbyGuest { toX: number; toY: number; rest: number; isPlayer: boolean }

/** The clubhouse floor: everyone potters about, and the player walks where they are sent. */
export function createLobby(player: Seat, others: number, random: Random) {
  const enter = ({ id, name, look }: Seat, isPlayer: boolean): Wanderer => {
    const x = isPlayer ? 0.5 : between(random, 0.06, 0.94)
    const y = isPlayer ? 0.62 : between(random, 0.05, 0.95)
    return { id, name, look, x, y, toX: x, toY: y, isWalking: false, facing: random() < 0.5 ? -1 : 1, rest: between(random, 0, 6), isPlayer }
  }
  const guests = [enter(player, true), ...createBots(others, random).map((bot) => enter(bot, false))]
  return {
    guests,
    walkTo(x: number, y: number) {
      const own = guests[0]
      if (!own) return
      own.toX = Math.min(Math.max(x, 0.04), 0.96)
      own.toY = Math.min(Math.max(y, 0.04), 0.96)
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
          if (Math.abs(awayX) > 0.004) guest.facing = awayX < 0 ? -1 : 1
        } else if (!guest.isPlayer) {
          guest.rest -= delta
          if (guest.rest > 0) continue
          guest.rest = between(random, 2, 9)
          guest.toX = Math.min(Math.max(guest.x + between(random, -0.3, 0.3), 0.05), 0.95)
          guest.toY = Math.min(Math.max(guest.y + between(random, -0.35, 0.35), 0.05), 0.95)
        }
      }
    },
  }
}
