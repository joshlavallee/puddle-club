import '@fontsource-variable/baloo-2'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './ui/App.tsx'
import './ui/styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('The page is missing its root element')
const start = () => createRoot(root).render(<StrictMode><App /></StrictMode>)
// Signs are painted once and kept, so the typeface has to be here first. If it cannot load, play on without it.
Promise.race([document.fonts.load("700 16px 'Baloo 2 Variable'"), new Promise((resolve) => setTimeout(resolve, 1500))]).then(start, start)
