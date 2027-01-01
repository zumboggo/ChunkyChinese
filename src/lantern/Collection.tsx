import { useState } from 'react'
import { cardLabel, cards, gifts, nextBenefit, nextPrice, opener, rank, ranks, roster, skill, stats, training, type Card } from './battle'
import { factionIds, factionOf, factionRule, factions, partners, type Faction } from './factions'
import { Crest } from './Emblem'
import { canEdit, canTrain, ink, owns, swapAllowed, type Action, type Progress } from './session'
import { goalInfo } from './collect'
import { GoalMeter, PairTip, Panel, Portrait, Trophy } from './CollectArt'
import { Book, Packs } from './Discover'
import { Lineups } from './Lineups'

const tabs=['Cards','Book','Packs','Decks'] as const
type Tab=typeof tabs[number]
type Mode='inspect'|'confirm'|'upgraded'|'recruited'
interface Props {
  p:Progress
  busy:boolean
  act:(action:Action)=>Promise<Progress|undefined>
  openPacks:boolean
  review:()=>void
  queued:boolean
}

export function Collection({p,busy,act,openPacks,review,queued}:Props) {
  const [tab,setTab]=useState<Tab>(openPacks?'Packs':'Cards')
  const [filter,setFilter]=useState('All')
  const [family,setFamily]=useState<Faction>()
  const [out,swap]=useState<Card>()
  const [panel,setPanel]=useState<{card:Card;mode:Mode;version:number}>()
  const goal=goalInfo(p)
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
  const edit=canEdit(p.battle), train=canTrain(p.battle)
  const wallet=ink(p)
  function selectTab(next:Tab) {
    setFilter('All')
    setFamily(undefined)
    swap(undefined)
    setPanel(undefined)
    setTab(next)
    window.scrollTo(0,0)
  }
  function show(card:Card,mode:Mode='inspect') {
    setPanel({card,mode,version:p.version})
  }
  async function track(card:Card) {
    const next=await act({type:'track',card:p.goal===card?undefined:card})
    setPanel(undefined)
    if(next?.goal) selectTab('Cards')
  }
  async function purchase(card:Card,type:'claim'|'level') {
    const next=await act({type,card})
    setPanel(next?{card,mode:type==='claim'?'recruited':'upgraded',version:next.version}:undefined)
  }
  function row(card: Card) {
    const c = cards[card], bench = reserve.includes(card)
    const cost = nextPrice(card,p.levels)
    const valid = out && swapAllowed(p,out,card)
    return <article key={card} className={out===card?'is-out':''}>
      <button className="lp-thumb" aria-label={'Inspect '+c.name} onClick={()=>show(card)}><Portrait card={card} levels={p.levels}/></button>
      <div><strong>{c.name} · {rank(card,p.levels)}</strong>
        {badge(card)}<small>{stats(card,p.levels)}</small>
        <p>{skill(card,p.levels)}</p>
        <small>{cost?'Level '+ranks[training(card,p.levels)+1]+' · '+cost+' Ink · '+nextBenefit(card,p.levels):'Fully trained'}</small>
      </div>
      <div className="lp-edit">
        {edit && (!bench || out) && <button disabled={busy || (bench && !valid)}
          onClick={()=>{
            if (!bench) { setFilter('All'); setFamily(undefined); swap(out===card?undefined:card); window.scrollTo(0,0) }
            else if (out) { void act({type:'swap',out,into:card}); selectTab('Cards') }
          }}>{bench?valid?'Bring in':'Blocked':out===card?'Cancel':'Swap'}</button>}
        {cost && !out && <>
          {train && wallet>=cost && <button disabled={busy} aria-label={'Train '+c.name+' for '+cost+' Ink'}
            onClick={()=>show(card,'confirm')}>↑ {cost} Ink</button>}
          <button disabled={busy} aria-label={(p.goal===card?'Clear goal for ':'Set goal for ')+c.name}
            aria-pressed={p.goal===card} onClick={()=>void track(card)}>{p.goal===card?'✓ Goal':'Set goal'}</button>
        </>}
      </div>
    </article>
  }

  function detail() {
    if(!panel || panel.version!==p.version) return null
    const {card,mode}=panel
    const owned=owns(p,card)
    const confirming=mode==='confirm'
    const upgraded=mode==='upgraded'
    const celebrate=upgraded || mode==='recruited'
    const info=goalInfo(p,card)
    const close=()=>setPanel(undefined)
    const title=confirming?'Confirm upgrade':upgraded?'Upgrade complete':celebrate?'New recruit':cards[card].name
    const levels=confirming?[...p.levels,card]:p.levels
    return <Panel key={mode} title={title} busy={busy} close={close}>
      <small className="lp-eyebrow">{mode==='inspect'?(owned?team.includes(card)?'In your deck':'Reserve':'Undiscovered'):title}</small>
      <Trophy card={card} levels={levels} celebrate={celebrate}/>
      <h2>{cards[card].name}{owned && ' · '+rank(card,levels)}</h2>
      <small><Crest id={factionOf[card]} label/> · {stats(card,levels)}</small>
      {confirming && info ? <>
        <strong>Level {rank(card,p.levels)} → {info.level}</strong>
        <p>{nextBenefit(card,p.levels)}</p>
        <small>{wallet} Ink → {wallet-info.cost} Ink{p.goal && p.goal!==card && ' · Also used for your '+cards[p.goal].name+' goal'}</small>
        <button className="lp-primary" disabled={busy || !train || info.remaining>0}
          onClick={()=>void purchase(card,'level')}>Spend {info.cost} Ink</button>
      </> : <>
        <p>{upgraded?nextBenefit(card,p.levels.slice(0,-1)):skill(card,p.levels)}</p>
        {upgraded && <strong>Level {rank(card,p.levels.slice(0,-1))} → {rank(card,p.levels)} · All decks</strong>}
        {!upgraded && <PairTip p={p} card={card}/>}
        {!owned && <button className="lp-primary" onClick={()=>selectTab('Packs')}>Find in packs</button>}
        {owned && !info && <strong>Fully trained</strong>}
        {info && <>
          <small>Next · {info.level} · {info.cost} Ink · {nextBenefit(card,p.levels)}</small>
          {!celebrate && train && !info.remaining && <button className="lp-primary" disabled={busy}
            onClick={()=>show(card,'confirm')}>Upgrade to {info.level} · {info.cost} Ink</button>}
          <button disabled={busy} onClick={()=>void track(card)}>{p.goal===card?'Clear goal':'Set goal for level '+info.level}</button>
        </>}
        {mode==='recruited' && <button className="lp-primary" onClick={()=>selectTab('Cards')}>View my cards</button>}
      </>}
      <button disabled={busy} onClick={close}>{confirming?'Cancel':celebrate?'Done':'Close'}</button>
    </Panel>
  }

  return <section className="lp-deck">
    <div className="lp-tabs">
      {tabs.map(t=><button key={t} aria-pressed={tab===t} disabled={busy}
        onClick={()=>selectTab(t)}>{t}{t==='Packs' && p.offer?.length?' •':''}</button>)}
    </div>
    {tab==='Book'?<Book p={p} inspect={c=>show(c)}/>:
      tab==='Packs'?<Packs p={p} busy={busy} open={()=>act({type:'pack'})} keep={card=>void purchase(card,'claim')}
        book={()=>selectTab('Book')} review={review}/>:
      tab==='Decks'?<Lineups p={p} busy={busy} act={act} queued={queued} done={()=>selectTab('Cards')}/>:<>
      {goal && !out && <GoalMeter p={p}>
        <button disabled={busy} onClick={()=>goal.remaining?review():show(goal.card,train?'confirm':'inspect')}>
          {goal.remaining?'Review':train?'Upgrade':'View'}
        </button>
      </GoalMeter>}
      <h2>My deck</h2>
      <p>8 cards · {cheap} affordable on turn 1 · {team.length-cheap} for later</p>
      <p>{!train?'Finish this battle to swap and upgrade.':!edit?'You’ve discarded this turn. Change decks after battle.':
        'Keep two low-cost couriers or buildings. Tap Swap to choose a reserve.'}</p>
      {out ? <><h3>Replace {cards[out].name}</h3>{row(out)}<h3>Choose a reserve</h3>{filters}{reserve.filter(visible).map(row)}
        {!reserve.some(visible) && <p>No matching reserves. Try another card type.</p>}</> :
        <>
          {!goal && <p className="lp-gifts">Tap Set goal on a card to track its next upgrade while you review.</p>}
          {filters}<h3>In your deck</h3>{team.filter(visible).map(row)}
          {!team.some(visible) && <p>No matches in this deck.</p>}
          <h3>Reserves</h3>
          <small>Included for free · {gifts.map(c=>cards[c].name).join(', ')}</small>
          {reserve.filter(visible).map(row)}
          {!reserve.some(visible) && <p>No matching reserves.</p>}
        </>}
    </>}
    {detail()}
  </section>
}
