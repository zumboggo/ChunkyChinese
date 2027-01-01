import { home, isBuilding, lanes, other, coordinate, type Card, type Field, type Move, type Piece, type Side } from './field'

// Every card has exactly one badge. No faction restricts deck construction.
export const factionOf = {
  panda:'neutral', ox:'neutral', wall:'neutral', badger:'neutral', yak:'neutral', monk:'neutral', bolt:'neutral', spring:'neutral',
  owl:'frost', flurry:'frost', lynx:'frost', crane:'frost', heron:'frost', quail:'frost', bear:'frost',
  viper:'reed', gecko:'reed', carp:'reed', frog:'reed', lodge:'reed', beetle:'reed', deer:'reed',
  tower:'gear', tea:'gear', mortar:'gear', shrine:'gear', ram:'gear', mantis:'gear', boar:'gear',
  hare:'wind', fox:'wind', moth:'wind', otter:'wind', kite:'wind', wolf:'wind', monkey:'wind',
} as const satisfies Record<Card,string>
export type Faction = typeof factionOf[Card]
export const factions = {
  frost: { name:'Frostpeak', effect:'Freeze the unfrozen enemy courier closest to your gate for this round.' },
  reed: { name:'Reedkin', effect:'Poison the closest enemy courier. If already poisoned, hatch a 1 HP Frog beside a Reedkin instead.' },
  gear: { name:'Clockwork', effect:'All friendly Clockwork couriers and buildings gain 1 HP.' },
  wind: { name:'Windborne', effect:'All your Windborne couriers move one extra step this round. A clash still stops them.' },
  neutral: { name:'Neutral', effect:'Fits any deck. Uses its own skill without triggering a faction bonus.' },
} as const
export const factionIds = Object.keys(factions) as Faction[]
export const factionRule = 'Play a card alongside a different friendly card of its faction, already on the board or played this round. Each faction can trigger once per round.'
export function partners(card:Card,team:Card[]) {
  const id=factionOf[card]
  return id==='neutral'?[]:team.filter(c=>c!==card && factionOf[c]===id)
}
export function linked(card:Card,field:Field,orders:Move[],side:Side) {
  return partners(card,[...field.pieces.filter(p=>p.side===side).map(p=>p.card),...orders.map(m=>m.card)]).length>0
}

// Determine eligibility once at deployment. Spells count, but generated copies
// can't activate another bonus and a single persistent pair never auto-repeats.
export function combos(field:Field,orders:Move[],side:Side) {
  return new Set(orders.filter(m=>linked(m.card,field,orders,side)).map(m=>factionOf[m.card]))
}

type Log = Pick<import('./effects').Effects,'notes'|'mark'|'cue'|'change'>
export function applyCombos(field:Field,side:Side,active:Set<Faction>,turn:number,fx:Log) {
  if (!active.size) return
  const tag=side==='you'?'Your ':'Rival '
  const allies=field.pieces.filter(p=>p.side===side && p.power>0)
  const near=(a:Piece,b:Piece)=>Math.abs(a.row-home(side))-Math.abs(b.row-home(side)) || a.lane-b.lane
  const foes=field.pieces.filter(p=>p.side!==side && p.power>0 && !isBuilding(p.card)).sort(near)
  if (active.has('frost')) {
    const q=foes.find(p=>!p.frozen)
    if (q) {
      q.frozen=true
      fx.cue('frost',q)
      fx.mark(q)
      fx.notes.push(tag+'Frostpeak freezes '+coordinate(q))
    }
  }
  if (active.has('reed') && foes.length) {
    const q=foes[0]
    if (q.status!=='poison') {
      q.status='poison'
      fx.cue('poison',q)
      fx.mark(q)
      fx.notes.push(tag+'Reedkin poison '+coordinate(q))
    } else {
      // Search the front line first. Never spawn on the enemy home row.
      const reeds=allies.filter(p=>factionOf[p.card]==='reed' && p.row!==home(other(side)))
        .sort((a,b)=>Math.abs(b.row-home(side))-Math.abs(a.row-home(side)) || a.lane-b.lane)
      for (const p of reeds) {
        const lane=[p.lane-1,p.lane+1].find(x=>x>=0 && x<lanes.length &&
          !field.pieces.some(t=>t.row===p.row && t.lane===x))
        if (lane===undefined) continue
        const frog:Piece={card:'frog',power:1,side,id:side+'-hatch-'+turn,row:p.row,lane}
        field.pieces.push(frog)
        fx.mark(frog)
        fx.notes.push(tag+'Reedkin hatch a Frog at '+coordinate(frog))
        break
      }
    }
  }
  for (const id of ['gear','wind'] as const) {
    if (!active.has(id)) continue
    const group=allies.filter(p=>factionOf[p.card]===id)
    for (const p of group) {
      if (id==='gear') fx.change(p,1,'gear')
      else { p.swift=true; fx.cue('wind',p) }
      fx.mark(p)
    }
    if (group.length) fx.notes.push(tag+factions[id].name+(id==='gear'?' +1 HP':' +1 move'))
  }
}
