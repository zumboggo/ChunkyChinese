import {
  cards, deal, discard, nextPrice, recruits, result, rivals, roster, supply, takeTurn, training,
  upgradePrices, validTeam, type Battle, type Card, type Frame, type Move, type Rival,
} from './battle'
import type { Daily } from './reviews'

export interface Save {
  version: number
  spent: number
  levels: Card[]
  wins: number
  matches: number
  battle: Battle
  collection?: Card[]
  offer?: Card[]
  teams?: Partial<Record<Slot, Card[]>>
}
export type Slot = 1 | 2 | 3
export type Progress = Save & { reviews: number; daily?: Daily }
export const turns = (p: Progress) => Math.floor(p.reviews / 3) - p.spent
export const packPrice = 18
export const owns = (p: Save, c: Card) => roster.includes(c) && (!recruits.includes(c) || !!p.collection?.includes(c))
export const missing = (p: Save) => recruits.filter(c=>!owns(p,c))
export const canTrain = (b: Battle) => !!result(b) || b.turn===1
export const canEdit = (b: Battle) => canTrain(b) && !b.discarded

export function ink(p: Progress) {
  const upgrades = roster.reduce((paid,c) => paid + upgradePrices.slice(0,training(c,p.levels))
    .reduce<number>((sum,price)=>sum+price,0),0)
  // An open pack has already been bought. Claiming replaces it with one recruit.
  const packs = (p.collection?.length ?? 0) + Number(!!p.offer?.length)
  return p.reviews + (p.daily?.bonus ?? 0) - upgrades - packPrice*packs
}

export type Action =
  | { type: 'play'; orders: Move[] }
  | { type: 'discard'; card: Card; orders: Move[] }
  | { type: 'level' | 'claim'; card: Card }
  | { type: 'pack' }
  | { type: 'rematch'; rival?: Rival }
  | { type: 'swap'; out: Card; into: Card }
  | { type: 'saveTeam' | 'loadTeam'; slot: Slot }

export function advance(p: Progress, action: Action, random = Math.random): { save: Save; frames: Frame[] } {
  const { version, spent, levels, wins, matches, battle, collection, offer, teams } = p
  const save: Save = { version:version+1, spent, levels, wins, matches, battle, collection, offer, teams }
  const finished = result(battle)
  let frames: Frame[] = []
  switch (action.type) {
    case 'play': {
      if (turns(p)<1) throw new Error('Review three cards to earn a turn.')
      const turn = takeTurn(battle,action.orders,levels,random)
      save.spent++
      save.battle = turn.next
      frames = turn.frames
      const outcome = result(turn.next)
      if (outcome) save.matches++
      if (outcome==='Victory') save.wins++
      break
    }
    case 'discard':
      save.battle = discard(battle,action.card,action.orders)
      break
    case 'level': {
      if (!canTrain(battle)) throw new Error('Train between battles.')
      if (!owns(p,action.card)) throw new Error('Recruit this card first.')
      const price = nextPrice(action.card,levels)
      if (!price) throw new Error('This card is fully trained.')
      if (ink(p)<price) throw new Error('This upgrade costs '+price+' Ink.')
      save.levels = [...levels,action.card]
      break
    }
    case 'pack': {
      if (offer?.length) throw new Error('Choose a card from your open pack first.')
      const pool = missing(p)
      if (!pool.length) throw new Error('Your collection is complete.')
      if (ink(p)<packPrice) throw new Error('A booster costs '+packPrice+' Ink.')
      save.offer = []
      while (pool.length && save.offer.length<3) {
        save.offer.push(pool.splice(Math.floor(random()*pool.length),1)[0])
      }
      break
    }
    case 'claim':
      if (!offer?.includes(action.card) || owns(p,action.card)) throw new Error('Choose one of the offered cards.')
      save.collection = [...(collection ?? []),action.card]
      save.offer = undefined
      break
    case 'swap': {
      if (!swapAllowed(p,action.out,action.into)) throw new Error('Swap between battles. Keep two low-cost cards.')
      save.battle = replaceTeam(battle,battle.deck.map(c=>c===action.out?action.into:c))
      break
    }
    case 'saveTeam':
      save.teams = {...teams,[action.slot]:[...battle.deck]}
      break
    case 'loadTeam': {
      const team = teams?.[action.slot]
      if (!canEdit(battle) || !team || !validTeam(team) || team.some(c=>!owns(p,c))) throw new Error('Choose a saved deck between battles.')
      save.battle = replaceTeam(battle,team)
      break
    }
    case 'rematch': {
      if (!finished) throw new Error('Finish this battle first.')
      const id = action.rival ?? battle.rivalId ?? 'wharf'
      if (!rivals[id] || wins<rivals[id].wins) throw new Error('Win more battles to unlock this rival.')
      save.battle = deal(random,battle.deck,id)
      break
    }
  }
  return {save,frames}
}

export function swapAllowed(p: Save, out: Card, into: Card) {
  const deck = p.battle.deck
  return canEdit(p.battle) && owns(p,into) && deck.includes(out) && !deck.includes(into) &&
    validTeam(deck.map(c=>c===out?into:c))
}

// Preserve draw order and rival intentions when editing at the opening.
function replaceTeam(battle: Battle, team: Card[]) {
  const deck = [...team]
  if (!result(battle)) {
    while (deck.slice(0,4).filter(c=>cards[c].cost<=supply(1)).length<2) {
      const i = deck.findIndex((c,j)=>j>=4 && cards[c].cost<=supply(1))
      const j = deck.findIndex(c=>cards[c].cost>supply(1))
      ;[deck[j],deck[i]] = [deck[i],deck[j]]
    }
  }
  return {...battle,deck}
}

export type Change = { version: number; action: Action }
export type GameStore = (change?: Change) => Promise<{progress: Progress; frames: Frame[]}>
