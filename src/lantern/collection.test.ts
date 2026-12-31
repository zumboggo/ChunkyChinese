import { describe, expect, it } from 'vitest'
import { baseHealth, deal, rank, recruits, roster, starter, type Card } from './battle'
import { advance, ink, missing, turns, type Progress } from './session'
import { earnReview, today } from './reviews'

function fresh(): Progress {
  return {reviews:144,spent:0,wins:0,matches:0,battle:deal(),levels:[],version:0}
}

describe('Lantern Pass collection',()=>{
  it('charges each tier once for every card and stops at rank IV',()=>{
    for (const card of roster) {
      const p=fresh()
      p.collection=[...recruits]
      p.reviews+=18*recruits.length
      const action={type:'level',card} as const
      const start=baseHealth(card,p.levels)
      const credit=turns(p)
      for (const left of [132,96,0]) {
        Object.assign(p,advance(p,action).save)
        expect(ink(p)).toBe(left)
      }
      expect(rank(card,p.levels)).toBe('IV')
      expect(baseHealth(card,p.levels)).toBeGreaterThan(start)
      expect(turns(p)).toBe(credit)
      p.reviews+=200
      expect(()=>advance(p,action)).toThrow('fully trained')
    }
  })

  it('does not reroll, charge twice or offer duplicates, including the final two packs',()=>{
    const p=fresh()
    expect(()=>advance({...p,reviews:17},{type:'pack'})).toThrow()
    expect(()=>advance(p,{type:'level',card:'wall'})).toThrow()
    expect(()=>advance(p,{type:'swap',out:p.battle.deck[0],into:'wall'})).toThrow()
    p.reviews=18*recruits.length+36
    for (let i=0;i<recruits.length;i++) {
      Object.assign(p,advance(p,{type:'pack'}).save)
      expect(new Set(p.offer).size).toBe(Math.min(3,recruits.length-i))
      expect(p.offer!.every(c=>missing(p).includes(c))).toBe(true)
      expect(()=>advance(p,{type:'pack'})).toThrow()
      expect(()=>advance(p,{type:'claim',card:'panda'})).toThrow()
      const left=ink(p)
      Object.assign(p,advance(p,{type:'claim',card:p.offer![0]}).save)
      expect(ink(p)).toBe(left)
    }
    expect(ink(p)).toBe(36)
    expect(missing(p)).toEqual([])
    expect(()=>advance(p,{type:'pack'})).toThrow()
  })

  it('stores three separate lineups and rejects invalid expensive decks',()=>{
    const p=fresh()
    const original=[...p.battle.deck]
    Object.assign(p,advance(p,{type:'saveTeam',slot:1}).save)
    Object.assign(p,advance(p,{type:'swap',out:'ox',into:'bear'}).save)
    Object.assign(p,advance(p,{type:'saveTeam',slot:2}).save)
    Object.assign(p,advance(p,{type:'swap',out:'lynx',into:'fox'}).save)
    Object.assign(p,advance(p,{type:'saveTeam',slot:3}).save)
    expect(p.teams![1]).toEqual(original)
    expect(p.teams![2]).toContain('lynx')
    expect(p.teams![3]).toContain('fox')
    expect(advance(p,{type:'loadTeam',slot:1}).save.battle.deck).toEqual(original)
    const invalid: Card[]=['tower','ox','bear','fox','hare','lynx','moth','boar']
    expect(()=>deal(Math.random,invalid)).toThrow()
  })

  it('keeps previous upgrades, balances and review credits when adding a pack',()=>{
    const p=fresh()
    p.reviews=42
    p.spent=7
    p.levels=['tower','ox']
    expect(ink(p)).toBe(18)
    expect(rank('tower',p.levels)).toBe('II')
    expect(baseHealth('ox',p.levels)).toBe(6)
    const next={...p,...advance(p,{type:'pack'}).save}
    expect(ink(next)).toBe(0)
    expect(turns(next)).toBe(7)
    expect(next.levels).toEqual(['tower','ox'])
  })

  it('unlocks rivals from total wins and retains the active team',()=>{
    const p=fresh()
    p.battle.turn=9
    expect(()=>advance(p,{type:'rematch',rival:'market'})).toThrow()
    p.wins=1
    expect(advance(p,{type:'rematch',rival:'market'}).save.battle.enemyDeck).toContain('otter')
    expect(()=>advance(p,{type:'rematch',rival:'summit'})).toThrow()
    p.wins=3
    const b=advance(p,{type:'rematch',rival:'summit'}).save.battle
    expect(b.enemyDeck).toContain('wall')
    expect([...b.deck].sort()).toEqual([...starter].sort())
  })

  it('resets the daily goal but keeps the Ink earned yesterday',()=>{
    const day1=new Date(2026,1,1)
    const day2=new Date(2026,1,2)
    let daily=today(undefined,day1)
    for(let i=0;i<13;i++)daily=earnReview(daily,day1)
    expect(daily.bonus).toBe(6)
    daily=today(daily,day2)
    expect(daily.count).toBe(0)
    for(let i=0;i<12;i++)daily=earnReview(daily,day2)
    expect(daily.bonus).toBe(12)
  })
})
