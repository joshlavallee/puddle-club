import { useRef, useState } from 'react'
import { drawCreature } from '../art/creature.ts'
import { addPack } from '../game/coinPacks.ts'
import { BODIES, COLOURS, FACES, RARITIES, SLOTS, TINTS, itemOf, putOn, type CreatureLook, type Item, type Slot } from '../game/creature.ts'
import { buy, NAME_LENGTH, owns, surpriseLook, wear, type Profile } from '../game/profile.ts'
import { CoinShop } from './CoinShop.tsx'
import { useCanvas } from './useCanvas.ts'

interface Props {
  profile: Profile
  /** Coins were spent or added: saved at once, while the visitor stays in the store. */
  onSpend(profile: Profile): void
  onDone(profile: Profile): void
}

const FREE_PARTS = { body: ['Body', BODIES], colour: ['Colour', COLOURS], face: ['Face', FACES] } as const
const SLOT_LABELS: Record<Slot, string> = { hat: 'Hats', eyes: 'Glasses', outfit: 'Outfits', back: 'Back' }
type Part = keyof typeof FREE_PARTS | Slot
const PARTS: Part[] = ['body', 'colour', 'face', 'hat', 'eyes', 'outfit', 'back']
const isSlot = (part: Part): part is Slot => part in SLOTS
const rarityLabel = (item: Item) => RARITIES.find(({ id }) => id === item.rarity)?.label

/** Where a creature is made, dressed and paid for. Anything can be tried on; only what is owned is kept. */
export function Store({ profile, onSpend, onDone }: Props) {
  const [look, setLook] = useState(profile.look)
  const [name, setName] = useState(profile.name)
  const [part, setPart] = useState<Part>(profile.name ? 'hat' : 'body')
  const tillRef = useRef<HTMLDialogElement>(null)
  const isNew = !profile.name
  const openTill = () => tillRef.current?.showModal()
  return (
    <form className="maker" onSubmit={(event) => { event.preventDefault(); if (name.trim()) onDone({ ...wear(profile, look), name: name.trim() }) }}>
      <header className="bar">
        <h1 className="logo">{isNew ? 'Puddle Club' : 'Store'}</h1>
        <dl className="purse"><div><dt>Coins</dt><dd>{profile.coins.toLocaleString()}</dd></div></dl>
        <button type="button" className="button quiet" onClick={openTill}>Get coins</button>
        <button type="submit" className="button" disabled={!name.trim()}>{isNew ? 'Dive in' : 'Done'}</button>
      </header>
      <section className="mirror">
        <Portrait look={look} size={0.47} feet={0.91} isLively />
        <label className="name">
          <span>Name</span>
          <input value={name} maxLength={NAME_LENGTH} onChange={(event) => setName(event.target.value)} placeholder="Name your creature" autoComplete="off" spellCheck={false} required />
        </label>
        <button type="button" className="button quiet" onClick={() => setLook(surpriseLook(profile, Math.random))}>Surprise me</button>
      </section>
      <section className="wardrobe">
        <div className="tabs" role="group" aria-label="Parts">
          {PARTS.map((id) => <button key={id} type="button" aria-pressed={id === part} onClick={() => setPart(id)}>{isSlot(id) ? SLOT_LABELS[id] : FREE_PARTS[id][0]}</button>)}
        </div>
        <div className="options" key={part}>
          {isSlot(part)
            ? SLOTS[part].map((item) => <Shelf key={item.id} slot={part} item={item} look={look} isOwned={owns(profile, { slot: part, id: item.id })} onTry={setLook} />)
            : FREE_PARTS[part][1].map(({ id, label }) => {
              const tried = { ...look, [part]: id } as CreatureLook
              return (
                <button key={id} type="button" className="option" aria-pressed={look[part] === id} onClick={() => setLook(tried)}>
                  <Portrait look={part === 'face' ? { ...tried, eyes: 'none' } : tried} size={0.58} />
                  <span>{label}</span>
                </button>
              )
            })}
        </div>
        {isSlot(part) && look[part] !== 'none' && <Counter slot={part} look={look} profile={profile} onDye={setLook} onSpend={onSpend} onShort={openTill} />}
      </section>
      <CoinShop dialogRef={tillRef} onBuy={(pack) => onSpend(addPack(profile, pack))} />
    </form>
  )
}

/** One thing on the shelves, shown on the visitor's own creature. */
function Shelf({ slot, item, look, isOwned, onTry }: { slot: Slot; item: Item; look: CreatureLook; isOwned: boolean; onTry(look: CreatureLook): void }) {
  const tried = putOn(look, slot, item.id)
  // Glasses are small, so they get a closer look with no hat in the way. Kites and balloons need the room above.
  const shown = slot === 'eyes' ? { ...tried, hat: 'none' as const, back: 'none' as const } : slot === 'back' ? { ...tried, hat: 'none' as const } : tried
  return (
    <button type="button" className="option" data-rarity={item.rarity} aria-pressed={look[slot] === item.id} onClick={() => onTry(tried)}>
      <Portrait look={shown} size={slot === 'eyes' ? 0.85 : slot === 'hat' ? 0.5 : slot === 'back' ? 0.48 : 0.56} feet={slot === 'eyes' ? 1.02 : 0.93} />
      <span>{item.label}</span>
      {item.id !== 'none' && <span className="rarity">{rarityLabel(item)}</span>}
      {item.id !== 'none' && <span className={isOwned ? 'price is-owned' : 'price'}>{isOwned ? 'Yours' : `${item.price.toLocaleString()} coins`}</span>}
      {!isOwned && <svg className="lock" viewBox="0 0 24 24" role="img" aria-label="Locked"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" strokeWidth="2.6" /><rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor" /></svg>}
    </button>
  )
}

/** The thing being tried on: its colours, and buying it. */
function Counter({ slot, look, profile, onDye, onSpend, onShort }: { slot: Slot; look: CreatureLook; profile: Profile; onDye(look: CreatureLook): void; onSpend(profile: Profile): void; onShort(): void }) {
  const wanted = { slot, id: look[slot] }
  const item = itemOf(slot, look[slot])
  if (!item) return null
  const isOwned = owns(profile, wanted)
  const missing = item.price - profile.coins
  return (
    <div className="counter" data-rarity={item.rarity}>
      <div>
        <h2>{item.label}</h2>
        <p className="rarity">{rarityLabel(item)}{isOwned && ', yours'}. {TINTS.find(({ id }) => id === look.tints[slot])?.label}</p>
      </div>
      {!isOwned && (missing > 0
        ? <button type="button" className="button quiet" onClick={onShort}>Need {missing.toLocaleString()} more</button>
        : <button type="button" className="button" onClick={() => onSpend(buy(profile, wanted))}>Buy for {item.price.toLocaleString()}</button>)}
      {item.tints.length > 1
        ? (
          <div className="dyes" role="group" aria-label={`Styles of ${item.label}`}>
            {TINTS.filter(({ id }) => item.tints.includes(id)).map((tint) => (
              <button key={tint.id} type="button" className={tint.pattern ? `is-${tint.pattern}` : undefined} aria-pressed={look.tints[slot] === tint.id} aria-label={tint.label} title={tint.label}
                onClick={() => onDye(putOn(look, slot, item.id, tint.id))} style={tint.colour ? { '--dye': tint.colour, '--accent': tint.accent } as React.CSSProperties : undefined} />
            ))}
          </div>
        )
        : <p className="one-of-a-kind">Comes in this one design only.</p>}
    </div>
  )
}

/** `size` is how much of the height the creature fills, and `feet` how far down it stands. The rest is room for tall hats. */
function Portrait({ look, size, feet = 0.88, isLively = false }: { look: CreatureLook; size: number; feet?: number; isLively?: boolean }) {
  const canvasRef = useCanvas(({ pen, width, height, time, isCalm }) => {
    pen.clearRect(0, 0, width, height)
    const tall = Math.min(height * size, width * 0.7)
    drawCreature(pen, look, width / 2, height * feet, tall, { mood: 'idle', time: isLively && !isCalm ? time : 1, facing: 1 })
  })
  return <canvas ref={canvasRef} className="portrait" aria-hidden="true" />
}
