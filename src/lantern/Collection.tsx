import { useState } from 'react'
import { cardLabel, cards, gifts, nextBenefit, nextPrice, opener, rank, ranks, recruits, roster, skill, stats, training, type Card } from './battle'
import { factionIds, factionOf, factionRule, factions, partners, type Faction } from './factions'
import { Crest, Emblem } from './Emblem'
import { canEdit, canTrain, ink, missing, owns, packPrice, swapAllowed, type Action, type Progress, type Slot } from './session'

type Tab = 'Cards' | 'Boosters' | 'Saved'
interface Props {
  p: Progress
  busy: boolean
  act: (action: Action) => void
  openPacks: boolean
}

export function Collection({p,busy,act,openPacks}: Props) {
  const [tab,setTab] = useState<Tab>(openPacks || p.offer?.length ? 'Boosters' : 'Cards')
  const [filter,setFilter]=useState('All')
  const [family,setFamily]=useState<Faction>()
  const [out,swap] = useState<Card>()
  const [confirm,setConfirm] = useState<Card>()
  const [overwrite,setOverwrite] = useState<Slot>()
  const team = roster.filter(c=>p.battle.deck.includes(c))
  const reserve = roster.filter(c=>!team.includes(c) && owns(p,c))
  const cheap = team.filter(opener).length
  const visible=(c:Card)=>(filter==='All' || cardLabel(c)===filter) && (!family || family===factionOf[c])
  const filters=<>
    <section className="lp-faction-guide" aria-label="Deck factions">
      <strong>Deck factions</strong>
      <div>{factionIds.map(id=>{
        const count=team.filter(c=>factionOf[c]===id).length
        return <button key={id} aria-label={factions[id].name+', '+count+' in deck'} aria-pressed={family===id}
          onClick={()=>setFamily(family===id?undefined:id)}>
          <span><Crest id={id}/> {count}</span>{factions[id].name}
        </button>
      })}</div>
      <p>{family?factions[family].effect:'Mix freely. Pair two different cards of a faction in play for a bonus. Tap a badge to filter.'}</p>
      {family && <button className="lp-clear" onClick={()=>setFamily(undefined)}>Show all factions</button>}
      <details><summary>How pairs work</summary><p>{factionRule}</p></details>
    </section>
    <div className="lp-filters" aria-label="Card type">
      {['All','Courier','Building','Spell'].map(type=><button key={type} aria-pressed={filter===type}
        onClick={()=>setFilter(type)}>{type}</button>)}
    </div>
  </>
  const badge=(c:Card)=>{
    const count=partners(c,team.filter(x=>x!==out)).length
    return <small className="lp-partners"><Crest id={factionOf[c]} label/>
      {count?' · '+count+(count===1?' partner':' partners'):''}</small>
  }
  const left = missing(p)
  const edit = canEdit(p.battle), train = canTrain(p.battle)
  const wallet = ink(p)
  const selectTab = (next: Tab) => {
    setFilter('All')
    setFamily(undefined)
    swap(undefined)
    setConfirm(undefined)
    setOverwrite(undefined)
    setTab(next)
    window.scrollTo(0,0)
  }
  function row(card: Card) {
    const c = cards[card], bench = reserve.includes(card)
    const cost = nextPrice(card,p.levels)
    const valid = out && swapAllowed(p,out,card)
    return <article key={card} className={out===card?'is-out':''}>
      <Emblem card={card}/>
      <div><strong>{c.name} · {rank(card,p.levels)}</strong>
        {badge(card)}<small>{stats(card,p.levels)}</small>
        <p>{skill(card,p.levels)}</p>
        <small>{cost?'Level '+ranks[training(card,p.levels)+1]+' · '+nextBenefit(card,p.levels):'Fully trained'}</small>
      </div>
      <div className="lp-edit">
        {edit && (!bench || out) && <button disabled={busy || (bench && !valid)}
          onClick={()=>{
            if (!bench) { setFilter('All'); setFamily(undefined); swap(out===card?undefined:card); setConfirm(undefined); window.scrollTo(0,0) }
            else if (out) { act({type:'swap',out,into:card}); selectTab('Cards') }
          }}>{bench?valid?'Bring in':'Blocked':out===card?'Cancel':'Swap'}</button>}
        {cost && !out && <button disabled={busy || !train || wallet<cost}
          aria-label={'Train '+c.name+' for '+cost+' Ink'}
          onClick={()=>setConfirm(card)}>↑ {cost} Ink</button>}
      </div>
    </article>
  }

  return <section className="lp-deck">
    <div className="lp-tabs">
      {(['Cards','Boosters','Saved'] as const).map(t=><button key={t} aria-pressed={tab===t}
        onClick={()=>selectTab(t)}>{t}{t==='Boosters' && p.offer?.length?' •':''}</button>)}
    </div>
    {tab==='Boosters' ? <>
      <div className="lp-pack">
        <div className="lp-fan">{(p.offer ?? ['wall','crane','monkey'] as Card[]).map(c=><Emblem key={c} card={c}/>)}</div>
        <h2>{p.offer?'Choose one to keep':left.length?'River booster':'Collection complete'}</h2>
        <p>{p.offer?'Your choices are saved until you pick a card.':left.length?
          'Reveal up to three different recruits. Keep one forever. You’ll only see cards you don’t own.':'All '+roster.length+' cards are yours. Spend Ink on training.'}</p>
        {!p.offer && !!left.length && <>
          <button className="lp-primary" disabled={busy || wallet<packPrice}
            onClick={()=>act({type:'pack'})}>Open pack · {packPrice} Ink</button>
          {wallet<packPrice && <small>{packPrice-wallet} more Ink needed</small>}
        </>}
        <small>{roster.length-left.length} / {roster.length} collected</small>
      </div>
      {p.offer ? p.offer.map(c=><article key={c}>
        <Emblem card={c}/><div><strong>{cards[c].name}</strong>
          {badge(c)}<small>{stats(c,[])}</small>
          <p>{cards[c].skill}</p></div>
        <button disabled={busy} aria-label={'Keep '+cards[c].name} onClick={()=>act({type:'claim',card:c})}>Keep</button>
      </article>) : <>
        {p.collection?.length ? <p role="status">Latest recruit · {cards[p.collection.at(-1)!].name}. {edit?'Swap it into your deck under Cards.':'Swap it in after battle.'}</p> : null}
        <h3>River collection</h3>
        {filters}
        {!recruits.some(visible) && <p>No recruits match both filters.</p>}
        {recruits.filter(visible).map(c=><article key={c}><Emblem card={c}/><div><strong>{cards[c].name}</strong>
          {badge(c)}<small>{stats(c,[])}</small>
          <p>{cards[c].skill}</p></div><small>{owns(p,c)?'Owned':'In packs'}</small></article>)}
      </>}
    </> : tab==='Saved' ? <>
      <h2>Saved decks</h2>
      <p>Keep three lineups. Card upgrades apply to all of them. Load a lineup between battles, before discarding.</p>
      {([1,2,3] as const).map(slot=>{
        const group = p.teams?.[slot]
        const current = !!group && team.every(c=>group.includes(c))
        return <div className="lp-slot" key={slot}>
          <strong>Deck {slot}{current?' · Active':group?'':' · Empty'}</strong>
          {group && <><div>{group.map(c=><Emblem card={c} key={c}/>)}</div>
            <p>{group.map(c=>cards[c].name).join(' · ')}</p></>}
          <div>
            <button disabled={busy || current} onClick={()=>{
              if (group && overwrite!==slot) setOverwrite(slot)
              else { act({type:'saveTeam',slot}); setOverwrite(undefined) }
            }}>{group?overwrite===slot?'Confirm replace':'Replace':'Save current deck'}</button>
            {overwrite===slot && <button onClick={()=>setOverwrite(undefined)}>Cancel</button>}
            {group && !current && <button disabled={!edit || busy} onClick={()=>{
              act({type:'loadTeam',slot}); setOverwrite(undefined)
            }}>Load</button>}
          </div>
        </div>
      })}
    </> : <>
      <h2>My deck</h2>
      <p>8 cards · {cheap} affordable on turn 1 · {team.length-cheap} for later</p>
      <p>{!train?'Finish this battle to swap and upgrade.':!edit?'You’ve discarded this turn. Change decks after battle.':
        'Keep at least two couriers or buildings costing 1 or 2. Tap Swap to choose a reserve.'}</p>
      {out ? <><h3>Replace {cards[out].name}</h3>{row(out)}<h3>Choose a reserve</h3>{filters}{reserve.filter(visible).map(row)}
          {!reserve.some(visible) && <p>No matching reserves. Try another card type.</p>}</> :
        <><p>Upgrades cost 12, 36 and 96 Ink.</p>
          <p className="lp-gifts">Included for free · {gifts.map(c=>cards[c].name).join(', ')}</p>
          {filters}<h3>In your deck</h3>{team.filter(visible).map(row)}
          {!team.some(visible) && <p>No matches in this deck.</p>}<h3>Reserves</h3>{reserve.filter(visible).map(row)}
          {!reserve.some(visible) && <p>No matching reserves.</p>}</>}
    </>}
    {confirm && <div className="lp-shade" onClick={()=>setConfirm(undefined)}>
      <section className="lp-details" role="dialog" aria-modal="true" aria-label="Confirm upgrade" onClick={e=>e.stopPropagation()}>
        <div className="lp-art"><Emblem card={confirm}/></div>
        <h2>{cards[confirm].name} · {ranks[training(confirm,p.levels)+1]}</h2>
        <p>{nextBenefit(confirm,p.levels)}</p>
        <button className="lp-primary" disabled={busy} onClick={()=>{
          act({type:'level',card:confirm}); setConfirm(undefined)
        }}>Spend {nextPrice(confirm,p.levels)} Ink</button>
        <button className="lp-cancel" onClick={()=>setConfirm(undefined)}>Cancel</button>
      </section>
    </div>}
  </section>
}
