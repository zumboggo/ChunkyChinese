import { useState } from 'react'
import { cards, ranks, result, rivals, trail, type Rival } from './battle'
import { Emblem } from './Emblem'
import { canEdit, firstWinPrize, unlocked, type Progress } from './session'

export function Campaign({p,busy,queued,challenge}: {
  p: Progress; busy: boolean; queued: boolean; challenge: (id:Rival)=>void
}) {
  const current=p.battle.rivalId??'wharf'
  const finished=!!result(p.battle)
  const [selected,select]=useState<Rival>(current)
  const active=rivals[selected]
  const ready=canEdit(p.battle) && !queued
  return <section className="lp-route">
    <h2>Challenge trail</h2>
    <p>{p.cleared?.length??0} / {trail.length} beaten · +{firstWinPrize} Ink for your first win against each rival.</p>
    <div className="lp-steps">
      {trail.map((id,i)=>{
        const r=rivals[id]
        const open=unlocked(p,id)
        return <button key={id} onClick={()=>select(id)} aria-pressed={id===selected}>
          <b>{i+1}</b>
          <span>{r.name}<small>{r.style}</small></span>
          <small>{!open?r.wins+(r.wins===1?' win':' wins'):p.cleared?.includes(id)?'✓ Beaten':id===current?'Current':'Open'}</small>
        </button>
      })}
    </div>
    <section className="lp-slot">
      <strong>{active.name} · Level {ranks[active.training]}</strong>
      <div>{active.team.map(c=><Emblem key={c} card={c}/>)}</div>
      <p>{active.team.map(c=>cards[c].name).join(' · ')}</p>
      {!unlocked(p,selected)?<p>Win {active.wins-p.wins} more to unlock.</p>:
        !ready?<p>{queued?'Undo your orders first.':'You can change rivals after this battle.'}</p>:
        !finished && current===selected?<p>Your current rival. Choose another before discarding.</p>:
        <button disabled={busy} className="lp-primary" onClick={()=>challenge(selected)}>
          Challenge {active.name}
        </button>}
    </section>
  </section>
}
