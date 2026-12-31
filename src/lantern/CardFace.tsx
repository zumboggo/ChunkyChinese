import { useState } from 'react'
import { baseHealth, cards, roster, skill, supply, upgradeCost, type Card } from './battle'
import { Emblem } from './Emblem'
import { ink, type Action, type Progress } from './session'

const short = (c: Card) => c === 'tower' ? 'Tower' : cards[c].name.split(' ').at(-1)
export function Mark({ kind }: { kind: 'cost' | 'health' | 'speed' }) {
  return <svg aria-hidden="true" viewBox="0 0 20 20" width="15" height="15" fill="currentColor">
    {kind === 'cost' ? <path d="M10 0 19 10 10 20 1 10Zm0 4-5 6h10Z" fillRule="evenodd"/> :
      kind === 'health' ? <path d="M10 18 2 10C-3 3 6-1 10 5 14-1 23 3 18 10Z"/> :
      <path d="m3 8 7-6 7 6v4l-7-6-7 6Zm0 7 7-6 7 6v4l-7-6-7 6Z"/>}
  </svg>
}

export function CardFace({card,levels,selected,placed,blocked,choose,disabled}: {
  card: Card; levels: Card[]; selected: boolean; placed: boolean; blocked: boolean
  choose: () => void; disabled: boolean
}) {
  const c = cards[card], hp = baseHealth(card,levels)
  return <button aria-label={c.name+', '+c.cost+' Supply, '+hp+' health, move '+c.speed+
    (placed?', placed':blocked?', unavailable':'')} aria-pressed={selected}
    className={'lp-card'+(placed?' placed':blocked?' blocked':'')} onClick={choose} disabled={disabled}>
    <b className="lp-price">{c.cost}</b>
    <span className="lp-portrait"><Emblem card={card}/></span>
    <strong>{short(card)}{levels.includes(card) && ' II'}</strong>
    <span className="lp-card-stats">
      <span><Mark kind="health"/>{hp}</span><span><Mark kind="speed"/>{c.speed}</span>
    </span>
    {placed && <small>Placed</small>}
  </button>
}

export function Details({card,levels,hp,close}: { card: Card; levels: Card[]; hp?: number; close: () => void }) {
  const c = cards[card], health = hp ?? baseHealth(card,levels)
  return <div className="lp-shade" onClick={close}>
    <section className="lp-details" role="dialog" aria-modal="true" aria-label={c.name} onClick={e=>e.stopPropagation()}>
      <div className="lp-art"><Emblem card={card}/></div>
      <h2>{c.name} · {levels.includes(card)?'II':'I'}</h2>
      <div className="lp-attributes">
        <div><b><Mark kind="cost"/>{c.cost}</b>Supply cost</div>
        <div><b><Mark kind="health"/>{health}</b>Health</div>
        <div><b><Mark kind="speed"/>{c.speed}</b>Move</div>
      </div>
      <p>{card==='tower' ? 'Stays put and blocks '+health+' damage.' :
        'Moves '+c.speed+(c.speed===1?' space':' spaces')+' per turn. Hits for '+health+' and can block '+health+'.'}</p>
      <p>{skill(card,levels)}</p>
      <small>{card==='tower'?'Only one Watchtower per side.':'Damage reduces health, attack and blocking together.'}</small>
      <button autoFocus className="lp-primary" onClick={close}>Close</button>
    </section>
  </div>
}

export function Deck({ p, busy, train, act }: {
  p: Progress; busy: boolean; train: boolean; act: (a: Action) => void
}) {
  const [out, swap] = useState<Card>()
  const team = roster.filter(c => p.battle.deck.includes(c))
  const reserve = roster.filter(c => !team.includes(c))
  const cheap = team.filter(c => cards[c].cost <= supply(1)).length
  const row = (card: Card) => {
    const c = cards[card], up = p.levels.includes(card), bench = reserve.includes(card)
    return <article key={card} className={out===card?'is-out':''}>
      <Emblem card={card}/>
      <div><strong>{c.name} · {up?'II':'I'}</strong>
        <small>{c.cost} Supply · {baseHealth(card,p.levels)} HP · {c.speed?'Move '+c.speed:'Fixed'}</small>
        <p>{skill(card,p.levels)}</p>
        {!up && <small>Level II · {c.upgrade}</small>}
      </div>
      <div className="lp-edit">
        {train && <button disabled={busy || (bench && !out)}
          onClick={() => {
            if (!bench) swap(out===card ? undefined : card)
            else if (out) { act({type:'swap',out,into:card}); swap(undefined) }
          }}>{bench?'Bring in':out===card?'Cancel':'Swap'}</button>}
        {!up && <button disabled={busy || !train || ink(p)<upgradeCost} onClick={()=>act({type:'level',card})}
          aria-label={'Train '+c.name+' for 12 Ink'}>↑ 12 Ink</button>}
      </div>
    </article>
  }
  return <section className="lp-deck">
    <h2>My deck</h2>
    <p>8 cards · {cheap} affordable on turn 1 · {team.length-cheap} for later</p>
    <p>{train ? 'Tap Swap to choose a reserve, or spend 12 Ink for a permanent upgrade.' :
      'Finish this battle to swap and upgrade cards.'}</p>
    {out ? <><h3>Replace {cards[out].name}</h3>{row(out)}<h3>Choose a reserve</h3>{reserve.map(row)}</> :
      <>{team.map(row)}<h3>Reserves</h3>{reserve.map(row)}</>}
  </section>
}
