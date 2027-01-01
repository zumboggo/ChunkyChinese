import type { Cue, Field, Frame, Piece, Side, Tile } from './field'

export const spot = (t:Tile) => ({
  left: (10+20*t.lane)+'%',
  top: 'calc('+(12.5+(3-t.row)*25)+'% '+(t.row>=2?'-':'+')+' 3px)',
})

type Moment = Cue & { time:number }
export interface Beat {
  index:number
  before:Field
  frame:Frame
  moments:Moment[]
  impact:number
  duration:number
  broken?:Side
}

const stride=150
export function makeBeat(before:Field,frame:Frame,index:number):Beat {
  const cues=frame.cues??[]
  const broken=before.rival>0 && !frame.rival?'rival':before.you>0 && !frame.you?'you':undefined
  const travel=new Map<string,number>()
  const struck=new Set<string>()
  let impact=205
  // Runners can cross the river, turn to flank, then capture. Reserve time
  // for each step before contact, and for the capture after contact.
  for(const cue of cues) {
    if(cue.kind==='step' && !struck.has(cue.at.id)) {
      travel.set(cue.at.id,(travel.get(cue.at.id)??0)+stride)
    }
    const id=cue.kind==='strike'?cue.from?.id:cue.kind==='gate'?cue.at.id:undefined
    if(id) {
      struck.add(id)
      impact=Math.max(impact,170+(travel.get(id)??0))
    }
  }
  travel.clear()
  struck.clear()
  const moments=cues.map(cue=>{
    let time=impact
    const id=cue.at.id
    if(cue.kind==='strike' && cue.from) struck.add(cue.from.id)
    if(cue.kind==='step') {
      time=struck.has(id)?impact+165:(travel.get(id)??0)+stride
      travel.set(id,time)
    }
    return {...cue,time}
  })
  const duration=Math.max(index===0?390:485, ...moments.map(cue=>
    cue.time+(cue.kind==='gate'?broken?880:595:cue.kind==='step' && !cue.amount?140:560)))
  return {index,frame,before,impact,moments,duration,broken}
}

// Keep separate gains and losses even if a spell and a status tick cancel out.
export function numbers(beat:Beat) {
  const sums=new Map<string,Moment>()
  for(const cue of beat.moments) {
    if (!cue.amount || cue.kind==='gate') continue
    const key=[cue.at.lane,cue.at.row,Math.sign(cue.amount)].join(':')
    const prior=sums.get(key)
    if(prior) prior.amount+=cue.amount
    else sums.set(key,{...cue})
  }
  return [...sums.values()]
}

// One path per piece, including pieces that won't exist in the next frame.
export function track(p:Piece, beat:Beat) {
  const prior=beat.before.pieces.find(q=>q.id===p.id)
  const alive=beat.frame.pieces.some(q=>q.id===p.id)
  const steps=beat.moments.filter(c=>c.kind==='step' && c.at.id===p.id)
  const attack=beat.moments.find(c=>c.kind==='strike' && c.from?.id===p.id)
  const gate=beat.moments.find(c=>c.kind==='gate' && c.at.id===p.id)
  const hurt=beat.moments.some(c=>c.at.id===p.id && c.amount<0)
  const {impact,duration}=beat
  if(prior && alive && !steps.length && !attack && !hurt && p.lane===prior.lane && p.row===prior.row) return []
  const frames:Keyframe[]=[]
  const put=(ms:number,t:Tile,size=1,opacity=1)=>{
    frames.push({...spot(t),offset:ms/duration,opacity,transform:'translate(-50%,-50%) scale('+size+')',
      easing:'cubic-bezier(.24,.65,.38,1)'})
  }
  const start=prior??p
  put(0,start,prior?1:.42,prior?1:0)
  if(!prior) put(160,p,1.12)
  for(const step of steps) put(step.time,step.at)
  if(attack || gate) {
    const origin=attack?.from??gate!.at
    const dest=attack?.at??{lane:origin.lane,row:origin.row+(p.side==='you'?1:-1)}
    put(impact-135,origin,.94)
    const contact={lane:origin.lane+.62*(dest.lane-origin.lane),row:origin.row+.62*(dest.row-origin.row)}
    put(impact,contact,1.1)
    if(!alive) put(impact+180,gate?dest:contact,.32,0)
  } else if(!alive || hurt) {
    put(impact-5,start)
    put(impact+60,start,alive ? .84 : 1.11)
    if(!alive) put(impact+240,start,.25,0)
  }
  put(duration,p,alive?1:.25,alive?1:0)
  return frames.sort((a,b)=>Number(a.offset)-Number(b.offset))
}
