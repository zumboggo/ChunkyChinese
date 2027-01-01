import { useEffect, useRef, type ReactNode } from 'react'
import { baseHealth, cards, isBuilding, isSpell, rank, type Card } from './battle'
import { Crest, Emblem, Icon } from './Emblem'
import { Mark } from './CardFace'
import { factionOf } from './factions'
import { goalInfo, partnerTip } from './collect'
import { dailyPrize } from './reviews'
import { owns, type Progress } from './session'

export function Portrait({card,levels}:{card:Card;levels:Card[]}) {
  return <span className="lp-mini" data-rank={rank(card,levels)}><Emblem card={card}/></span>
}

export function Collectible({card,levels,locked=false}:{card:Card;levels:Card[];locked?:boolean}) {
  const c=cards[card]
  return <span className={'lp-print'+(locked?' lp-unknown':'')} data-rank={rank(card,levels)}>
    <span className="lp-window">
      <Emblem card={card}/>
      {locked && <svg aria-hidden="true" viewBox="0 0 28 32" fill="#122d3f" stroke="currentColor" strokeWidth="2">
        <path d="M7 14V9a7 7 0 1 1 14 0v5"/><rect x="3" y="13" width="22" height="17" rx="4"/>
        <path d="M14 19v5" strokeLinecap="round" strokeWidth="4"/>
      </svg>}
    </span>
    <span className="lp-stone">{c.cost}</span>
    {!locked && <span className="lp-grade">{rank(card,levels)}</span>}
    <strong>{c.name}</strong>
    <span className="lp-print-stats">
      <Crest id={factionOf[card]}/>
      {locked ? 'In packs' : <>
        <span><Mark kind={isSpell(card)?'spell':'health'}/>{baseHealth(card,levels)}</span>
        <span>{isSpell(card)?'Spell':isBuilding(card)?'Fixed':<><Mark kind="speed"/>{c.speed}</>}</span>
      </>}
    </span>
  </span>
}

export function CardBack() {
  return <span className="lp-card-back" aria-hidden="true">
    <svg viewBox="0 0 100 140" fill="none" stroke="currentColor">
      <rect x="5" y="5" width="90" height="130" rx="6"/>
      <path d="M11 25L25 11H75L89 25V115L75 129H25L11 115Z M50 19L87 70 50 121 13 70Z"/>
      <path d="M11 17H26V32H11ZM74 17H89V32H74ZM11 108H26V123H11ZM74 108H89V123H74Z M16 39L50 94 84 39M16 101L50 46 84 101" opacity=".6"/>
      <circle cx="50" cy="70" r="27" fill="#113948" strokeWidth="2"/>
      <circle cx="50" cy="70" r="23"/>
      <path fill="currentColor" d="M50 24L54 31 50 38 46 31ZM50 102L54 109 50 116 46 109Z"/>
    </svg>
    <Emblem card="light"/>
  </span>
}

export function PairTip({p,card,team}:{p:Progress;card:Card;team?:Card[]}) {
  const tip=partnerTip(p,card,team)
  if(!tip) return null
  return <div className="lp-pair-tip">
    <Portrait card={tip.other} levels={p.levels}/>
    <div><strong>Pair with {cards[tip.other].name}</strong>
      {!owns(p,tip.other) && <small> · In packs</small>}
      <p>{tip.text}</p>
    </div>
  </div>
}

export function GoalMeter({p,card,children}:{p:Progress;card?:Card;children?:ReactNode}) {
  const goal=goalInfo(p,card)
  if(!goal) return null
  return <section className="lp-saving-for" aria-label="Upgrade goal">
    <Portrait card={goal.card} levels={p.levels}/>
    <div>
      <strong>{goal.name}</strong>
      <progress value={Math.min(goal.wallet,goal.cost)} max={goal.cost} aria-label={goal.name+' Ink'}/>
      <small aria-live="polite">{goal.text} · {Math.min(goal.wallet,goal.cost)}/{goal.cost} Ink</small>
      {goal.bonus && <small>Includes today’s +{dailyPrize} Ink bonus</small>}
    </div>
    {children}
  </section>
}

// A native modal keeps focus out of the deck and supports Escape and Android Back.
export function Panel({title,close,busy,children}:{title:string;close:()=>void;busy:boolean;children:ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog className="lp-panel" aria-label={title} ref={ref}
    onCancel={event=>{event.preventDefault();if(!busy)close()}}
    onClick={event=>{if(!busy && event.target===event.currentTarget)close()}}>
    <div>{children}</div>
  </dialog>
}

export function Trophy({card,levels,celebrate}:{card:Card;levels:Card[];celebrate:boolean}) {
  return <div className={'lp-trophy'+(celebrate?' lp-celebrate':'')}>
    {celebrate && <>
      <span className="lp-rays" aria-hidden="true"/>
      <span className="lp-stars" aria-hidden="true">
        {Array.from({length:12},(_,i)=><i key={i} style={{transform:'rotate('+i*30+'deg)'}}><Icon kind="neutral"/></i>)}
      </span>
    </>}
    <Collectible card={card} levels={levels}/>
  </div>
}
