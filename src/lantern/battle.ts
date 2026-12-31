export const cards = {
  frog: { name: 'Drum Frog', cost: 1, power: 1, speed: 1, skill: '+2 when your gate has less health.', upgrade: '+3 when behind.' },
  panda: { name: 'Red Panda', cost: 2, power: 2, speed: 1, skill: '+2 if a foe is ahead in this lane.', upgrade: '+3 if a foe is ahead in this lane.' },
  heron: { name: 'River Heron', cost: 2, power: 2, speed: 1, skill: '+2 behind a friendly courier.', upgrade: '+3 behind a friendly courier.' },
  tower: { name: 'Watchtower', cost: 2, power: 3, speed: 0, skill: 'Hits one adjacent enemy courier for 1 before movement.', upgrade: 'Start with 4 health.' },
  hare: { name: 'Cloud Hare', cost: 3, power: 2, speed: 2, skill: '+1 on the edges, A or E.', upgrade: '+2 on either edge.' },
  fox: { name: 'Market Fox', cost: 3, power: 2, speed: 2, skill: '+1 in the middle lane, C.', upgrade: '+2 in lane C.' },
  moth: { name: 'Lantern Moth', cost: 4, power: 2, speed: 2, skill: 'An extra +1 in the lit lane.', upgrade: 'An extra +2 in the lit lane.' },
  ox: { name: 'Stone Ox', cost: 4, power: 5, speed: 1, skill: 'A strong blocker in any lane.', upgrade: 'Start with 6 health.' },
  bear: { name: 'Mountain Bear', cost: 5, power: 7, speed: 1, skill: 'Heavy guard, even on an empty lane.', upgrade: 'Start with 8 health.' },
  lynx: { name: 'Snow Lynx', cost: 6, power: 5, speed: 2, skill: 'A two-step charge with a heavy hit.', upgrade: 'Start with 6 health.' },
} as const
export type Card = keyof typeof cards
export const roster = Object.keys(cards) as Card[]
export const starter: Card[] = ['panda','frog','tower','hare','moth','ox','heron','lynx']
export const lanes = ['A', 'B', 'C', 'D', 'E']
export const maxTurns = 8
export const gateHealth = 14
export const upgradeCost = 12
export type Side = 'you' | 'rival'
export type Tile = { lane: number; row: number }
export type Move = Tile & { card: Card }
export type Piece = Move & { side: Side; power: number; id: string }
export type Field = { pieces: Piece[]; you: number; rival: number }
export interface Battle extends Field {
  turn: number
  deck: Card[]
  enemyDeck: Card[]
  intent: Move[]
}
export type Frame = Field & { label: string }
export const home = (side: Side) => side === 'you' ? 0 : 3
export const lit = (turn: number) => (turn - 1) % lanes.length
const other = (s: Side) => s === 'you' ? 'rival' : 'you'
export const supply = (turn: number) => Math.min(7, turn + 1)
export const remaining = (turn: number, moves: Move[]) =>
  supply(turn) - moves.reduce((sum,m) => sum + cards[m.card].cost, 0)
export const sameTile = (a: Tile, b: Tile) => a.lane === b.lane && a.row === b.row
export const coordinate = (tile: Tile) => lanes[tile.lane] + (tile.row + 1)
export const baseHealth = (card: Card, levels: Card[]) => cards[card].power +
  Number(levels.includes(card) && ['ox','tower','bear','lynx'].includes(card))
export const skill = (card: Card, levels: Card[]) => levels.includes(card) && baseHealth(card,levels) === cards[card].power
  ? cards[card].upgrade : cards[card].skill

export function result(b: Battle) {
  if (b.turn <= maxTurns && b.you && b.rival) return null
  return b.you === b.rival ? 'Draw' : b.you > b.rival ? 'Victory' : 'Defeat'
}

// A surviving piece opens its whole rank. Never include the enemy home rank.
// Planned deployments cannot extend the line until the march resolves.
export function front(b: Battle, side: Side) {
  const base = home(side)
  const reach = Math.min(2, Math.max(0, ...b.pieces.filter(p => p.side === side).map(p => Math.abs(p.row - base))))
  return side === 'you' ? reach : base - reach
}

export function legal(b: Battle, side: Side, staged: Move[] = []): Move[] {
  if (result(b)) return []
  const hand = (side === 'you' ? b.deck : b.enemyDeck).slice(0,4)
  const held = [...b.pieces, ...staged, ...(side === 'you' ? b.intent : [])]
  const left = remaining(b.turn, staged)
  const line = front(b,side)
  const free: Tile[] = []
  for (let row = Math.min(home(side),line); row <= Math.max(home(side),line); row++) {
    for (let lane = 0; lane < lanes.length; lane++) {
      if (!held.some(p => p.row === row && p.lane === lane)) free.push({row,lane})
    }
  }
  return hand.flatMap(card => {
    if (cards[card].cost > left || staged.some(m => m.card === card)) return []
    if (card === 'tower' && b.pieces.some(p => p.card === card && p.side === side)) return []
    return free.map(tile => ({card,...tile}))
  })
}

export function deployment(b: Battle, move: Move, side: Side, levels: Card[]): Piece {
  const { card, lane, row } = move
  const trained = side === 'you' ? levels : []
  const up = Number(trained.includes(card))
  const light = lit(b.turn) === lane
  const ahead = (owner: Side) => b.pieces.some(p => p.side === owner && p.lane === lane &&
    p.card !== 'tower' && (side === 'you' ? p.row > row : p.row < row))
  const bonus: Record<Card, number> = {
    panda: ahead(other(side)) ? 2 + up : 0,
    heron: ahead(side) ? 2 + up : 0,
    moth: light ? 1 + up : 0,
    fox: lane === 2 ? 1 + up : 0,
    frog: b[side] < b[other(side)] ? 2 + up : 0,
    hare: lane === 0 || lane === 4 ? 1 + up : 0,
    tower: 0, ox: 0, bear: 0, lynx: 0,
  }
  return { card, lane, row, id: side + b.turn + '-' + card, side,
    power: baseHealth(card,trained) + bonus[card] + Number(light && card !== 'tower') }
}

function fire(field: Field) {
  const shots: string[] = []
  for (const t of field.pieces.filter(p => p.card === 'tower')) {
    const distance = (p: Piece) => Math.abs(p.row - t.row)
    const priority = (p: Piece) => 20 * distance(p) + 5 * Math.abs(t.lane - p.lane) + p.lane
    const target = field.pieces.filter(p => p.side !== t.side && p.card !== 'tower' &&
      distance(p) <= 1 && Math.abs(t.lane - p.lane) <= 1).sort((a,b) => priority(a) - priority(b))[0]
    if (target) {
      target.power--
      shots.push(cards[target.card].name + ' −1')
    }
  }
  field.pieces = field.pieces.filter(p => p.power > 0)
  return shots
}

function march(field: Field, step: number, stopped: Set<string>) {
  const notes: string[] = []
  const orders = field.pieces.map(p => {
    const row = p.row + (p.side === 'you' ? 1 : -1)
    if (field.pieces.some(q => q.side === p.side && q.lane === p.lane && q.row === row)) stopped.add(p.id)
    return { p, to: stopped.has(p.id) || cards[p.card].speed < step ? p.row : row }
  })
  // Meeting on one tile and exchanging adjacent tiles are both clashes.
  for (const a of orders) {
    if (a.p.side !== 'you') continue
    const b = orders.find(b => b.p.side === 'rival' && b.p.lane === a.p.lane &&
      a.p.row < b.p.row && a.to >= b.to)
    if (!b) continue
    const damage = Math.min(a.p.power, b.p.power)
    a.p.power -= damage
    b.p.power -= damage
    stopped.add(a.p.id)
    stopped.add(b.p.id)
    notes.push('Clash in ' + lanes[a.p.lane])
  }
  for (const { p, to } of orders) {
    if (!p.power) continue
    if (to < 0 || to > 3) {
      const gate = other(p.side)
      notes.push((gate === 'you' ? 'Your' : 'Rival') + ' gate −' + p.power)
      field[gate] = Math.max(0, field[gate] - p.power)
      p.power = 0
    } else {
      if ((p.row < 2) !== (to < 2)) {
        p.power += 2
        notes.push(lanes[p.lane] + ' crosses +2')
      }
      p.row = to
    }
  }
  field.pieces = field.pieces.filter(p => p.power > 0)
  return notes
}


export function resolve(b: Battle, moves: Move[], levels: Card[]): Frame[] {
  const field: Field = { you: b.you, rival: b.rival, pieces: b.pieces.map(p => ({ ...p })) }
  const frame = (label: string) => ({ ...field, pieces: field.pieces.map(p => ({ ...p })), label })
  for (const m of moves) field.pieces.push(deployment(b,m,'you',levels))
  for (const m of b.intent) field.pieces.push(deployment(b,m,'rival',[]))
  const frames = [frame('Deploy')]
  const shots = fire(field)
  if (shots.length) frames.push(frame('Tower · ' + shots.join(' · ')))
  const stopped = new Set<string>()
  for (const step of [1, 2]) {
    if (step === 2 && !field.pieces.some(p => cards[p.card].speed === 2 && !stopped.has(p.id))) break
    const notes = march(field,step,stopped)
    frames.push(frame(notes.join(' · ') || (step === 1 ? 'March' : 'Second step')))
  }
  return frames
}

// Commit the rival's orders, one purchase at a time, before seeing yours.
export function choose(b: Battle, random = Math.random) {
  const intent: Move[] = []
  while (intent.length < 4) {
    const moves = legal(b,'rival',intent)
    if (!moves.length) break
    if (random() < 0.2) {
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

function shuffle(pool: Card[], random: () => number) {
  const deck = [...pool]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  // Any eight of the ten cards include at least two affordable openers.
  const cheap = deck.filter(c => cards[c].cost <= supply(1)).slice(0,2)
  const rest = deck.filter(c => !cheap.includes(c))
  return [cheap[0],rest[0],cheap[1],...rest.slice(1)]
}

export function deal(random = Math.random, team = starter): Battle {
  const b: Battle = { turn: 1, deck: shuffle(team,random), enemyDeck: shuffle(starter,random),
    you: gateHealth, rival: gateHealth, pieces: [], intent: [] }
  return { ...b, intent: choose(b,random) }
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
  const next: Battle = { turn: b.turn + 1, you, rival, pieces, intent: [],
    deck: rotate(b.deck, staged), enemyDeck: rotate(b.enemyDeck, b.intent) }
  if (!result(next)) next.intent = choose(next,random)
  return { next, frames }
}
