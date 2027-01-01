import { baseHealth, cards, isBuilding, isSpell, rank, skill, stats, type Card, type Piece } from './battle'
import { factions, factionOf } from './factions'
import { Crest, Emblem } from './Emblem'

const short = (c: Card) => c === 'tower' ? 'Tower' : cards[c].name.split(' ').at(-1)
export function Mark({ kind }: { kind: 'cost' | 'health' | 'speed' | 'spell' }) {
  return <svg aria-hidden="true" viewBox="0 0 20 20" width="15" height="15" fill="currentColor">
    {kind==='spell' ? <path d="M10 0L13 7 20 10 13 13 10 20 7 13 0 10 7 7Z"/> : kind === 'cost' ? <path d="M10 0 19 10 10 20 1 10Zm0 4-5 6h10Z" fillRule="evenodd"/> :
      kind === 'health' ? <path d="M10 18 2 10C-3 3 6-1 10 5 14-1 23 3 18 10Z"/> :
      <path d="m3 8 7-6 7 6v4l-7-6-7 6Zm0 7 7-6 7 6v4l-7-6-7 6Z"/>}
  </svg>
}

export function CardFace({card,levels,selected,placed,blocked,choose,disabled,linked}: {
  card: Card; levels: Card[]; selected: boolean; placed: boolean; blocked: boolean
  choose: () => void; disabled: boolean; linked: boolean
}) {
  const c = cards[card], hp = baseHealth(card,levels)
  const faction=factionOf[card]
  return <button data-rank={rank(card,levels)} aria-label={c.name+', '+stats(card,levels)+', level '+rank(card,levels)+', '+factions[faction].name+(linked?', combo ready':'')+
    (placed?', placed':blocked?', unavailable':'')} aria-pressed={selected}
    className={'lp-card'+(isSpell(card)?' lp-spell':'')+(placed?' placed':blocked?' blocked':'')} onClick={choose} disabled={disabled}>
    <b className="lp-price">{c.cost}</b>
    <span className="lp-portrait"><Emblem card={card}/></span>
    <span className={'lp-seal'+(linked?' ready':'')}><Crest id={faction}/></span>
    <strong>{short(card)}</strong>
    {levels.includes(card) && <span className="lp-hand-grade">{rank(card,levels)}</span>}
    <span className="lp-card-stats">
      {isSpell(card)?<span>✦ {card==='spring'?'+':'−'}{hp}</span>:
        <><span><Mark kind="health"/>{hp}</span><span><Mark kind="speed"/>{c.speed}</span></>}
    </span>
    {placed && <small>Placed</small>}
  </button>
}

export function Details({card,levels,hp,status,close}: { card: Card; levels: Card[]; hp?: number; status?: Piece['status']; close: () => void }) {
  const c = cards[card], health = hp ?? baseHealth(card,levels)
  return <div className="lp-shade" onClick={close}>
    <section className="lp-details" role="dialog" aria-modal="true" aria-label={c.name} onClick={e=>e.stopPropagation()}>
      <div className="lp-art" data-rank={rank(card,levels)}><Emblem card={card}/></div>
      <h2>{c.name} · {rank(card,levels)}</h2>
      <div className="lp-attributes">
        <div><b><Mark kind="cost"/>{c.cost}</b>Supply cost</div>
        {isSpell(card)?<><div><b>{health}</b>{card==='spring'?'HP boost':'Damage'}</div><div><b>✦</b>Spell</div></>:
          <><div><b><Mark kind="health"/>{health}</b>Health</div><div><b><Mark kind="speed"/>{c.speed}</b>Move</div></>}
      </div>
      {status && <strong>{status==='poison'?'Poison · −1 HP each round':'Growth · +1 HP each round'}</strong>}
      <p>{isSpell(card)?'Tap a highlighted piece already on the board.':isBuilding(card) ? 'Stays put and blocks '+health+' damage.' :
        'Moves '+c.speed+(c.speed===1?' space':' spaces')+' per turn. Hits for '+health+' and can block '+health+'.'}</p>
      <p>{skill(card,levels)}</p>
      <div className="lp-ability"><Crest id={factionOf[card]} label/> {factions[factionOf[card]].effect}</div>
      <small>{isSpell(card)?'Resolves before movement and returns to the deck.':isBuilding(card)?'One of each building can stand per side.':'Damage reduces health, attack and blocking together.'}</small>
      <button autoFocus className="lp-primary" onClick={close}>Close</button>
    </section>
  </div>
}
