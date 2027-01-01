import {
  baseHealth, cards, coordinate, direction, home, isBuilding, isSpell, lanes, other,
  rivalLevels, sameTile, type Battle, type Card, type Cue, type CueKind, type Point, type Field, type Move, type Piece, type Side, type Tile,
} from './field'

import { applyCombos, type Faction } from './factions'

const across = (p: Tile,q: Tile) => Math.abs(p.lane-q.lane)
const bordering = (p: Tile,q: Tile) => across(p,q)+Math.abs(p.row-q.row)===1
const weakest = (a: Piece,b: Piece) => a.power-b.power || a.lane-b.lane

export function effects() {
  const notes: string[] = [], hits: Tile[] = []
  const cues: Cue[] = []
  const point = ({id,lane,row}:Point) => ({id,lane,row})
  function cue(kind:CueKind, p:Point, amount=0, source?:Point) {
    cues.push({kind,at:point(p),amount,from:source && point(source)})
  }
  function change(p:Piece, amount:number, kind:CueKind, source?:Piece) {
    p.power+=amount
    cue(kind,p,amount,source)
  }
  return {notes,hits,cues,cue,change,mark(p: Tile) { hits.push({row:p.row,lane:p.lane}) }}
}
export type Effects = ReturnType<typeof effects>

// Remove each wave together. Explosions may trigger other Beetles exactly once.
export function defeated(field: Field, fx: Effects) {
  while (field.pieces.some(p=>p.power<=0)) {
    const bursts=field.pieces.filter(p=>p.card==='beetle' && p.power<=0)
    field.pieces=field.pieces.filter(p=>p.power>0)
    for (const p of bursts) {
      fx.cue('burst',p)
      fx.notes.push('Burst at '+coordinate(p))
      for (const q of field.pieces) if (q.side!==p.side && bordering(p,q)) {
        fx.change(q,-2,'hit',p)
        fx.mark(q)
      }
    }
  }
}

export function cast(field: Field,b: Battle,moves: Move[],levels: Card[]) {
  const fx=effects()
  // Tick only marks carried into the round. Spells resolve before new arrivals.
  for (const p of field.pieces) if (p.status) {
    fx.change(p,p.status==='growth'?1:-1,p.status)
    fx.notes.push(coordinate(p)+(p.status==='growth'?' grows +1':' poison −1'))
    fx.mark(p)
  }
  function apply(orders: Move[],training: Card[]) {
    for (const m of orders.filter(m=>isSpell(m.card))) {
      const victim=field.pieces.find(p=>sameTile(p,m))
      if (!victim) continue
      const power=baseHealth(m.card,training)
      if (m.card==='spring') {
        fx.change(victim,power,'growth')
        victim.status='growth'
      } else {
        fx.change(victim,-power,m.card==='flurry'?'frost':'hit')
        if (m.card==='flurry') victim.frozen=true
      }
      fx.mark(victim)
      fx.notes.push(cards[m.card].name+' '+coordinate(m)+(m.card==='spring'?' +':' −')+power)
    }
  }
  apply(moves,levels)
  apply(b.intent,rivalLevels(b))
  defeated(field,fx)
  return fx
}

function spawn(field: Field, p: Piece, lane: number, row: number, card: 'frog'|'carp', turn: number) {
  if (lane<0 || lane>=lanes.length || row<0 || row>3 || row===home(other(p.side)) ||
    field.pieces.some(q=>q.lane===lane && q.row===row)) return false
  field.pieces.push({lane,row,side:p.side,card,power:1,id:p.id+'-spawn-'+turn})
  return true
}

export function arrivals(field: Field, incoming: Piece[], turn: number, bonuses: Record<Side,Set<Faction>>, sequence: Side[]) {
  const fx=effects()
  const fresh=incoming.filter(p=>field.pieces.includes(p))
  for (const p of fresh) {
    const ahead=p.row+direction(p.side)
    if (p.card==='otter') {
      const row = p.side==='you'?1:2
      const allies=field.pieces.filter(q=>q.side===p.side && q.row===row &&
        !isBuilding(q.card) && !fresh.includes(q) && q.lane!==p.lane)
        .sort((a,b)=>across(p,a)-across(p,b) || a.lane-b.lane)
      for (const ally of allies) {
        const lane=ally.lane+Math.sign(p.lane-ally.lane)
        if (field.pieces.some(q=>q.lane===lane && q.row===row)) continue
        ally.lane=lane
        fx.notes.push('Otter shifts '+cards[ally.card].name+' to '+coordinate(ally))
        break
      }
    }
    if (p.card==='yak') {
      const q=field.pieces.find(q=>q.side!==p.side && !isBuilding(q.card) && q.lane===p.lane && q.row===ahead)
      if (!q) continue
      const row=q.row+direction(p.side)
      const blocked=row<0 || row>3 || field.pieces.some(t=>t.row===row && t.lane===q.lane)
      if (blocked) fx.change(q,-2,'hit',p)
      else q.row=row
      fx.mark(q)
      fx.notes.push('Yak '+(blocked?'hits −2 at ':'pushes to ')+coordinate(q))
    }
    if (p.card==='carp' && [-1,1].some(dx=>spawn(field,p,p.lane+dx,p.row,'carp',turn))) {
      fx.notes.push('Carp spawns a twin')
    }
  }

  for (const p of fresh) {
    const friends=field.pieces.filter(q=>q.side===p.side && q!==p)
    const enemies=field.pieces.filter(q=>q.side!==p.side)
    const courier=enemies.filter(q=>q.lane===p.lane && !isBuilding(q.card) &&
      (p.card==='crane' || (q.row-p.row)*direction(p.side)>0))
      .sort((a,b)=>Math.abs(a.row-p.row)-Math.abs(b.row-p.row))[0]
    if (p.card==='wolf') {
      const pack=friends.filter(q=>bordering(p,q)).length
      if (pack) { fx.change(p,pack,'heal'); fx.notes.push('Wolf +'+pack) }
    }
    if (p.card==='deer') for (const q of friends.filter(q=>!isBuilding(q.card) && bordering(p,q))) {
      q.status='growth'
      fx.cue('growth',q,0,p)
      fx.notes.push('Growth at '+coordinate(q))
      fx.mark(q)
    }
    if (p.card==='monk') {
      const q=friends.filter(q=>!isBuilding(q.card)).sort(weakest)[0]
      if (q) {
        if (q.status==='poison') delete q.status
        fx.change(q,2,'heal',p)
        fx.notes.push('Monk heals '+coordinate(q)+' +2')
        fx.mark(q)
      }
    }
    if (courier && (p.card==='viper' || p.card==='owl')) {
      if (p.card==='viper') courier.status='poison'
      else courier.frozen=true
      fx.cue(p.card==='viper'?'poison':'frost',courier,0,p)
      fx.mark(courier)
      fx.notes.push((p.card==='viper'?'Poison at ':'Frost at ')+coordinate(courier))
    }
    const targets=enemies.filter(q=>{
      const dx=across(p,q), dy=(q.row-p.row)*direction(p.side)
      switch (p.card) {
        case 'mantis': return dx===1 && dy===0
        case 'badger': return dx<=1 && dy===1
        case 'quail': return dx===0 && dy>0
        case 'ram': return dx===0 && dy>0 && dy<=2
        case 'kite': return dx===1 && Math.abs(dy)===1
        case 'crane': return q===courier
        default: return false
      }
    })
    if (targets.length) {
      const n=p.card==='quail'?1:2
      for (const q of targets) { fx.change(q,-n,'hit',p); fx.mark(q) }
      fx.notes.push(cards[p.card].name+' −'+n+' at '+targets.map(coordinate).join(', '))
    }
  }
  for (const side of sequence) applyCombos(field,side,bonuses[side],turn,fx)
  // Resolve combinations independent of the order the player tapped the cards.
  for (const p of fresh.filter(p=>p.card==='gecko')) {
    for (const q of field.pieces.filter(q=>q.side!==p.side && (q.status==='poison' || q.frozen))) {
      fx.change(q,-2,'hit',p)
      fx.mark(q)
      fx.notes.push('Gecko −2 at '+coordinate(q))
    }
  }
  defeated(field,fx)
  return fx
}

export function fire(field: Field, turn: number, first: Side) {
  const fx=effects()
  const buildings=field.pieces.filter(p=>isBuilding(p.card)).sort((a,b)=>Number(b.side===first)-Number(a.side===first))
  for (const p of buildings) {
    if (p.card==='lodge' && spawn(field,p,p.lane,p.row+direction(p.side),'frog',turn)) {
      fx.notes.push('Lodge sends a Frog')
    }
    if (p.card==='shrine') {
      const friend=field.pieces.filter(q=>q.side===p.side && q.row===p.row && !isBuilding(q.card)).sort(weakest)[0]
      if (friend) { fx.change(friend,1,'heal',p); fx.mark(friend); fx.notes.push('Shrine +1 at '+coordinate(friend)) }
    }
    if (p.card!=='tower' && p.card!=='mortar') continue
    const dist = (q: Piece) => Math.abs(q.row-p.row)
    const priority = (q: Piece) => 20*dist(q)+5*across(p,q)+q.lane
    const enemies=field.pieces.filter(q=>q.side!==p.side)
    const tower=p.card==='tower'
    const target=tower
      ? enemies.filter(q=>!isBuilding(q.card) && dist(q)<=1 && across(p,q)<=1)
        .sort((a,b)=>priority(a)-priority(b))[0]
      : enemies.filter(q=>q.row===p.row+2*direction(p.side)).sort((a,b)=>b.power-a.power || a.lane-b.lane)[0]
    if (target) {
      fx.change(target,tower?-1:-2,'hit',p)
      fx.mark(target)
      fx.notes.push((tower?'Tower −1':'Mortar −2')+' at '+coordinate(target))
    }
  }
  defeated(field,fx)
  return fx
}
