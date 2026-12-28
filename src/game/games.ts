import { hotAir, AIR_SEATS, type AirInput, type AirView } from './hotAir.ts'
import { thinIce, ICE_SEATS, type IceInput, type IceView } from './thinIce.ts'

export type GameId = 'thin-ice' | 'hot-air'
export type GameInput = IceInput | AirInput
export type GameView = IceView | AirView

export const GAMES = {
  'thin-ice': { rules: thinIce, name: 'Thin Ice', seats: ICE_SEATS, blurb: 'True or false? Pick a side before the ice cracks.' },
  'hot-air': { rules: hotAir, name: 'Hot Air', seats: AIR_SEATS, blurb: 'Type to climb. Every mistake lets air out.' },
} as const
