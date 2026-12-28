import type { GameView } from '../game/games.ts'
import type { SoundName } from './sound.ts'

/** Works out what should be heard from how the game has changed since the last look at it. */
export function cuesFor(before: GameView, after: GameView, playerId: string): SoundName[] {
  const cues: SoundName[] = []
  const isNewPhase = before.phase !== after.phase
  const second = (view: GameView) => Math.ceil(view.left)
  const isCountdown = !isNewPhase && second(before) !== second(after) && second(after) <= 3 && second(after) > 0

  if (after.game === 'thin-ice' && before.game === 'thin-ice') {
    const [was, is] = [before, after].map(({ players }) => players.find(({ id }) => id === playerId))
    if (isNewPhase && after.phase === 'question') cues.push('start')
    if (isNewPhase && after.phase === 'reveal') {
      cues.push('crack')
      if (after.players.some(({ isOut }, index) => isOut && !before.players[index]?.isOut)) cues.push('splash')
      if (is && !is.isOut && is.right > (was?.right ?? 0)) cues.push('right')
      if (is?.isOut && !was?.isOut) cues.push('wrong')
    }
    if (isCountdown && after.phase === 'question' && !is?.isOut) cues.push('tick')
  }
  if (after.game === 'odd-duck' && before.game === 'odd-duck') {
    const [was, is] = [before, after].map(({ players }) => players.find(({ id }) => id === playerId))
    if (after.phase === 'look' && (isNewPhase || before.round !== after.round)) cues.push('start')
    if (is && was && is.right > was.right) cues.push('right')
    if (is && was && is.wrong > was.wrong) cues.push('wrong')
    if (isCountdown && after.phase === 'look' && is?.foundAt === null) cues.push('tick')
  }
  if (after.game === 'lantern-song' && before.game === 'lantern-song') {
    const [was, is] = [before, after].map(({ players }) => players.find(({ id }) => id === playerId))
    if (after.note && (after.note.step !== before.note?.step || isNewPhase)) cues.push(`note${after.note.lantern}` as SoundName)
    if (is && was && is.touches > was.touches && is.touched !== null && is.result !== 'wrong') cues.push(`note${is.touched}` as SoundName)
    if (is?.result && !was?.result) cues.push(is.result)
    if (isCountdown && after.phase === 'repeat' && is && !is.result && is.candles > 0) cues.push('tick')
  }
  if (after.game === 'hot-air' && before.game === 'hot-air') {
    const [was, is] = [before, after].map(({ players }) => players.find(({ id }) => id === playerId))
    if (isNewPhase && after.phase === 'flying') cues.push('start')
    if (isCountdown && after.phase === 'ready') cues.push('tick')
    if (is && was) {
      if (is.phrase > was.phrase) cues.push('phrase')
      else if (is.right > was.right) cues.push('letter')
      if (is.leaks > was.leaks) cues.push('leak')
      if (is.arrivedAt !== null && was.arrivedAt === null) cues.push('right')
      if (is.splashedAt !== null && was.splashedAt === null) cues.push('splash')
    }
  }
  return cues
}
