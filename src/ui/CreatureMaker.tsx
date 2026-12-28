import { useState } from 'react'
import { drawCreature } from '../art/creature.ts'
import { BODIES, COLOURS, FACES, HATS, OUTFITS, randomLook, type CreatureLook } from '../game/creature.ts'
import { NAME_LENGTH, owns, priceOf, unpaid, wear, type Profile } from '../game/profile.ts'
import { useCanvas } from './useCanvas.ts'

interface Props { profile: Profile; onDone(profile: Profile): void; onCancel?: () => void }

const TABS = { body: ['Body', BODIES], colour: ['Colour', COLOURS], face: ['Face', FACES], hat: ['Hat', HATS], outfit: ['Outfit', OUTFITS] } as const
type Part = keyof typeof TABS
const PARTS = Object.keys(TABS) as Part[]

export function CreatureMaker({ profile, onDone, onCancel }: Props) {
  const [look, setLook] = useState(profile.look)
  const [name, setName] = useState(profile.name)
  const [part, setPart] = useState<Part>('body')
  const bill = unpaid(profile, look).reduce((sum, item) => sum + priceOf(item), 0)
  const missing = bill - profile.coins
  const surprise = () => {
    // Only from what is already owned, so a surprise never costs anything.
    let next = randomLook(Math.random)
    while (unpaid(profile, next).length > 0) next = randomLook(Math.random)
    setLook(next)
  }
  return (
    <form className="maker" onSubmit={(event) => { event.preventDefault(); if (name.trim() && missing <= 0) onDone({ ...wear(profile, look), name: name.trim() }) }}>
      <header className="bar">
        <h1 className="logo">{profile.name ? 'My creature' : 'Puddle Club'}</h1>
        <dl className="purse"><div><dt>Coins</dt><dd>{profile.coins}</dd></div></dl>
        {onCancel && <button type="button" className="button quiet" onClick={onCancel}>Back</button>}
      </header>
      <section className="mirror">
        <Portrait look={look} size={0.62} isLively />
        <label className="name">
          <span>Name</span>
          <input value={name} maxLength={NAME_LENGTH} onChange={(event) => setName(event.target.value)} placeholder="Name your creature" autoComplete="off" spellCheck={false} required />
        </label>
        <button type="button" className="button quiet" onClick={surprise}>Surprise me</button>
      </section>
      <section className="wardrobe">
        <div className="tabs" role="group" aria-label="Parts">
          {PARTS.map((id) => <button key={id} type="button" aria-pressed={id === part} onClick={() => setPart(id)}>{TABS[id][0]}</button>)}
        </div>
        <div className="options">
          {TABS[part][1].map(({ id, label }) => {
            const item = part === 'hat' || part === 'outfit' ? { kind: part, id } : null
            const price = item && !owns(profile, item) ? priceOf(item) : 0
            return (
              <button key={id} type="button" className="option" aria-pressed={look[part] === id} onClick={() => setLook({ ...look, [part]: id } as CreatureLook)}>
                <Portrait look={{ ...look, [part]: id } as CreatureLook} size={0.58} />
                <span>{label}</span>
                {price > 0 && <span className="price">{price} coins</span>}
              </button>
            )
          })}
        </div>
        <button type="submit" className="button big" disabled={!name.trim() || missing > 0}>
          {missing > 0 ? `${missing} more coins needed` : bill > 0 ? `Buy for ${bill} and wear` : profile.name ? 'Done' : 'Dive in'}
        </button>
      </section>
    </form>
  )
}

function Portrait({ look, size, isLively = false }: { look: CreatureLook; size: number; isLively?: boolean }) {
  const canvasRef = useCanvas(({ pen, width, height, time, isCalm }) => {
    pen.clearRect(0, 0, width, height)
    const tall = Math.min(height * size, width * 0.7)
    drawCreature(pen, look, width / 2, height * 0.5 + tall * 0.62, tall, { mood: 'idle', time: isLively && !isCalm ? time : 1, facing: 1 })
  })
  return <canvas ref={canvasRef} className="portrait" aria-hidden="true" />
}
