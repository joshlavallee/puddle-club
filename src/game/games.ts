import { hotAir, AIR_SEATS, type AirInput, type AirView } from './hotAir.ts'
import { lanternSong, SONG_SEATS, type SongInput, type SongView } from './lanternSong.ts'
import { oddDuck, ODD_SEATS, type OddInput, type OddView } from './oddDuck.ts'
import { thinIce, ICE_SEATS, type IceInput, type IceView } from './thinIce.ts'

export type GameId = 'thin-ice' | 'odd-duck' | 'lantern-song' | 'hot-air'
export type GameInput = IceInput | AirInput | OddInput | SongInput
export type GameView = IceView | AirView | OddView | SongView

/** `sizes` are the rooms on offer; `usual` is the one chosen to begin with. */
export const GAMES = {
  'thin-ice': { rules: thinIce, name: 'Thin Ice', seats: ICE_SEATS, sizes: [8, 16, ICE_SEATS], usual: 16, blurb: 'True or false? Pick a side before the ice cracks.' },
  'odd-duck': { rules: oddDuck, name: 'Odd Duck', seats: ODD_SEATS, sizes: [4, ODD_SEATS], usual: ODD_SEATS, blurb: 'One of them is different. Spot it first.' },
  'lantern-song': { rules: lanternSong, name: 'Lantern Song', seats: SONG_SEATS, sizes: [4, SONG_SEATS], usual: SONG_SEATS, blurb: 'Watch the lanterns, then play the tune back.' },
  'hot-air': { rules: hotAir, name: 'Hot Air', seats: AIR_SEATS, sizes: [4, AIR_SEATS], usual: AIR_SEATS, blurb: 'Type to climb. Every mistake lets air out.' },
} as const
