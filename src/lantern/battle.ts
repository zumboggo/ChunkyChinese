import {
  cards, coordinate, deployment, direction, gateHealth, home, isBuilding, isSpell, lanes, legal,
  opener, other, result, rivals, roster, sameTile, starter, type Battle, type Card, type Field,
  type Frame, type Move, type Piece, type Rival, type Side,
} from './field'
import { arrivals, cast, defeated, effects, fire, type Effects } from './effects'
import { combos } from './factions'
export * from './field'

// A courier looks again before each step. A clash always ends its own move.
export function targetFor(p: Piece, pieces: Piece[]) {
  // At the far edge the gate is the forward target, even on a runner's later steps.
  if (p.row===home(other(p.side))) return undefined
  const enemies=pieces.filter(q=>q.side!==p.side)
  return enemies.find(q=>q.lane===p.lane && q.row===p.row+direction(p.side)) ??
    enemies.filter(q=>q.row===p.row && Math.abs(q.lane-p.lane)===1)
      .sort((a,b)=>a.power-b.power || a.lane-b.lane)[0]
}

function advancePiece(p: Piece, lane: number, row: number, fx: Effects) {
  const from={id:p.id,row:p.row,lane:p.lane}
  const crossing=(p.row<2)!==(row<2)
  if (crossing) {
    p.power+=2
    fx.notes.push(lanes[lane]+' crosses +2')
  }
  p.lane=lane
  p.row=row
  fx.cue('step',p,crossing?2:0,from)
}

function march(field: Field,p: Piece,fx: Effects) {
  const steps=cards[p.card].speed+Number(!!p.swift)
  for (let step=0;step<steps;step++) {
    const target=targetFor(p,field.pieces)
    if (target) {
      const flank=target.row===p.row
      const start=coordinate(p), end=coordinate(target)
      const defending=target.power
      if (p.card==='boar' && isBuilding(target.card)) target.power=Math.max(0,target.power-3)
      const damage=Math.min(p.power,target.power)
      p.power-=damage
      target.power-=damage
      fx.cue('strike',target,target.power-defending,p)
      if (damage) fx.cue('hit',p,-damage)
      fx.mark(target)
      fx.notes.push((flank?'Flank ':'Clash ')+start+' → '+end)
      // A destroyed Beetle bursts before the victor occupies its square.
      defeated(field,fx)
      if (p.power>0) advancePiece(p,target.lane,target.row,fx)
      return
    }
    const row=p.row+direction(p.side)
    if (field.pieces.some(q=>q.row===row && q.lane===p.lane)) return
    if (row<0 || row>3) {
      const gate=other(p.side)
      const loss=Math.min(p.power,field[gate])
      const name=gate==='you'?'Your gate':'Rival gate'
      fx.notes.push(name+(loss?' −'+loss:' already down'))
      fx.cue('gate',p,loss ? -loss : 0)
      field[gate]-=loss
      field.pieces=field.pieces.filter(q=>q!==p)
      return
    }
    advancePiece(p,p.lane,row,fx)
  }
}

export function resolve(b: Battle, moves: Move[], levels: Card[]): Frame[] {
  const field: Field = {you:b.you,rival:b.rival,pieces:b.pieces.map(p=>({...p}))}
  const frames: Frame[]=[]
  const snap=(label: string,fx?: Effects,moving?: Side)=>{
    frames.push({...field,pieces:field.pieces.map(p=>({...p})),label,
      ...(fx?.cues.length?{cues:fx.cues}:{}),
      ...(fx?.hits.length?{hits:fx.hits}:{}),...(moving?{moving}:{})})
  }
  const first=b.first??'you'
  const orders={you:moves,rival:b.intent}
  const sequence: Side[]=[first,other(first)]
  const incoming=sequence.flatMap(side=>orders[side].filter(m=>!isSpell(m.card)).map(m=>deployment(b,m,side,levels)))
  field.pieces.push(...incoming)
  snap('Deploy')
  const record=(fx: Effects)=>{ if (fx.notes.length) snap(fx.notes.join(' · '),fx) }
  record(cast(field,b,moves,levels))
  const bonuses={you:combos(b,moves,'you'),rival:combos(b,b.intent,'rival')}
  record(arrivals(field,incoming,b.turn,bonuses,sequence))
  record(fire(field,b.turn,first))

  // Snapshot each army's rows before it moves. A runner or a flank capture
  // must never grant a second activation when we reach the next square.
  for (const side of sequence) {
    const army=field.pieces.filter(p=>p.side===side && !isBuilding(p.card) && !p.frozen)
    for (let row=home(other(side));row>=0 && row<4;row-=direction(side)) {
      const line=army.filter(p=>p.row===row).sort((a,b)=>a.lane-b.lane)
      if (!line.length) continue
      const fx=effects()
      for (const p of line) if (field.pieces.includes(p)) march(field,p,fx)
      snap([(side==='you'?'You':'Rival')+' · Row '+(row+1),...fx.notes].join(' · '),fx,side)
    }
  }
  if (frames.length===1) snap('Hold position')
  // Frozen couriers defend normally and thaw for the next round.
  for (const p of frames.at(-1)!.pieces) {
    delete p.frozen
    delete p.swift
  }
  return frames
}

// Commit the rival's orders, one purchase at a time, before seeing yours.
export function choose(b: Battle, random = Math.random) {
  const intent: Move[] = []
  while (intent.length < 4) {
    const moves = legal(b,'rival',intent)
    if (!moves.length) break
    if (random() < (b.rivalId==='crown'?0.04:0.2)) {
      intent.push(moves[Math.floor(random()*moves.length)])
      continue
    }
    let best = moves[0], high = -Infinity
    for (const m of moves) {
      const board = resolve({ ...b, intent: [...intent, m] }, [], []).at(-1)!
      let score = board.rival - board.you + random() * 0.65
      if (!board.rival) score -= 15
      if (!board.you) score += 15
      for (const p of board.pieces) {
        const speed = cards[p.card].speed
        const distance = 4 - Math.abs(home(p.side) - p.row)
        const weight = speed ? 1 - 0.18 * Math.ceil(distance / speed) : 0.62
        score += (p.side === 'you' ? -1 : 1) * weight * p.power
      }
      if (score > high) { high = score; best = m }
    }
    intent.push(best)
  }
  return intent
}

export function validTeam(team: Card[]) {
  return team.length===8 && new Set(team).size===8 && team.every(c=>roster.includes(c)) &&
    team.filter(opener).length>=2
}

export function shuffle(pool: Card[], random: () => number) {
  if (!validTeam(pool)) throw new Error('Use eight different cards with at least two non-spells costing 1 or 2.')
  const deck = [...pool]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  // Guarantee two affordable choices on the first turn.
  const cheap = deck.filter(opener).slice(0,2)
  const rest = deck.filter(c => !cheap.includes(c))
  return [cheap[0],rest[0],cheap[1],...rest.slice(1)]
}

export function deal(random = Math.random, team = starter, rivalId: Rival = 'wharf', first: Side = 'you'): Battle {
  const b: Battle = { turn: 1, first, deck: shuffle(team,random), enemyDeck: shuffle(rivals[rivalId].team,random), rivalId,
    you: gateHealth, rival: gateHealth, pieces: [], intent: [] }
  return { ...b, intent: choose(b,random) }
}

export function discard(b: Battle, out: Card, orders: Move[]): Battle {
  const index = b.deck.indexOf(out)
  if (result(b) || b.discarded || index<0 || index>=4 || orders.some(m=>m.card===out)) {
    throw new Error('Discard one unplaced card per turn.')
  }
  const deck = [...b.deck]
  const [into] = deck.splice(4,1)
  deck[index] = into
  deck.push(out)
  return { ...b, deck, discarded:{out,into} }
}

const rotate = (deck: Card[], moves: Move[]) => [
  ...deck.filter(c => !moves.some(m => m.card === c)), ...moves.map(m => m.card),
]

export function takeTurn(b: Battle, orders: Move[], levels: Card[], random = Math.random) {
  const staged: Move[] = []
  if (result(b) || (!orders.length && legal(b,'you').length)) throw new Error('Place an affordable card first.')
  for (const order of orders) {
    if (!legal(b,'you',staged).some(m => m.card === order.card && sameTile(m,order))) {
      throw new Error('Choose an affordable card and a free highlighted space.')
    }
    staged.push(order)
  }
  const frames = resolve(b, staged, levels)
  const { pieces, you, rival } = frames.at(-1)!
  const next: Battle = { turn: b.turn + 1, first: b.first, you, rival, pieces, intent: [], rivalId:b.rivalId,
    deck: rotate(b.deck, staged), enemyDeck: rotate(b.enemyDeck, b.intent) }
  if (!result(next)) next.intent = choose(next,random)
  return { next, frames }
}
