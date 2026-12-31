import { cards, deal, result, roster, supply, takeTurn, upgradeCost, type Battle, type Card, type Frame, type Move } from './battle'

export interface Save {
  version: number
  spent: number
  levels: Card[]
  wins: number
  matches: number
  battle: Battle
}
export type Progress = Save & { reviews: number }
export const turns = (p: Progress) => Math.floor(p.reviews / 3) - p.spent
export const ink = (p: Progress) => p.reviews - upgradeCost * p.levels.length
export type Action = { type: 'play'; orders: Move[] } | { type: 'level'; card: Card } |
  { type: 'rematch' } | { type: 'swap'; out: Card; into: Card }

export function advance(p: Progress, action: Action): { save: Save; frames: Frame[] } {
  const { version, spent, levels, wins, matches, battle } = p
  const save = { version: version + 1, spent, levels, wins, matches, battle }
  const finished = result(battle)
  let frames: Frame[] = []
  switch (action.type) {
    case 'play': {
      if (turns(p) < 1) throw new Error('Review three cards to earn a turn.')
      const turn = takeTurn(battle, action.orders, levels)
      save.spent++
      save.battle = turn.next
      frames = turn.frames
      const outcome = result(turn.next)
      if (outcome) save.matches++
      if (outcome === 'Victory') save.wins++
      break
    }
    case 'level':
      if (!finished && battle.turn !== 1) throw new Error('Train between battles.')
      if (levels.includes(action.card) || !cards[action.card] || ink(p) < upgradeCost) {
        throw new Error('Choose a level 1 card and collect 12 Ink.')
      }
      save.levels = [...levels, action.card]
      break
    case 'swap': {
      const {out,into} = action
      if ((!finished && battle.turn !== 1) || !battle.deck.includes(out) ||
          !roster.includes(into) || battle.deck.includes(into)) {
        throw new Error('Swap a card with a reserve between battles.')
      }
      const deck = battle.deck.map(c => c === out ? into : c)
      // Keep the existing draw and rival order. Repair an unaffordable opener.
      if (!finished && deck.slice(0,4).filter(c => cards[c].cost <= supply(1)).length < 2) {
        const i = deck.findIndex((c,j) => j>=4 && cards[c].cost <= supply(1))
        const j = deck.findIndex(c => cards[c].cost > supply(1))
        ;[deck[j],deck[i]] = [deck[i],deck[j]]
      }
      save.battle = { ...battle, deck }
      break
    }
    case 'rematch':
      if (!finished) throw new Error('Finish this battle first.')
      save.battle = deal(Math.random,battle.deck)
      break
  }
  return { save, frames }
}

export type Change = { version: number; action: Action }
export type GameStore = (change?: Change) => Promise<{progress: Progress; frames: Frame[]}>
