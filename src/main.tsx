import '@fontsource-variable/baloo-2'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './ui/App.tsx'
import { playSound, wakeSound } from './ui/sound.ts'
import './ui/styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('The page is missing its root element')
// Some phones lay the keyboard over the page instead of shrinking it, which would hide the line to type.
const screenArea = window.visualViewport
const fit = () => {
  if (!screenArea || screenArea.scale > 1.01) return
  document.documentElement.style.setProperty('--room', `${screenArea.height}px`)
  window.scrollTo(0, 0)
}
screenArea?.addEventListener('resize', fit)
fit()

for (const event of ['pointerdown', 'keydown']) window.addEventListener(event, wakeSound, { capture: true })
window.addEventListener('click', ({ target }) => { if (target instanceof Element && target.closest('button')) playSound('tap') })

const start = () => createRoot(root).render(<StrictMode><App /></StrictMode>)
// Signs are painted once and kept, so the typeface has to be here first. If it cannot load, play on without it.
Promise.race([document.fonts.load("700 16px 'Baloo 2 Variable'"), new Promise((resolve) => setTimeout(resolve, 1500))]).then(start, start)
