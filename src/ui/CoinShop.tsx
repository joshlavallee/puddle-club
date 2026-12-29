import { useState, type RefObject } from 'react'
import { COIN_PACKS, type CoinPack } from '../game/coinPacks.ts'

/** A mock-up of buying coins. There is no payment form on purpose: a real one comes from the payment provider. */
export function CoinShop({ dialogRef, onBuy }: { dialogRef: RefObject<HTMLDialogElement | null>; onBuy(pack: CoinPack): void }) {
  const [pack, setPack] = useState<CoinPack>(COIN_PACKS[1])
  const close = () => dialogRef.current?.close()
  return (
    <dialog ref={dialogRef} className="till" aria-labelledby="till-title">
      <h2 id="till-title">Get coins</h2>
      <div className="packs" role="group" aria-label="Coin packs">
        {COIN_PACKS.map((option) => (
          <button key={option.id} type="button" aria-pressed={option.id === pack.id} onClick={() => setPack(option)}>
            <span>{option.label}</span><strong>{option.coins.toLocaleString()}</strong><span>{option.price}</span>
          </button>
        ))}
      </div>
      <p>Payments aren’t set up yet, so this is a free test. No money is taken.</p>
      <div className="till-actions">
        <button type="button" className="button quiet" onClick={close}>Cancel</button>
        <button type="button" className="button" onClick={() => { onBuy(pack); close() }}>Add {pack.coins.toLocaleString()} test coins</button>
      </div>
    </dialog>
  )
}
