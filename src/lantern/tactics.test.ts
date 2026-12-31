import { describe, it, expect } from 'vitest'
import {
  deal, gifts, isSpell, legal, recruits, resolve, result, rivals, roster, starter, takeTurn, targetFor,
  trail, validTeam, type Battle, type Card, type Move, type Piece, type Side,
} from './battle'
import { advance, firstWinPrize, ink, owns, unlocked, type Progress } from './session'

const unit=(card: Card,lane: number,row: number,power: number,side: Side='you'): Piece=>
  ({card,lane,row,power,side,id:side+card+lane+row})
const at=(card: Card,lane: number,row=0): Move=>({card,lane,row})
const fieldOf=(...pieces: Piece[]): Battle=>({
  turn:5,you:14,rival:14,pieces,intent:[],deck:starter,enemyDeck:starter,
})
const finish=(b: Battle,moves: Move[]=[])=>resolve(b,moves,[]).at(-1)!
const foe=(lane: number,row: number,power=5)=>unit('ox',lane,row,power,'rival')

describe('Initiative and flanks',()=>{
  it('moves the entire opening army first, front to back, and reverses on rematch',()=>{
    const b=fieldOf(unit('frog',1,0,1),unit('ox',1,1,5),foe(4,3),foe(4,1))
    const order=(battle: Battle)=>resolve(battle,[],[]).filter(f=>f.moving).map(f=>f.label.split(' · ').slice(0,2).join(' '))
    expect(order(b)).toEqual(['You Row 2','You Row 1','Rival Row 2','Rival Row 4'])
    expect(order({...b,first:'rival'})).toEqual(['Rival Row 2','Rival Row 4','You Row 2','You Row 1'])
    expect(finish(b).pieces[0].row).toBe(1)
    const p: Progress={battle:{...b,turn:9},version:0,levels:[],spent:0,reviews:0,wins:0,matches:1}
    const next=advance(p,{type:'rematch'}).save.battle
    expect(next.first).toBe('rival')
    expect(takeTurn(next,legal(next,'you').slice(0,1),[]).next.first).toBe('rival')
    expect(advance({...p,battle:{...next,turn:9}},{type:'rematch'}).save.battle.first).toBe('you')
  })

  it('always hits the gate instead of flanking on the final row, on both sides',()=>{
    for (const side of ['you','rival'] as const) {
      const enemy=side==='you'?'rival':'you'
      const edge=side==='you'?3:0
      for (const [card,row] of [['panda',edge],['hare',side==='you'?2:1]] as const) {
        const courier=unit(card,2,row,4,side)
        const wall=unit('wall',1,edge,5,enemy)
        const guard=unit('wall',3,edge,3,enemy)
        const b=fieldOf(courier,wall,guard)
        const out=finish(b)
        expect(out[enemy]).toBe(10)
        expect(out.pieces).toEqual([wall,guard])
        expect(targetFor({...courier,row:edge},[wall,guard])).toBeUndefined()
      }
    }
  })

  it('prefers forward to either flank, then weaker enemies and finally the left',()=>{
    const p=unit('fox',2,1,5), a=foe(1,1,2), c=foe(2,2,7), d=foe(3,1,1)
    expect(targetFor(p,[a,d,c])).toBe(c)
    expect(targetFor(p,[a,d])).toBe(d)
    expect(targetFor(p,[{...d,power:2},a])).toBe(a)
    expect(targetFor(p,[{...a,side:'you'}])).toBeUndefined()
    const attack=finish(fieldOf(p,d))
    expect(attack.pieces).toMatchObject([{lane:3,row:1,power:4}])
    const mirrored=finish({...fieldOf(foe(2,1,4),unit('fox',1,1,2)),first:'rival'})
    expect(mirrored.pieces).toMatchObject([{side:'rival',lane:1,row:1,power:2}])
  })

  it('uses lane A before C even if C was placed first and avoids a second activation',()=>{
    const b=fieldOf(unit('hare',2,0,4),foe(1,0,1),unit('hare',0,0,4))
    expect(finish(b).pieces).toMatchObject([{lane:2,row:2,power:6},{lane:1,row:0,power:3}])
    expect(finish(fieldOf(unit('hare',2,0,4),foe(3,1,1))).pieces).toMatchObject([{lane:3,row:1,power:3}])
  })
})

describe('New skills',()=>{
  it('distinguishes a double flank, sweep, pierce, short charge and diagonals',()=>{
    const b=fieldOf(foe(1,1),foe(3,1),foe(1,2),foe(2,2),foe(3,2),foe(2,3),foe(1,0),foe(3,0))
    const damage=(card: Card)=>resolve(b,[at(card,2,1)],[])[1].pieces.slice(0,8).map(q=>5-q.power)
    expect(damage('mantis')).toEqual([2,2,0,0,0,0,0,0])
    expect(damage('badger')).toEqual([0,0,2,2,2,0,0,0])
    expect(damage('quail')).toEqual([0,0,0,1,0,1,0,0])
    expect(damage('ram')).toEqual([0,0,0,2,0,2,0,0])
    expect(damage('kite')).toEqual([0,0,2,0,2,0,2,2])
  })

  it('casts on legal occupied targets only, cycles spells and thaws the frozen defender',()=>{
    const b=fieldOf(foe(4,3,5),unit('wall',2,2,5,'rival'),unit('ox',1,0,3))
    b.deck=['flurry','spring','bolt','frog','ox','panda','moth','fox']
    const moves=legal(b,'you')
    expect(moves.filter(m=>m.card==='flurry')).toEqual([at('flurry',4,3)])
    expect(moves.filter(m=>m.card==='spring')).toEqual([at('spring',1)])
    expect(moves.filter(m=>m.card==='bolt')).toHaveLength(2)
    expect(()=>takeTurn(b,[at('bolt',1)],[])).toThrow()
    expect(()=>takeTurn(b,[at('bolt',4,3),at('flurry',4,3)],[])).toThrow()
    const next=takeTurn(b,[at('flurry',4,3),at('bolt',2,2)],['bolt']).next
    expect(next.pieces[0]).toMatchObject({row:3,power:4})
    expect(next.pieces[0].frozen).toBeUndefined()
    expect(next.pieces[1].power).toBe(1)
    expect(next.pieces.some(q=>isSpell(q.card))).toBe(false)
    expect(next.deck.slice(-2)).toEqual(['flurry','bolt'])
    const spring=finish(b,[at('spring',1)])
    expect(spring.pieces[2]).toMatchObject({status:'growth',power:5})
  })

  it('resolves poison and frost before Gecko even when ordered last',()=>{
    for (const card of ['viper','owl'] as const) {
      const b=fieldOf(foe(0,3))
      const frames=resolve(b,[at('gecko',4),at(card,0)],[])
      expect(frames[1].pieces[0].power).toBe(3)
      if (card==='owl') expect(frames.at(-1)!.pieces[0].row).toBe(3)
      else expect(frames.at(-1)!.pieces[0].status).toBe('poison')
    }
  })

  it('ticks marks once and lets Monk and Deer rescue an ally',()=>{
    const p=unit('ox',1,0,5)
    expect(resolve(fieldOf({...p,status:'growth'}),[],[])[1].pieces[0].power).toBe(6)
    const b=fieldOf({...p,status:'poison'})
    expect(resolve(b,[],[])[1].pieces[0].power).toBe(4)
    expect(finish(b,[at('monk',0)]).pieces[0]).toMatchObject({power:6})
    expect(finish(b,[at('monk',0)]).pieces[0].status).toBeUndefined()
    expect(finish(b,[at('deer',0)]).pieces[0].status).toBe('growth')
  })

  it('triggers each Beetle explosion once and pushes or crushes with the Yak',()=>{
    const b=fieldOf(unit('beetle',1,1,2,'rival'),unit('beetle',0,1,2),foe(0,2))
    expect(resolve(b,[at('bolt',1,1)],[])[1].pieces).toMatchObject([{power:3}])
    expect(resolve(fieldOf(foe(1,1)),[at('yak',1)],[])[1].pieces[0].row).toBe(2)
    expect(resolve(fieldOf(foe(1,1),foe(1,2)),[at('yak',1)],[])[1].pieces[0].power).toBe(3)
  })

  it('spawns only onto free spaces, supports a pack and fires the mortar two rows away',()=>{
    const b=fieldOf(unit('wolf',0,0,2),unit('shrine',2,0,3),unit('mortar',4,0,3),foe(0,2,5),foe(2,2,8))
    const buildings=resolve(b,[],[])[1]
    expect(buildings.pieces.map(q=>q.power)).toEqual([3,3,3,5,6])
    expect(resolve(fieldOf(),[at('wolf',0),at('carp',1)],[])[1].pieces)
      .toMatchObject([{card:'wolf',power:3},{card:'carp'},{card:'carp',lane:2,power:1}])
    expect(resolve(fieldOf(unit('lodge',1,0,3)),[],[])[1].pieces[1]).toMatchObject({card:'frog',row:1,power:1})
    expect(finish(fieldOf(unit('lodge',1,2,3))).pieces).toHaveLength(1)
  })
})

describe('Challenge trail',()=>{
  it('has 36 cards, three gifts, and eight playable rivals gated by wins',()=>{
    const p: Progress={battle:deal(),version:0,levels:[],spent:0,reviews:0,wins:0,matches:0}
    expect(roster).toHaveLength(36)
    expect(gifts.every(c=>owns(p,c))).toBe(true)
    expect(recruits).toHaveLength(23)
    expect(ink(p)).toBe(0)
    expect(trail).toHaveLength(8)
    for (const id of trail) {
      expect(validTeam(rivals[id].team)).toBe(true)
      p.wins=rivals[id].wins
      expect(unlocked(p,id)).toBe(true)
      expect(unlocked({...p,wins:p.wins-1},id)).toBe(false)
      if (id==='wharf') continue
      const chosen=advance(p,{type:'challenge',rival:id}).save.battle
      expect(chosen.deck).toEqual(p.battle.deck)
      expect(chosen.rivalId).toBe(id)
    }
  })

  it('pays first wins only once per rival and never awards extra turns',()=>{
    const b=fieldOf(unit('fox',1,3,5))
    b.rival=1
    const p: Progress={battle:b,version:0,levels:[],spent:0,reviews:12,wins:0,matches:0}
    const action={type:'play' as const,orders:[at('frog',0)]}
    const first=advance(p,action).save
    expect(result(first.battle)).toBe('Victory')
    expect(first.bounty).toBe('wharf')
    expect(first.spent).toBe(1)
    expect(ink({...p,...first})).toBe(12+firstWinPrize)
    const repeat=advance({...p,...first,battle:b,bounty:undefined},action).save
    expect(repeat.cleared).toEqual(['wharf'])
    expect(repeat.bounty).toBeUndefined()
    expect(ink({...p,...repeat})).toBe(12+firstWinPrize)
  })
})
