/** Every sound is made on the spot from simple waves and noise, so there is nothing to download. */
export type SoundName =
  | 'tap' | 'start' | 'tick' | 'crack' | 'splash' | 'right' | 'wrong' | 'win' | 'finish' | 'letter' | 'leak' | 'phrase' | 'coin'
  | 'note0' | 'note1' | 'note2' | 'note3' | 'note4'

const SAVE_KEY = 'puddle-club-sound'
/** One soft bell for each lantern, far enough apart to tell by ear. */
const LANTERN_NOTES = [262, 330, 392, 494, 587]
let context: AudioContext | null = null
let output: GainNode | null = null
let isOn = true
try { isOn = localStorage.getItem(SAVE_KEY) !== 'off' } catch { /* Private browsing: sound on. */ }
const listeners = new Set<() => void>()

/** Browsers only allow sound after a press, so the first press anywhere wakes it. */
export function wakeSound() {
  if (!isOn) return
  if (!context) {
    context = new AudioContext()
    output = context.createGain()
    output.gain.value = 0.5
    output.connect(context.destination)
  }
  if (context.state === 'suspended') void context.resume()
}
export const sound = {
  isOn: () => isOn,
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  toggle() {
    isOn = !isOn
    try { localStorage.setItem(SAVE_KEY, isOn ? 'on' : 'off') } catch { /* Not saved. */ }
    if (isOn) wakeSound()
    else void context?.suspend()
    listeners.forEach((listener) => listener())
  },
}

interface Tone { from: number; to?: number; length: number; volume: number; shape?: OscillatorType; delay?: number }
function tone({ from, to = from, length, volume, shape = 'sine', delay = 0 }: Tone) {
  if (!context || !output) return
  const start = context.currentTime + delay
  const wave = context.createOscillator()
  const level = context.createGain()
  wave.type = shape
  wave.frequency.setValueAtTime(from, start)
  wave.frequency.exponentialRampToValueAtTime(to, start + length)
  level.gain.setValueAtTime(0.0001, start)
  level.gain.exponentialRampToValueAtTime(volume, start + 0.008)
  level.gain.exponentialRampToValueAtTime(0.0001, start + length)
  wave.connect(level).connect(output)
  wave.start(start)
  wave.stop(start + length + 0.02)
}

let hiss: AudioBuffer | null = null
/** A burst of noise through a filter that slides: water, ice and air, depending on where it slides. */
function noise(from: number, to: number, length: number, volume: number, delay = 0) {
  if (!context || !output) return
  if (!hiss) {
    hiss = context.createBuffer(1, context.sampleRate, context.sampleRate)
    const samples = hiss.getChannelData(0)
    for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1
  }
  const start = context.currentTime + delay
  const source = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const level = context.createGain()
  source.buffer = hiss
  source.loop = true
  filter.type = 'bandpass'
  filter.Q.value = 1.2
  filter.frequency.setValueAtTime(from, start)
  filter.frequency.exponentialRampToValueAtTime(to, start + length)
  level.gain.setValueAtTime(volume, start)
  level.gain.exponentialRampToValueAtTime(0.0001, start + length)
  source.connect(filter).connect(level).connect(output)
  source.start(start, Math.random() * 0.5)
  source.stop(start + length)
}

const bell = (pitch: number, volume = 0.3, length = 0.7, delay = 0) => {
  tone({ from: pitch, length, volume, shape: 'triangle', delay })
  tone({ from: pitch * 2.99, length: length * 0.4, volume: volume * 0.2, delay })
}

const SOUNDS: Record<SoundName, () => void> = {
  tap: () => tone({ from: 420, to: 640, length: 0.07, volume: 0.16 }),
  start: () => [330, 440, 660].forEach((pitch, index) => bell(pitch, 0.22, 0.3, index * 0.11)),
  tick: () => tone({ from: 900, to: 700, length: 0.05, volume: 0.14, shape: 'triangle' }),
  crack: () => { [0, 0.06, 0.15, 0.2].forEach((delay) => noise(3200, 900, 0.09, 0.5, delay)); tone({ from: 130, to: 45, length: 0.4, volume: 0.35 }) },
  splash: () => { noise(900, 2600, 0.12, 0.35, 0.25); noise(2400, 350, 0.6, 0.5, 0.33); tone({ from: 260, to: 90, length: 0.3, volume: 0.25, delay: 0.3 }) },
  right: () => { bell(523, 0.24, 0.35); bell(784, 0.24, 0.5, 0.1) },
  wrong: () => { tone({ from: 240, to: 150, length: 0.3, volume: 0.24, shape: 'triangle' }); tone({ from: 226, to: 140, length: 0.3, volume: 0.18, shape: 'triangle' }) },
  win: () => [392, 494, 587, 784, 988].forEach((pitch, index) => bell(pitch, 0.26, index === 4 ? 1.1 : 0.4, index * 0.12)),
  finish: () => [494, 392, 440].forEach((pitch, index) => bell(pitch, 0.2, 0.5, index * 0.16)),
  letter: () => tone({ from: 560 + Math.random() * 120, to: 760, length: 0.045, volume: 0.09 }),
  leak: () => noise(2600, 700, 0.28, 0.3),
  phrase: () => { bell(587, 0.16, 0.25); noise(500, 1400, 0.35, 0.16) },
  coin: () => { bell(1175, 0.16, 0.14); bell(1568, 0.16, 0.4, 0.07) },
  note0: () => bell(LANTERN_NOTES[0]!), note1: () => bell(LANTERN_NOTES[1]!), note2: () => bell(LANTERN_NOTES[2]!),
  note3: () => bell(LANTERN_NOTES[3]!), note4: () => bell(LANTERN_NOTES[4]!),
}

export function playSound(name: SoundName) {
  if (isOn && context?.state === 'running') SOUNDS[name]()
}

/** Quiet, wandering plucks for the clubhouse: made up as it goes, so it never loops. Returns a function that stops it. */
export function startMusic() {
  const scale = [196, 220, 262, 294, 330, 392, 440, 524]
  let place = 3
  let beat = 0
  const timer = setInterval(() => {
    if (!isOn || context?.state !== 'running' || document.hidden) return
    beat = (beat + 1) % 16
    if (beat % 8 === 0) tone({ from: scale[beat === 0 ? 0 : 2]! / 2, length: 2.6, volume: 0.07, shape: 'triangle' })
    if (Math.random() > (beat % 2 === 0 ? 0.72 : 0.3)) return
    place = Math.min(Math.max(place + Math.floor(Math.random() * 5) - 2, 0), scale.length - 1)
    bell(scale[place]!, 0.055, 1.1)
  }, 340)
  return () => clearInterval(timer)
}
