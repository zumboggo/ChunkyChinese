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
  wall: { name: 'Bamboo Wall', cost: 3, power: 6, speed: 0, skill: 'Stays in place and absorbs hits in its lane.', upgrade: 'Start with 7 health.' },
  tea: { name: 'Tea House', cost: 3, power: 2, speed: 0, skill: '+1 HP for new couriers in neighboring lanes from next turn.', upgrade: 'Start with 3 health.' },
  monkey: { name: 'Golden Monkey', cost: 2, power: 1, speed: 2, skill: '+2 beside a friendly building in a neighboring lane.', upgrade: '+3 beside a friendly building in a neighboring lane.' },
  boar: { name: 'Iron Boar', cost: 4, power: 3, speed: 1, skill: 'Hits a building for 3 before trading damage.', upgrade: 'Start with 4 health.' },
  crane: { name: 'Kite Crane', cost: 4, power: 2, speed: 1, skill: 'On arrival, hits the nearest enemy courier in its lane for 2.', upgrade: 'Start with 3 health.' },
  otter: { name: 'River Otter', cost: 3, power: 2, speed: 2, skill: 'Pulls one of your second-row couriers one space toward its lane before marching.', upgrade: 'Start with 3 health.' },
  mantis: { name: 'Twin Mantis', cost: 3, power: 2, speed: 1, skill: 'On arrival, hit both adjacent enemies to the left and right for 2.', upgrade: 'Start with 3 health.' },
  badger: { name: 'Dusk Badger', cost: 4, power: 3, speed: 1, skill: 'Sweep the three squares directly and diagonally ahead for 2 on arrival.', upgrade: 'Start with 4 health.' },
  bolt: { name: 'Inkbolt', cost: 3, power: 3, speed: 0, skill: 'Strike one enemy courier or building anywhere.', upgrade: 'Deal 4 damage.' },
  quail: { name: 'Needle Quail', cost: 2, power: 1, speed: 1, skill: 'Pierce every enemy ahead in this lane for 1 on arrival.', upgrade: 'Start with 2 health.' },
  ram: { name: 'Thunder Ram', cost: 4, power: 3, speed: 2, skill: 'On arrival, strike the next two squares straight ahead for 2.', upgrade: 'Start with 4 health.' },
  viper: { name: 'Reed Viper', cost: 2, power: 2, speed: 1, skill: 'Poison the nearest enemy courier ahead in this lane. It loses 1 HP each round starting next round.', upgrade: 'Start with 3 health.' },
  owl: { name: 'Rime Owl', cost: 3, power: 2, speed: 1, skill: 'Freeze the nearest enemy courier ahead in this lane for this round.', upgrade: 'Start with 3 health.' },
  deer: { name: 'Plum Deer', cost: 3, power: 2, speed: 1, skill: 'Give bordering friendly couriers growth on arrival. They gain 1 HP each round starting next round.', upgrade: 'Start with 3 health.' },
  beetle: { name: 'Cinder Beetle', cost: 3, power: 2, speed: 1, skill: 'When defeated, explode for 2 damage to every bordering enemy.', upgrade: 'Start with 3 health.' },
  gecko: { name: 'Mist Gecko', cost: 2, power: 1, speed: 2, skill: 'On arrival, deal 2 to every poisoned or frozen enemy after other effects.', upgrade: 'Start with 2 health.' },
  carp: { name: 'Pearl Carp', cost: 2, power: 1, speed: 1, skill: 'On arrival, spawn a 1 HP Carp beside you. Tries left, then right.', upgrade: 'Start with 2 health.' },
  wolf: { name: 'Dune Wolf', cost: 3, power: 2, speed: 2, skill: 'Gain 1 HP per bordering ally on arrival, including buildings.', upgrade: 'Start with 3 health.' },
  yak: { name: 'Bell Yak', cost: 5, power: 5, speed: 1, skill: 'Push the enemy courier directly ahead back one space on arrival. If blocked, hit it for 2.', upgrade: 'Start with 6 health.' },
  kite: { name: 'Spiral Kite', cost: 5, power: 3, speed: 2, skill: 'Hit all four diagonally adjacent enemies for 2 on arrival.', upgrade: 'Start with 4 health.' },
  monk: { name: 'Lotus Monk', cost: 3, power: 2, speed: 1, skill: 'On arrival, cure poison and give 2 HP to your weakest other courier.', upgrade: 'Start with 3 health.' },
  mortar: { name: 'Flint Mortar', cost: 4, power: 3, speed: 0, skill: 'Each round hit the strongest enemy exactly two rows ahead, in any lane, for 2.', upgrade: 'Start with 4 health.' },
  shrine: { name: 'Dawn Shrine', cost: 3, power: 3, speed: 0, skill: 'Each round give your weakest courier in this row 1 HP.', upgrade: 'Start with 4 health.' },
  lodge: { name: 'Reed Lodge', cost: 4, power: 3, speed: 0, skill: 'Each round send a 1 HP Frog into the empty square ahead, except on the enemy home row.', upgrade: 'Start with 4 health.' },
  flurry: { name: 'Snow Flurry', cost: 2, power: 1, speed: 0, skill: 'Damage one enemy courier and freeze it for this round.', upgrade: 'Deal 2 damage and freeze.' },
  spring: { name: 'Jade Spring', cost: 2, power: 2, speed: 0, skill: 'Give a friendly courier HP and growth. Growth replaces poison and adds 1 HP each future round.', upgrade: 'Give 3 HP and growth.' },
} as const
export type Card = keyof typeof cards
export const roster = Object.keys(cards) as Card[]
export const starter: Card[] = ['panda','frog','tower','hare','moth','ox','heron','lynx']
export const gifts: Card[] = ['mantis','badger','bolt']
export const recruits = roster.filter(c=>!starter.includes(c) && c!=='fox' && c!=='bear' && !gifts.includes(c))
export const isSpell = (card: Card) => card==='bolt' || card==='flurry' || card==='spring'
export const isBuilding = (card: Card) => cards[card].speed===0 && !isSpell(card)
export const opener = (c: Card) => !isSpell(c) && cards[c].cost<=2
export const cardLabel = (c: Card) => isSpell(c) ? 'Spell' : isBuilding(c) ? 'Building' : 'Courier'
export const rivals = {
  wharf: { name: 'Tea Wharf', wins: 0, style: 'Balanced starter deck', team: starter, training: 0 },
  market: { name: 'Firefly Market', wins: 1, style: 'Fast runners · Level II', team: ['monkey','tea','hare','otter','frog','fox','panda','crane'], training: 1 },
  summit: { name: 'Goose Summit', wins: 3, style: 'Fortifications · Level III', team: ['wall','tower','bear','boar','panda','lynx','monkey','crane'], training: 2 },
  reeds: { name: 'Reed Delta', wins: 4, style: 'Carp and Frog swarms', team: ['carp','lodge','deer','wolf','quail','frog','mantis','badger'], training: 2 },
  garden: { name: 'Thorn Garden', wins: 5, style: 'Poison and finishing blows', team: ['viper','gecko','owl','flurry','quail','fox','beetle','ram'], training: 2 },
  kiln: { name: 'Crimson Kiln', wins: 6, style: 'Explosions and artillery', team: ['beetle','mortar','bolt','quail','viper','badger','ram','carp'], training: 2 },
  orchard: { name: 'Jade Orchard', wins: 7, style: 'Growth and reinforcements', team: ['shrine','monk','deer','spring','carp','wolf','frog','yak'], training: 3 },
  crown: { name: 'Sky Citadel', wins: 8, style: 'Sweeps, frost and charges', team: ['mantis','badger','carp','owl','gecko','viper','wolf','ram'], training: 3 },
} satisfies Record<string,{ name:string; wins:number; style:string; team:Card[]; training:number }>
export type Rival = keyof typeof rivals
export const trail = Object.keys(rivals) as Rival[]
export const lanes = ['A', 'B', 'C', 'D', 'E']
export const maxTurns = 8
export const gateHealth = 14
export const upgradePrices = [12,36,96] as const
// A purchase adds one entry. Existing level II saves already have one.
export const training = (card: Card, levels: Card[]) => levels.filter(c=>c===card).length
export const ranks = ['I','II','III','IV']
export const rank = (card: Card, levels: Card[]) => ranks[training(card,levels)]
export const nextPrice = (card: Card, levels: Card[]): number | undefined => upgradePrices[training(card,levels)]
export type Side = 'you' | 'rival'
export type Tile = { lane: number; row: number }
export type Move = Tile & { card: Card }
export type Piece = Move & { side: Side; power: number; id: string; status?: 'poison' | 'growth'; frozen?: boolean; swift?: boolean }
export type Field = { pieces: Piece[]; you: number; rival: number }
export interface Battle extends Field {
  turn: number
  deck: Card[]
  enemyDeck: Card[]
  intent: Move[]
  rivalId?: Rival
  first?: Side
  discarded?: { out: Card; into: Card }
}
export const opponent = (b: Battle) => rivals[b.rivalId ?? 'wharf']
export const rivalLevels = (b: Battle): Card[] => Array.from({length:opponent(b).training},()=>b.enemyDeck).flat()
// Transient effects belong to a replay frame only. Capture the coordinates
// when an action happens, before the attacker advances or the victim vanishes.
export type Point = Tile & { id:string }
export type CueKind = 'step' | 'strike' | 'hit' | 'burst' | 'gate' | 'heal' |
  'frost' | 'poison' | 'growth' | 'gear' | 'wind'
export type Cue = { kind:CueKind; at:Point; amount:number; from?:Point }
export type Frame = Field & { label: string; hits?: Tile[]; moving?: Side; cues?: Cue[] }
export const home = (side: Side) => side === 'you' ? 0 : 3
export const lit = (turn: number) => (turn - 1) % lanes.length
export const direction = (s: Side) => s==='you'?1:-1
export const other = (s: Side) => s === 'you' ? 'rival' : 'you'
export const supply = (turn: number) => Math.min(7, turn + 1)
export const remaining = (turn: number, moves: Move[]) =>
  supply(turn) - moves.reduce((sum,m) => sum + cards[m.card].cost, 0)
export const sameTile = (a: Tile, b: Tile) => a.lane === b.lane && a.row === b.row
export const coordinate = (tile: Tile) => lanes[tile.lane] + (tile.row + 1)
const skillUpgrade = (card: Card) => ['frog','panda','heron','moth','hare','fox','monkey'].includes(card)
export const baseHealth = (card: Card, levels: Card[]) =>
  cards[card].power + Math.max(0,training(card,levels) - Number(skillUpgrade(card)))
export const skill = (card: Card, levels: Card[]) => levels.includes(card) && skillUpgrade(card)
  ? cards[card].upgrade : cards[card].skill
export const nextBenefit = (card: Card, levels: Card[]) => !levels.includes(card) ? cards[card].upgrade :
  isSpell(card) ? (card==='spring'?'Grant ':'Deal ')+(baseHealth(card,levels)+1)+(card==='spring'?' HP and growth.':' damage.') :
  'Start with '+(baseHealth(card,levels)+1)+' health.'
export const stats = (c: Card, levels: Card[]) => cards[c].cost+' Supply · '+(isSpell(c)
  ? 'Spell · '+baseHealth(c,levels)+(c==='spring'?' HP boost':' damage')
  : baseHealth(c,levels)+' HP · '+(isBuilding(c)?'Fixed':'Move '+cards[c].speed))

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
  return hand.flatMap<Move>(card => {
    if (cards[card].cost > left || staged.some(m => m.card === card)) return []
    // Spells target a piece already on the field, never a pending deployment.
    if (isSpell(card)) return b.pieces.filter(p=>
      p.side===(card==='spring'?side:other(side)) && (card==='bolt' || !isBuilding(p.card)) &&
      !staged.some(m=>sameTile(m,p))).map(({lane,row})=>({card,lane,row}))
    if (isBuilding(card) && b.pieces.some(p => p.card === card && p.side === side)) return []
    return free.map(tile => ({card,...tile}))
  })
}

export function deployment(b: Battle, move: Move, side: Side, levels: Card[]): Piece {
  const { card, lane, row } = move
  if (isSpell(card)) throw new Error("Spells do not occupy the board.")
  const trained = side === 'you' ? levels : rivalLevels(b)
  const up = Number(trained.includes(card))
  const light = lit(b.turn) === lane
  const ahead = (owner: Side) => b.pieces.some(p => p.side === owner && p.lane === lane &&
    !isBuilding(p.card) && (side === 'you' ? p.row > row : p.row < row))
  const neighbors = b.pieces.filter(p=>p.side===side && isBuilding(p.card) && Math.abs(p.lane-lane)===1)
  const tea = neighbors.some(p=>p.card==='tea')
  const bonus: Partial<Record<Card, number>> = {
    panda: ahead(other(side)) ? 2 + up : 0,
    heron: ahead(side) ? 2 + up : 0,
    moth: light ? 1 + up : 0,
    fox: lane === 2 ? 1 + up : 0,
    frog: b[side] < b[other(side)] ? 2 + up : 0,
    hare: lane === 0 || lane === 4 ? 1 + up : 0,
    monkey: neighbors.length ? 2 + up : 0,
  }
  return { card, lane, row, id: side + b.turn + '-' + card, side,
    power: baseHealth(card,trained) + (bonus[card] ?? 0) + (isBuilding(card) ? 0 : Number(light) + Number(tea)) }
}
