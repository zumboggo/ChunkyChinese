import { describe, it, expect } from 'vitest'
import { deal, isBuilding, isSpell, legal, resolve, result, roster, takeTurn, trail, type Card, type Move, type Piece, type Side } from './battle'
import { combos, factionIds, factionOf, linked, partners } from './factions'

const play=(card:Card,lane:number,row=0)=>({card,lane,row})
const token=(card:Card,lane:number,row:number,side:Side='you',power=5):Piece=>
  ({card,lane,row,side,power,id:side+card+lane+row})
const game=(...pieces:Piece[])=>({...deal(),turn:5,pieces,intent:[] as Move[]})

describe('Factions',()=>{
  it('has a neutral pool and four distinct groups, with no deck restrictions',()=>{
    expect(Object.keys(factionOf).sort()).toEqual([...roster].sort())
    for (const id of factionIds) {
      const group=roster.filter(c=>factionOf[c]===id)
      expect(group.length).toBeGreaterThanOrEqual(7)
      if (id==='wind') expect(group.every(c=>!isBuilding(c) && !isSpell(c))).toBe(true)
    }
    const team:Card[]=['panda','frog','tower','heron','hare','viper','flurry','tea']
    expect(deal(Math.random,team).deck.sort()).toEqual(team.sort())
    expect(partners('panda',roster)).toEqual([])
  })

  it('needs an order, ignores enemies, duplicates and neutral pieces, and works for both sides',()=>{
    const b=game(token('hare',0,1),token('tower',4,0),token('mortar',1,3,'rival'))
    expect(linked('hare',b,[],'you')).toBe(false)
    expect(linked('moth',b,[],'you')).toBe(true)
    expect(linked('tower',b,[],'you')).toBe(false)
    expect(linked('tower',b,[],'rival')).toBe(true)
    expect(combos(b,[],'you').size).toBe(0)
    expect(combos(b,[play('fox',0),play('ram',2),play('tea',3)],'you').size).toBe(2)
  })

  it('freezes for one round only and a spell can freeze a second target',()=>{
    const b=game(token('heron',0,0),token('ox',2,2,'rival'),token('fox',3,3,'rival'))
    const frames=resolve(b,[play('flurry',3,3)],[])
    expect(frames.some(f=>f.pieces.filter(p=>p.frozen).length===2)).toBe(true)
    expect(frames.at(-1)!.pieces.every(p=>!p.frozen)).toBe(true)
    expect(frames.at(-1)!.pieces.filter(p=>p.side==='rival').map(p=>p.row)).toEqual([2,3])
  })

  it('poisons before Gecko fires and hatches once beside a Reedkin on repeat poison',()=>{
    const b=game(token('frog',0,0),token('ox',4,2,'rival'))
    const first=resolve(b,[play('gecko',1)],[])[1]
    expect(first.pieces[1]).toMatchObject({power:3,status:'poison'})
    const marked={...b.pieces[1],status:'poison' as const}
    const second=resolve(game(b.pieces[0],marked),[play('deer',2)],[])
    expect(second.some(f=>f.pieces.some(p=>p.card==='frog' && p.power===1 && p.lane===1))).toBe(true)
    expect(second.at(-1)!.pieces.filter(p=>p.card==='frog')).toHaveLength(2)
  })

  it('does not hatch into occupied tiles or the enemy home row',()=>{
    const b=game(token('frog',0,3),token('tower',3,0),{...token('ox',4,2,'rival'),status:'poison'})
    const frames=resolve(b,[play('deer',4)],[])
    expect(frames.every(f=>f.pieces.filter(p=>p.card==='frog').length<=1)).toBe(true)
  })

  it('automatically reinforces all friendly Clockwork pieces once per round',()=>{
    const b=game(token('tower',0,0),token('tea',1,0),token('wall',3,0),token('mortar',2,3,'rival'))
    const out=resolve(b,[play('mantis',2),play('ram',4)],[])[1]
    expect(out.pieces.slice(0,4).map(p=>p.power)).toEqual([6,6,5,5])
    // Tea House and Clockwork stack on the new Mantis.
    expect(out.pieces[4].power).toBe(4)
    expect(resolve(b,[],[]).at(-1)!.pieces[0].power).toBe(5)
  })

  it('adds a third step to Windborne, scores on it and clears the temporary boost',()=>{
    const b=game(token('hare',0,1))
    const out=resolve(b,[play('fox',2)],[]).at(-1)!
    expect(out.rival).toBe(7)
    expect(out.pieces).toMatchObject([{card:'fox',row:3}])
    expect(out.pieces[0].swift).toBeUndefined()
    const stopped=resolve(game(token('hare',0,1),token('wall',0,2,'rival',2)),[play('fox',2)],[]).at(-1)!
    expect(stopped.pieces[0].row).toBe(2)
  })

  it('keeps row order, positions and previews valid in mixed decks against every rival',()=>{
    let seed=257
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    for (const rival of trail) for(let i=0;i<16;i++){
      const pool=roster.filter(c=>c!=='panda' && c!=='frog')
      const team:Card[]=['panda','frog']
      while(team.length<8) team.push(pool.splice(Math.floor(random()*pool.length),1)[0])
      let b=deal(random,team,rival,i%2?'you':'rival')
      while(!result(b)){
        const moves:Move[]=[]
        for (;;) {
          const options=legal(b,'you',moves)
          if (!options.length) break
          moves.push(options[Math.floor(random()*options.length)])
        }
        const before=JSON.stringify(b)
        const preview=resolve(b,moves,roster).at(-1)!
        const turn=takeTurn(b,moves,roster,random)
        expect(JSON.stringify(b)).toBe(before)
        expect(turn.next.pieces).toEqual(preview.pieces)
        expect([turn.next.you,turn.next.rival]).toEqual([preview.you,preview.rival])
        let switched=false
        for(const f of turn.frames) {
          if(f.moving && f.moving!==b.first) switched=true
          if(switched) expect(f.moving===b.first).toBe(false)
          expect(new Set(f.pieces.map(p=>p.row*5+p.lane)).size).toBe(f.pieces.length)
          expect(new Set(f.pieces.map(p=>p.id)).size).toBe(f.pieces.length)
          expect(f.pieces.every(p=>p.row>=0 && p.row<=3 && p.lane>=0 && p.lane<=4 && p.power>0)).toBe(true)
        }
        b=turn.next
      }
    }
  })
})
