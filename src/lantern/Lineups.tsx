import { useState } from 'react'
import { cards, opener, type Card } from './battle'
import { factionOf } from './factions'
import { Crest } from './Emblem'
import { Panel, Portrait, PairTip } from './CollectArt'
import { plans, lineup } from './collect'
import { canEdit, type Action, type Progress, type Slot } from './session'

interface Props {
  p:Progress
  busy:boolean
  queued:boolean
  act:(action:Action)=>Promise<Progress|undefined>
  done:()=>void
}

function Roster({team,p}:{team:Card[];p:Progress}) {
  return <>
    <div className="lp-lineup">{team.map(c=><Portrait key={c} card={c} levels={p.levels}/>)}</div>
    <p>{team.map(c=>cards[c].name).join(' · ')}</p>
  </>
}

export function Lineups({p,busy,queued,act,done}:Props) {
  const [saved,setSaved]=useState(false)
  const [overwrite,setOverwrite]=useState<Slot>()
  const [proposal,setProposal]=useState<{team:Card[];name:string;slot?:Slot;version:number}>()
  const active=(team:Card[])=>team.every(c=>p.battle.deck.includes(c))
  const edit=canEdit(p.battle)
  const count=Object.keys(p.teams??{}).length
  return <>
    <div className="lp-filters">
      <button aria-pressed={!saved} onClick={()=>setSaved(false)}>Suggested</button>
      <button aria-pressed={saved} onClick={()=>setSaved(true)}>Saved · {count}/3</button>
    </div>
    {!edit && <p>Change decks between battles, before your first discard.</p>}
    {saved ? <>
      <h2>Saved decks</h2>
      <p>Keep three lineups. All use your latest upgrades.</p>
      {([1,2,3] as const).map(slot=>{
        const group=p.teams?.[slot]
        const current=!!group && active(group)
        return <div className="lp-slot" key={slot}>
          <strong>Deck {slot}{current?' · Active':group?'':' · Empty'}</strong>
          {group && <Roster team={group} p={p}/>}
          <div>
            <button disabled={busy || current} onClick={()=>{
              if(group && overwrite!==slot) setOverwrite(slot)
              else {void act({type:'saveTeam',slot});setOverwrite(undefined)}
            }}>{group?overwrite===slot?'Confirm replace':'Replace':'Save current deck'}</button>
            {overwrite===slot && <button onClick={()=>setOverwrite(undefined)}>Cancel</button>}
            {group && !current && <button disabled={!edit || busy} onClick={()=>{
              setProposal({team:group,name:'Deck '+slot,slot,version:p.version})
              setOverwrite(undefined)
            }}>Load</button>}
          </div>
        </div>
      })}
    </> : <>
      <h2>Suggested decks</h2>
      <p>Built from your collection. Each deck includes a faction pair and at least two low-cost opening plays.</p>
      {plans.map(plan=>{
        const team=lineup(p,plan)
        const id=plan.faction
        const key=team?.find(c=>factionOf[c]===id)
        return <section key={id} className="lp-slot lp-plan-deck">
          <div><h3>{plan.name}</h3><Crest id={id} label/></div>
          <p>{plan.strategy}</p>
          {team ? <>
            <Roster team={team} p={p}/>
            <small>{team.filter(opener).length} opening cards · {team.filter(c=>factionOf[c]===id).length} of this faction</small>
            {key && <PairTip p={p} card={key} team={team}/>}
            <button disabled={busy || !edit || active(team)}
              onClick={()=>setProposal({team,name:plan.name,version:p.version})}>
              {active(team)?'Active deck':'Use '+plan.name}
            </button>
          </> : <strong>Collect one more Reedkin to pair with Drum Frog.</strong>}
        </section>
      })}
    </>}
    {proposal && p.version===proposal.version && <Panel title="Use this deck" busy={busy} close={()=>setProposal(undefined)}>
      <h2>{proposal.name}</h2>
      <Roster team={proposal.team} p={p}/>
      <p>This replaces your active deck. Your three save slots stay unchanged.</p>
      {queued && <p>Changing decks clears your queued orders.</p>}
      <button className="lp-primary" disabled={busy || !edit} onClick={async()=>{
        const next=await act(proposal.slot?{type:'loadTeam',slot:proposal.slot}:{type:'equip',team:proposal.team})
        setProposal(undefined)
        if(next) done()
      }}>Use this deck</button>
      <button disabled={busy} onClick={()=>setProposal(undefined)}>Cancel</button>
    </Panel>}
  </>
}
