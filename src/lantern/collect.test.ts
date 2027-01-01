import { describe, expect, it } from 'vitest'
import { deal, opener, recruits, roster, validTeam, type Card } from './battle'
import { goalInfo, lineup, partnerTip, plans, reviewEstimate } from './collect'
import { factionOf } from './factions'
import { dailyGoal, earnReview, today } from './reviews'
import { advance, ink, owns, turns, type Action, type Progress } from './session'

function fresh():Progress {
  return {version:0,battle:deal(),reviews:44,spent:3,wins:1,matches:2,levels:['hare'],daily:today()}
}
const apply=(p:Progress,a:Action)=>({...p,...advance(p,a).save})

describe('Review goals',()=>{
  it('connects the next chosen upgrade to review credit without reserving Ink',()=>{
    const p=fresh()
    const pinned=apply(p,{type:'track',card:'hare'})
    expect(goalInfo(pinned)).toMatchObject({name:'Cloud Hare III',cost:36,wallet:32,remaining:4})
    expect(turns(pinned)).toBe(turns(p))
    const bought=apply(pinned,{type:'pack'})
    expect(goalInfo(bought)).toMatchObject({wallet:14,remaining:16,bonus:true})
    const claimed=apply(bought,{type:'claim',card:bought.offer![0]})
    expect(goalInfo(claimed)).toEqual(goalInfo(bought))
    expect(ink(claimed)).toBe(ink(p)-18)
    expect(apply(claimed,{type:'track'}).goal).toBeUndefined()
    expect(apply(claimed,{type:'track',card:'panda'}).goal).toBe('panda')
  })
  it('counts the daily prize exactly once at every upgrade price',()=>{
    for(let count=0;count<=dailyGoal+2;count++){
      for(let gap=0;gap<=96;gap++){
        let daily={...today(),count}
        let reviews=0
        while(reviews+daily.bonus<gap){daily=earnReview(daily);reviews++}
        expect(reviewEstimate(gap,count)).toBe(reviews)
      }
    }
  })
  it('clears a reached goal only on the selected upgrade and blocks locked or maxed targets',()=>{
    const p=apply({...fresh(),reviews:100},{type:'track',card:'hare'})
    const other=apply(p,{type:'level',card:'panda'})
    expect(other.goal).toBe('hare')
    expect(apply(other,{type:'level',card:'hare'}).goal).toBeUndefined()
    expect(()=>apply(p,{type:'track',card:'lodge'})).toThrow()
    expect(()=>apply({...p,levels:['hare','hare','hare']},{type:'track',card:'hare'})).toThrow()
  })
  it('allows planning mid-battle without bypassing the upgrade rule',()=>{
    const p=fresh()
    p.battle.turn=4
    const pinned=apply(p,{type:'track',card:'panda'})
    expect(goalInfo(pinned)?.text).toBe('Ready after battle')
    expect(()=>apply(pinned,{type:'level',card:'panda'})).toThrow()
  })
})

describe('Collection book and suggested decks',()=>{
  it('gives each card a valid, different partner',()=>{
    const p=fresh()
    for(const c of roster){
      const tip=partnerTip(p,c)
      expect(tip, c).toBeDefined()
      expect(tip.other).not.toBe(c)
      expect(roster).toContain(tip.other)
    }
  })
  it('offers every playable faction using only owned cards, two openers and a working pair',()=>{
    const p=fresh()
    const samples:Card[][]=[[],...recruits.map(c=>[c]),...recruits.map((_,i)=>recruits.slice(i))]
    for(const collection of samples){
      const save={...p,collection}
      for(const plan of plans){
        const team=lineup(save,plan)
        const matching=roster.filter(c=>factionOf[c]===plan.faction && owns(save,c))
        if(matching.length<2) {expect(team).toBeUndefined(); continue}
        expect(team,plan.name).toBeDefined()
        expect(validTeam(team!)).toBe(true)
        expect(team!.filter(opener).length).toBeGreaterThanOrEqual(2)
        expect(team!.filter(c=>factionOf[c]===plan.faction).length).toBeGreaterThanOrEqual(2)
        expect(team!.every(c=>owns(save,c))).toBe(true)
        expect(team).toContain(partnerTip(save,team![0],team).other)
      }
    }
  })
  it('equips a suggestion without spending a turn, changing rival orders, or replacing a saved lineup',()=>{
    const p=apply(fresh(),{type:'saveTeam',slot:1})
    const team=lineup(p,plans[0])!
    const next=apply(p,{type:'equip',team})
    expect(next.teams).toEqual(p.teams)
    expect(new Set(next.battle.deck)).toEqual(new Set(team))
    expect(next.battle.deck.slice(0,4).filter(opener).length).toBeGreaterThanOrEqual(2)
    expect(next.battle.intent).toEqual(p.battle.intent)
    expect([ink(next),turns(next)]).toEqual([ink(p),turns(p)])
    expect(()=>apply(p,{type:'equip',team:['gecko',...team.slice(1)]})).toThrow()
    expect(()=>apply(p,{type:'equip',team:team.slice(2)})).toThrow()
    const discarded=apply(p,{type:'discard',card:p.battle.deck[0],orders:[]})
    expect(()=>apply(discarded,{type:'equip',team})).toThrow()
    p.battle.turn=2
    expect(()=>apply(p,{type:'equip',team})).toThrow()
  })
})
