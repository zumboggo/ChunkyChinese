import { useEffect, useState } from 'react'
import {
  isSpell, isBuilding, opponent, rank, resolve, rivalLevels, type Rival, cards, coordinate, deployment, front, gateHealth, lanes, legal, lit, maxTurns, remaining, result,
  sameTile, skill, supply, type Card, type Frame, type Move, type Piece, type Tile,
} from './battle'
import { CardFace, Details, Mark } from './CardFace'
import { factionOf, factions, linked } from './factions'
import { Crest, Emblem, Icon } from './Emblem'
import { firstWinPrize, turns, type Progress } from './session'
import { keys } from './study'
import type { HotkeySettings } from '../types'

function Gate({ health, rival }: { health: number; rival?: string }) {
  return <div className={'lp-gate ' + (rival ? 'lp-rival' : 'lp-you')}>
    <span>{rival ?? 'Your gate'}</span>
    <div aria-hidden="true">{Array.from({length: gateHealth}, (_,i) => <i key={i} className={health > i ? 'full' : ''}/>)}</div>
    <strong>{health} / {gateHealth}</strong>
  </div>
}

function Token({ piece, preview }: { piece: Piece; preview: boolean }) {
  const { side, row, lane, card, power } = piece
  return <span aria-hidden="true" className={['lp-token','lp-'+side,preview?'is-order':'',isBuilding(card)?'is-fixed':''].join(' ')}
    style={{ left: (10 + 20*lane)+'%', top: 'calc('+(12.5 + (3-row)*25)+'% '+(row>=2?'-':'+')+' 3px)' }}>
    <Emblem card={card}/><b>{power}</b>
    {(piece.frozen || piece.status || piece.swift) && <small className="lp-mark">
      {piece.swift?'»':''}{piece.frozen?'❄':''}{piece.status==='growth'?'+1':piece.status==='poison'?'−1':''}
    </small>}
  </span>
}

interface BoardProps {
  progress: Progress
  frame?: Frame
  busy: boolean
  hotkeys: HotkeySettings
  orders: Move[]
  stage: (moves: Move[]) => void
  play: () => void
  study: () => void
  skip: () => void
  rematch: (rival?: Rival) => void
  trail: () => void
  discard: (card: Card) => void
}

const tiles = [3,2,1,0].flatMap(row => lanes.map((_,lane) => ({row,lane})))
type Inspection = {card: Card; hp?: number; rival?: boolean; status?: Piece['status']}

export function Board({ progress, frame, busy, hotkeys, orders, stage, play, study, skip, rematch, discard, trail }: BoardProps) {
  const { battle:b, levels } = progress
  const hand = b.deck.slice(0,4)
  const options = legal(b,'you',orders)
  const [selected, select] = useState<Card>(b.discarded?.into ?? options[0]?.card ?? hand[0])
  const [forecast, showForecast] = useState(false)
  const [explainLight, explain] = useState(false)
  const rival=b.rivalId??'wharf'
  const [step,setStep]=useState<number>()
  const startForecast=()=>{setStep(undefined);showForecast(true)}
  const [cursor, point] = useState<Tile>()
  const [detail, inspect] = useState<Inspection>()
  const card = selected
  const free = options.filter(m => m.card===card)
  const end = result(b), available = turns(progress)
  const turn = Math.min(b.turn-Number(!!end),maxTurns)
  const budget = supply(turn), left = remaining(turn,orders)
  const needed = 3 - progress.reviews%3
  const timeline = forecast && !frame && !end ? resolve(b,orders,levels) : []
  const index = step ?? timeline.length-1
  const future = timeline.at(index)
  const final = timeline.at(-1)
  const marks = (frame??future)?.hits??[]
  const shown = frame ?? future ?? b
  const plans = frame || future || end ? [] : [
    ...b.intent.filter(m=>!isSpell(m.card)).map(m => deployment(b,m,'rival',[])),
    ...orders.filter(m=>!isSpell(m.card)).map(m => deployment(b,m,'you',levels)),
  ]
  const pieces = [...shown.pieces,...plans]
  const paired=linked(card,b,orders,'you')
  const placed = orders.find(m => m.card===card)
  const preview = placed && !isSpell(card) ? deployment(b,placed,'you',levels) : undefined
  const forced = !orders.length && !options.length
  const price = cards[card].cost
  const canDiscard = !placed && !b.discarded && !busy && !end && !frame && !future
  const light = lit(turn)
  const short = (c: Card) => c==='tower'?'Tower':cards[c].name.split(' ').at(-1)
  const hint = placed && isSpell(card)?'Spell queued at '+coordinate(placed)+'. Tap the target to undo.':placed ? 'Placed on '+coordinate(placed)+' · '+preview!.power+' health. Tap the piece to undo.' :
    price>left ? 'Needs '+(price-left)+' more Supply. '+skill(card,levels) :
    isSpell(card)?(free.length?'Tap a highlighted target. ':'No valid targets yet. ')+skill(card,levels) :
    !free.length ? isBuilding(card) && b.pieces.some(p=>p.side==='you'&&p.card===card) ? 'Your '+cards[card].name+' is already standing.' : 'No open space for this card.' :
    skill(card,levels)
  const choose = (c: Card) => {
    point(undefined)
    select(c)
  }
  const undo = (move: Move) => {
    stage(orders.filter(m => m!==move))
    choose(move.card)
  }
  const place = (move: Move) => {
    stage([...orders,move])
    choose(move.card)
  }
  const confirm = () => {
    if (frame) skip()
    else if (end) rematch(rival)
    else if (!available) study()
    else if (orders.length || forced) play()
  }

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (busy || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase(), index = keys(hotkeys).indexOf(k)
      if (detail) {
        if (['escape','enter',' ',hotkeys.playPause].includes(k)) { inspect(undefined); e.preventDefault() }
        return
      }
      if (future) {
        if (['escape','enter',' ',hotkeys.playPause,'v'].includes(k)) { showForecast(false); e.preventDefault() }
        return
      }
      if (frame || end) {
        if (k!==hotkeys.playPause && k!=='enter' && k!==' ') return
        confirm()
      } else if (index>=0) choose(hand[index])
      else if (k==='d' && canDiscard) discard(card)
      else if (k==='v' && (orders.length || forced)) startForecast()
      else if (k.startsWith('arrow')) {
        const vertical = k==='arrowup'||k==='arrowdown'
        const sign = k==='arrowup'||k==='arrowright'?1:-1
        let dest = free[0]
        if (cursor) {
          for (let step=1;step<=5;step++) {
            const next = vertical ? { ...cursor,row:(cursor.row+4+sign*step)%4 } :
              { ...cursor,lane:(cursor.lane+5+sign*step)%5 }
            const match = free.find(m=>sameTile(m,next))
            if (match) { dest=match; break }
          }
        }
        if (dest) point(dest)
      } else if (k===hotkeys.choiceF) study()
      else if (k===hotkeys.choiceE || k==='backspace') {
        const last = orders.at(-1)
        if (last) undo(last)
        else if (canDiscard && k===hotkeys.choiceE) discard(card)
      } else if (k===hotkeys.playPause || k===' ' || (k==='enter' && !(e.target instanceof HTMLButtonElement))) {
        const tile = cursor && free.find(m=>sameTile(m,cursor))
        if (tile) place(tile)
        else confirm()
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })

  return <>
    <div className="lp-caption">
      <span>Turn {turn}/{maxTurns}</span>
      <span>{end?'Finished':frame?'Marching…':'Front · Row '+(front(b,'you')+1)}</span>
      {end ? <span>{progress.wins} wins</span> :
        <span className="lp-budget" aria-live="polite"><Mark kind="cost"/>{left}/{budget} Supply</span>}
    </div>
    <div className="lp-initiative">
      <span>{b.first==='rival'?'Rival moves first':'You move first'} · Front to back</span>
      <button disabled={busy || !!frame || !!future} onClick={trail}>Challenges ›</button>
    </div>
    <div className="lp-field">
      <Gate health={shown.rival} rival={opponent(b).name}/>
      <div className="lp-columns" aria-label="Lanes">
        {lanes.map((l,i) => i===light ? <button key={l} className="is-lit"
          aria-expanded={explainLight} aria-label={'Lit lane '+l+', explain bonus'} onClick={()=>explain(!explainLight)}>
          {l}<Emblem card="light"/>+1
        </button> : <span key={l}>{l}</span>)}
      </div>
      {explainLight && <p className="lp-light-note">A courier placed in {lanes[light]} gains 1 HP. Buildings get no bonus. {turn<maxTurns?'Next lane · '+lanes[lit(turn+1)]:''}</p>}
      <div className="lp-river" aria-label="Five bridges">
        <div className="lp-ranks" aria-hidden="true">{[4,3,2,1].map(r=><b key={r}>{r}</b>)}</div>
        <div className="lp-stream" aria-hidden="true">{lanes.map(l=><i key={l}/>)}</div>
        <div className="lp-tiles">
          {tiles.map(t=>{
            const order = !future && !frame && orders.find(m=>sameTile(t,m))
            const piece = pieces.find(p=>sameTile(t,p))
            const match = free.find(m=>sameTile(m,t))
            const target = !frame && !future && !end && match
            const enemySpell = !frame && !future && b.intent.find(m=>isSpell(m.card) && sameTile(t,m))
            const cast = order && isSpell(order.card)
            const struck = marks.some(m=>sameTile(m,t))
            const desc = piece ? (piece.side==='you'?'Your ':'Rival ')+cards[piece.card].name+
              ', '+piece.power+' HP'+(piece.status?', '+piece.status:'')+(piece.frozen?', frozen':'')+
              (enemySpell?', rival casts '+cards[enemySpell.card].name:'')+(plans.includes(piece)?', planned':'') : ''
            const label = coordinate(t)+(desc?', '+desc:'')+
              (order?', undo':target?(isSpell(card)?', cast ':', place ')+cards[card].name:'')
            return <button key={coordinate(t)} aria-label={label} title={label}
              className={[t.lane===light && !end?'sunlit':'',t.row>=2?'far':'near',target?'open':'',target && isSpell(card)?'spell-target':'',struck?'lp-struck':'',cursor && sameTile(cursor,t)?'aim':''].join(' ')}
              disabled={busy || !!frame || !!future || (!piece && !target)}
              onClick={()=>{
                if (order) undo(order)
                else if (target) place(target)
                else if (piece) inspect({card:piece.card,hp:piece.power,rival:piece.side==='rival',status:piece.status})
              }}>
              {target && !isSpell(card) && <i/>}
              {(enemySpell || cast) && <span className="lp-cast" aria-hidden="true">
                {enemySpell && <b className="lp-rival">✦</b>}{cast && <b className="lp-you">✦</b>}
              </span>}
            </button>
          })}
        </div>
        {pieces.map(p=><Token key={p.id} piece={p} preview={plans.includes(p)}/>)}
      </div>
      <Gate health={shown.you}/>
    </div>
    {future && final ? <section className="lp-result lp-forecast">
        <h2>Turn preview</h2>
        <div className="lp-scrub">
          <button aria-label="Previous step" disabled={index===0} onClick={()=>setStep(index-1)}>‹</button>
          <span aria-live="polite">{index+1} / {timeline.length} · {future.label}</span>
          <button aria-label="Next step" disabled={index===timeline.length-1} onClick={()=>setStep(index+1)}>›</button>
        </div>
        <p>Final damage · {opponent(b).name} −{b.rival-final.rival} · You −{b.you-final.you}</p>
        <p>No turn spent.</p>
        <button className="lp-primary" autoFocus onClick={()=>showForecast(false)}>Back to orders</button>
      </section> : frame ? <div className="lp-result"><p role="status">{frame.label}</p><button onClick={skip}>Skip replay</button></div>
      : end ? <section className="lp-result">
        <h2>{end}</h2>
        <p>{end==='Victory'?opponent(b).name+' carries the mayor home.':end==='Draw'?'The mayor may have to fly.':'Your team carries the mayor uphill.'} You keep all earned Ink.</p>
        {progress.bounty===rival && <strong className="lp-bounty">First victory · +{firstWinPrize} Ink</strong>}
        <button className="lp-primary" onClick={trail} disabled={busy}>Choose next challenge</button>
        <button onClick={()=>rematch(rival)} disabled={busy}>Replay {opponent(b).name}</button>
      </section> : <>
        <div className="lp-lamp-line">
          <span><Emblem card="light"/> Lit {lanes[light]} · +1 HP to couriers</span>
          {turn<maxTurns && <small>Next {lanes[lit(turn+1)]}</small>}
          <small className="lp-intent">{b.intent.length?'Rival · '+b.intent.map(coordinate).join(' + '):'Rival passes'}</small>
        </div>
        <div className="lp-plan">
          <span>{orders.length ? orders.map(coordinate).join(' · ')+' queued' :
            !options.length?'March without placing a card':free.length?isSpell(card)?'Tap a marked piece':'Tap a glowing space':isSpell(card)?'No spell target':'Choose an affordable card'}</span>
          {(orders.length>0 || forced) && <button onClick={startForecast} disabled={busy}>Preview</button>}
          {orders.length>0 && <button disabled={busy} onClick={()=>undo(orders.at(-1)!)}>↶ Undo</button>}
          {!orders.length && b.intent.some(m=>isSpell(m.card)) && <small>
            {b.intent.filter(m=>isSpell(m.card)).map(m=>cards[m.card].name+' '+coordinate(m)).join(' · ')}
          </small>}
        </div>
        <div className="lp-hand" role="group" aria-label="Your hand">
          {hand.map(c=><CardFace key={c} card={c} levels={levels} disabled={busy}
            linked={linked(c,b,orders,'you')} selected={c===card} placed={orders.some(m=>m.card===c)} blocked={!options.some(m=>m.card===c)}
            choose={()=>{ if (selected===c) inspect({card:c}); else choose(c) }}/>)}
        </div>
        <div className="lp-selection">
          <button className="lp-hint" onClick={()=>inspect({card})} aria-label={'Inspect '+cards[card].name}>
            <strong>{cards[card].name} {rank(card,levels)} · <Crest id={factionOf[card]} label/></strong>
            <small>{hint}</small>
            {paired && <small className="lp-linked">{placed?'Paired':'Pair ready'} · {factions[factionOf[card]].effect}</small>}
          </button>
          <button className="lp-draw" disabled={!canDiscard} onClick={()=>discard(card)} aria-label={b.discarded?'Discard used':'Discard '+cards[card].name+', draw '+cards[b.deck[4]].name+' for free'}>
            <span><Icon kind="draw"/> {b.discarded?'Discard used':'Discard '+short(card)}</span>
            <small aria-live="polite">{b.discarded?'Drew '+short(b.discarded.into):
              placed?'Undo first':'Draw '+short(b.deck[4])+' · Free'}</small>
          </button>
        </div>
        <div className="lp-actions">
          <button className="lp-primary" onClick={confirm} disabled={busy || (!!available && !orders.length && !forced)}>
            <Icon kind="pin"/> {!available?'Review '+needed+(needed===1?' word':' words')+' to play':forced?'March only':
              !orders.length?'Place a card':'March · '+orders.length+(orders.length===1?' card':' cards')}
          </button>
          {!!available && <button disabled={busy} onClick={study}>Review more</button>}
        </div>
      </>}
    {detail && <Details card={detail.card} levels={detail.rival?rivalLevels(b):levels} hp={detail.hp} status={detail.status} close={()=>inspect(undefined)}/>}
  </>
}
