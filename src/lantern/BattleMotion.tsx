import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { gateHealth, isBuilding, type Piece, type Side } from './field'
import { Emblem, Icon } from './Emblem'
import { numbers, spot, track, type Beat } from './replay'
import './motion.css'

const delay=(ms:number)=>({'--lp-at':ms+'ms'} as CSSProperties)
const signed=(amount:number)=>amount>0?'+'+amount:'−'+Math.abs(amount)

export function Gate({health,rival,beat}:{health:number;rival?:string;beat?:Beat}) {
  const side:Side=rival?'rival':'you'
  const loss=(beat?.before[side]??health)-health
  const falls=beat?.broken===side
  return <div className={'lp-gate lp-'+side+(loss>0?' lp-breached':'')+(falls?' lp-collapse':'')}
    style={delay(beat?.impact??0)}>
    <span>{rival??'Your gate'}</span>
    <div aria-hidden="true" className="lp-meter">
      {Array.from({length:gateHealth},(_,i)=><i key={i}
        className={health>i?'full':health+loss>i?'lp-lost':''}
        style={{'--drop':((i%4)-1.5)*8+'px','--spin':(i%2?-1:1)*(28+i*7)+'deg'} as CSSProperties}/>)}
      {falls && <svg className="lp-fallen" viewBox="0 0 80 46" fill="#883827" stroke="#ffd690" strokeWidth="1.7">
        <g><path d="M39 5Q27 17 3 12L13 21H40M15 21H38V43H15ZM21 25H32V43H21Z"/></g>
        <g><path d="M41 5Q53 17 77 12L67 21H40M65 21H42V43H65ZM59 25H48V43H59Z"/></g>
        <path fill="#fffcda" stroke="none" d="M41 0L44 16L58 10L47 23L57 36L42 29L37 46L35 28L22 31L33 21L29 13L37 16Z"/>
      </svg>}
      {loss>0 && <b className="lp-float lp-gate-number">{signed(-loss)}</b>}
    </div>
    <strong>{health} / {gateHealth}</strong>
  </div>
}

function Condition({p}:{p:Piece}) {
  return <>
    {p.frozen && <svg className="lp-ice" viewBox="0 0 60 60">
      <path fill="#69d6ff44" stroke="#dbffff" strokeWidth="2" d="M6 18L18 6 39 5 54 18 56 38 39 55 19 54 4 35Z"/>
      <path fill="#8bdbffa6" stroke="#e5feff" d="M4 35L1 18 14 33 18 53ZM12 46L14 24 22 42 34 56 19 54ZM40 9L46 0 48 14 59 11 54 34 49 23ZM15 10L26 1 38 4 33 10Z"/>
      <path fill="none" stroke="white" d="M2 19L10 37 18 53M16 33L19 45 28 54M57 14L52 21 53 29"/>
    </svg>}
    {p.status==='growth' && <svg className="lp-vine" viewBox="0 0 60 60">
      <path d="M35 54C6 61 -3 27 12 13Q31 -2 43 9" fill="none" stroke="#d6ff95" strokeWidth="2.7" pathLength="1"/>
      <path fill="#80d651" stroke="#e6ffac" d="M11 45Q-1 43 2 29Q12 32 11 45M7 29Q9 15 22 17Q19 28 7 29M14 12Q5 9 8 1Q19 3 14 12M22 54Q20 42 13 39Q12 52 22 54M29 7Q38 -2 47 5Q42 14 29 7"/>
    </svg>}
    {p.status==='poison' && <span className="lp-bubbles"><i/><i/><i/></span>}
    {p.swift && <span className="lp-gust"><Icon kind="wind"/></span>}
  </>
}

function Token({p,order,beat}:{p:Piece;order:boolean;beat?:Beat}) {
  const ref=useRef<HTMLSpanElement>(null)
  useLayoutEffect(()=>{
    if(!beat || !ref.current?.animate) return
    const path=track(p,beat)
    if(!path.length) return
    const motion=ref.current.animate(path,{duration:beat.duration,fill:'both'})
    return ()=>motion.cancel()
  },[p,beat])
  const prior=beat?.before.pieces.find(q=>q.id===p.id)
  const gone=beat && !beat.frame.pieces.includes(p)
  const activated=beat?.moments.filter(c=>c.at.id===p.id)??[]
  // The engine clears one-round flags in the last snapshot. Display them
  // through that beat, including rounds where no couriers can move.
  const shown=beat ? {...p,
    swift:p.swift || prior?.swift || activated.some(c=>c.kind==='wind'),
    frozen:p.frozen || prior?.frozen || activated.some(c=>c.kind==='frost')} : p
  const changing=!!prior && prior.power!==p.power
  const change=activated.find(c=>c.amount)
  const when=change?.time??beat?.impact??0
  return <span ref={ref} aria-hidden="true"
    className={['lp-token','lp-'+p.side,order?'is-order':'',isBuilding(p.card)?'is-fixed':'',gone?'lp-departing':''].join(' ')}
    style={{...spot(p),...delay(when)}}>
    <Emblem card={p.card}/>
    <Condition p={shown}/>
    <b key={'hp-'+beat?.index} className={changing?'lp-after':''}>{p.power}</b>
    {changing && <b key={'prev-'+beat?.index} className="lp-before">{prior.power}</b>}
    {(shown.frozen || p.status || shown.swift) && <small key={'mark-'+beat?.index} className={'lp-mark'+(change?' lp-yield':'')}>
      {shown.swift?'»':''}{shown.frozen?'❄':''}{p.status==='growth'?'+1':p.status==='poison'?'−1':''}
    </small>}
  </span>
}

function Cog() {
  return <svg viewBox="0 0 40 40" fill="currentColor" stroke="#6e3a0f" strokeWidth="1.3">
    <path d="M16 1H24L25 6L28 7L33 5L36 8L33 13L35 16L39 17V23L35 24L33 27L36 32L32 36L27 33L24 35L23 39H17L16 35L13 33L8 36L4 32L7 27L5 24L1 23V17L5 16L7 13L4 8L8 4L13 7L16 5Z"/>
    <circle cx="20" cy="20" r="10" fill="#643416" stroke="#ffefb0" strokeWidth="2"/>
    <circle cx="20" cy="20" r="4.5"/>
  </svg>
}

function Sparks({beat}:{beat:Beat}) {
  return <div className="lp-effects" aria-hidden="true">
    <svg className="lp-flight" viewBox="0 0 100 100" preserveAspectRatio="none">
      {beat.moments.map(({kind,at,from,time},i)=>{
        if(!from) return null
        const swift=kind==='step' && beat.before.pieces.some(p=>p.id===at.id && p.swift)
        if(kind==='step' && !swift) return null
        const x=10+20*from.lane, y=87.5-25*from.row
        const dx=20*(at.lane-from.lane),dy=25*(from.row-at.row)
        return <g key={i} className={'lp-ray lp-fx-'+(swift?'wind':kind)} style={delay(time)}>
          {(swift?[-2,0,2]:[0]).map(d=><path key={d} pathLength="1" vectorEffect="non-scaling-stroke"
            d={'M'+(x+d)+' '+y+' q'+(dx*.5+d*.6+(dy && !swift?3:0))+' '+(dy*.5-(swift?0:5))+' '+dx+' '+dy}/>)}
        </g>
      })}
    </svg>
    {beat.moments.map(({kind,at,time},i)=>{
      if(kind==='step') return null
      return <span key={i} className={'lp-spark lp-fx-'+kind} style={{...spot(at),...delay(time)}}>
        <i/>
        {kind==='gear' ? <><Cog/><Cog/></> :
          kind==='wind' || kind==='frost'? <Icon kind={kind}/> :
          <svg viewBox="0 0 60 60" fill="currentColor">
            {kind==='growth' || kind==='heal'? <path d="M25 10H35V25H50V35H35V50H25V35H10V25H25Z"/> :
              kind==='poison'? <><circle cx="21" cy="25" r="9"/><circle cx="38" cy="33" r="8"/><circle cx="34" cy="12" r="5"/></> :
              <path d="M12 1L29 22 37 6 36 22 60 14 41 30 55 41 35 36 38 57 26 39 7 54 20 35 0 29 22 25Z"/>}
          </svg>}
      </span>
    })}
    {numbers(beat).map(({at,amount,time},i)=><span key={i}
      className={'lp-float '+(amount>0?'lp-plus':'lp-minus')}
      style={{...spot(at),...delay(time)}}>{signed(amount)}</span>)}
  </div>
}

export function Formation({pieces,plans,beat}:{pieces:Piece[];plans:Piece[];beat?:Beat}) {
  const fallen=beat?.before.pieces.filter(q=>!pieces.some(p=>p.id===q.id))??[]
  return <>
    {[...pieces,...fallen].map(p=><Token key={p.id} p={p} order={plans.includes(p)} beat={beat}/>)}
    {beat && <Sparks key={beat.index} beat={beat}/>}
  </>
}
