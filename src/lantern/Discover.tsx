import { useState } from 'react'
import { cards, rank, roster, skill, stats, type Card } from './battle'
import { factionIds, factionOf, factions, type Faction } from './factions'
import { Crest } from './Emblem'
import { CardBack, Collectible, PairTip } from './CollectArt'
import { missing, owns, ink, packPrice, type Progress } from './session'
import { reviewEstimate } from './collect'

export function Book({p,inspect}:{p:Progress;inspect:(c:Card)=>void}) {
  const [section,choose]=useState<'All'|'Owned'|'Missing'>('All')
  const [family,filter]=useState<Faction>()
  const count=roster.length-missing(p).length
  const pages=roster.filter(c=>(!family || family===factionOf[c]) &&
    (section==='All' || (section==='Owned')===owns(p,c)))
  return <>
    <div className="lp-book-title">
      <h2>Collection book</h2><strong>{count} / {roster.length}</strong>
      <progress max={roster.length} value={count} aria-label="Cards collected"/>
    </div>
    <div className="lp-filters">
      {(['All','Owned','Missing'] as const).map(s=><button key={s} aria-pressed={section===s} onClick={()=>choose(s)}>{s}</button>)}
    </div>
    <div className="lp-families">
      {factionIds.map(id=><button key={id} aria-pressed={id===family} aria-label={factions[id].name}
        onClick={()=>filter(family===id?undefined:id)}><Crest id={id}/>{factions[id].name}</button>)}
    </div>
    <p>{family?factions[family].effect:'Tap a card to see its skill and a suggested partner. Locked cards come from packs.'}</p>
    <div className="lp-album">
      {pages.map(c=><button key={c} type="button" onClick={()=>inspect(c)}
        aria-label={cards[c].name+', '+(owns(p,c)?'owned, level '+rank(c,p.levels):'undiscovered')+(c===p.goal?', upgrade goal':'')}>
        <Collectible card={c} levels={p.levels} locked={!owns(p,c)}/>
        {c===p.goal && <span className="lp-book-pin">Goal</span>}
      </button>)}
    </div>
    {!pages.length && <p>{count===roster.length?'Your collection is complete.':'No cards match. Tap the selected faction again to clear it.'}</p>}
    <p className="lp-key">I · Bronze　 II · Jade　 III · Sapphire　 IV · Gold</p>
  </>
}

interface PackProps {
  p:Progress; busy:boolean
  open:()=>Promise<Progress|undefined>
  keep:(card:Card)=>void
  book:()=>void
  review:()=>void
}
export function Packs({p,busy,open,keep,book,review}:PackProps) {
  const [selected,pick]=useState<Card>()
  const [revealed,reveal]=useState<Card[]>()
  const offer=p.offer??[]
  const card=selected && offer.includes(selected)?selected:offer[0]
  const remaining=missing(p).length
  const reviews=reviewEstimate(packPrice-ink(p),p.daily?.count??0)
  const animate=revealed && offer.length===revealed.length && offer.every((c,i)=>revealed[i]===c)
  const latest=p.collection?.at(-1)
  if(card) return <section className="lp-pack lp-offer">
    <h2>Choose one to keep</h2>
    <p>{offer.length===1?'The last card in your collection.':'Tap each card to compare. Your choices are saved.'}</p>
    <div className={'lp-reveal'+(animate?' lp-opening':'')}>
      {offer.map(c=><button key={c} aria-pressed={card===c} disabled={busy}
        aria-label={'Inspect '+cards[c].name} onClick={()=>pick(c)}>
        <span className="lp-flip"><CardBack/><Collectible card={c} levels={[]}/></span>
      </button>)}
    </div>
    <div className="lp-offer-info" key={card} aria-live="polite">
      <h3>{cards[card].name} <Crest id={factionOf[card]} label/></h3>
      <small>{stats(card,[])}</small>
      <p>{skill(card,[])}</p>
      <PairTip p={p} card={card}/>
    </div>
    <button className="lp-primary" disabled={busy} onClick={()=>{pick(undefined);keep(card)}}>Keep {cards[card].name}</button>
    <small>Already paid · No extra Ink needed</small>
  </section>
  return <>
    <section className="lp-pack lp-sealed">
      <div className="lp-bundle"><CardBack/><CardBack/><CardBack/></div>
      <h2>{remaining?'River booster':'Collection complete'}</h2>
      <p>{remaining>1?'Reveal '+(remaining===2?'two':'three')+' different cards you don’t own. Choose one to keep.':
        remaining?'One card left. This pack completes your collection.':'All '+roster.length+' cards are yours. You can still upgrade them.'}</p>
      {!!remaining && <>
        {p.goal && <small>This uses {packPrice} Ink from the same balance as your {cards[p.goal].name} goal.</small>}
        <button className="lp-primary" disabled={busy || !!reviews} onClick={async()=>{
          const next=await open()
          if(next?.offer) reveal(next.offer)
        }}>Open pack · {packPrice} Ink</button>
        {!!reviews && <button disabled={busy} onClick={review}>Review for Ink · {reviews} more review{reviews===1?'':'s'}</button>}
      </>}
      <button className="lp-text-btn" onClick={book}>Collection book · {roster.length-remaining}/{roster.length} ›</button>
    </section>
    {latest && <div className="lp-latest">
      <strong>Latest recruit · {cards[latest].name}</strong>
      <PairTip p={p} card={latest}/>
    </div>}
  </>
}
