import { useSyncExternalStore } from 'react'
import { sound } from './sound.ts'

export function SoundButton() {
  const isOn = useSyncExternalStore(sound.subscribe, sound.isOn)
  return (
    <button type="button" className="button quiet sound" aria-pressed={isOn} aria-label="Sound" title={isOn ? 'Turn sound off' : 'Turn sound on'} onClick={sound.toggle}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
        {isOn ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.3a8 8 0 0 1 0 11.4" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
      </svg>
    </button>
  )
}
