import { expect, it } from 'vitest'
import { resolve, starter, takeTurn, type Battle, type Card, type Piece, type Side } from './battle'
import { signal } from './feedback'
import { makeBeat, numbers, track } from './replay'

const unit=(card:Card,lane:number,row:number,power:number,side:Side='you'):Piece=>
  ({card,lane,row,power,side,id:[card,side,lane,row].join('-')})
const board=(...pieces:Piece[]):Battle=>({turn:6,you:14,rival:14,pieces,deck:starter,enemyDeck:starter,intent:[]})

it('records the crossing, flank and capture in order and retains the defeated piece for the impact',()=>{
  const courier=unit('hare',2,1,4), wall=unit('wall',1,2,3,'rival')
  const b=board(courier,wall)
  const [deploy,after]=resolve(b,[],[])
  const beat=makeBeat(deploy,after,1)
  expect(beat.moments.map(c=>[c.kind,c.at.lane,c.at.row,c.amount])).toEqual([
    ['step',2,2,2],['strike',1,2,-3],['hit',2,2,-3],['step',1,2,0],
  ])
  expect(beat.moments[0].time).toBeLessThan(beat.impact)
  expect(beat.moments[3].time).toBeGreaterThan(beat.impact)
  expect(after.pieces).toEqual([{...courier,lane:1,row:2,power:3}])
  expect(beat.moments[1].from).toMatchObject({lane:2,row:2})
  expect(track(wall,beat).at(-1)?.opacity).toBe(0)
  expect(track(after.pieces[0],beat).at(-1)?.left).toBe('30%')
  expect(signal(beat).tap).toBeGreaterThan(0)
  expect(b.pieces).toEqual([unit('hare',2,1,4),unit('wall',1,2,3,'rival')])
})

it.each(['you','rival'] as const)('breaks the gate only once when %s scores more than the remaining HP',side=>{
  const gate=side==='you'?'rival':'you'
  const edge=side==='you'?3:0
  const b=board(unit('panda',0,edge,6,side),unit('hare',2,edge,3,side))
  b[gate]=2
  const [deploy,end]=resolve(b,[],[])
  const beat=makeBeat(deploy,end,1)
  expect(beat.broken).toBe(gate)
  expect(signal(beat).sound).toBe('break')
  expect(beat.moments.map(c=>c.amount)).toEqual([-2,0])
  expect(end.label).toContain('gate −2')
  expect(end.label).not.toContain('gate −6')
  expect(makeBeat(end,end,2).broken).toBeUndefined()
  expect(end[gate]).toBe(0)
  expect(end.pieces).toEqual([])
})

it('keeps gains and poison ticks legible when they happen on the same square',()=>{
  const b=board({...unit('ox',0,0,3),status:'poison'})
  const [deploy,cast]=resolve(b,[{card:'spring',lane:0,row:0}],[])
  const beat=makeBeat(deploy,cast,1)
  expect(numbers(beat).map(c=>[c.kind,c.amount])).toEqual([['poison',-1],['growth',2]])
  expect(cast.pieces[0]).toMatchObject({power:4,status:'growth'})
})

it('keeps the source and separate targets of a sweeping attack',()=>{
  const b=board(unit('wall',0,1,3,'rival'),unit('ox',1,1,3,'rival'),unit('wall',2,1,3,'rival'))
  const [start,end]=resolve(b,[{card:'badger',lane:1,row:0}],[])
  const beat=makeBeat(start,end,1)
  expect(numbers(beat).map(c=>[c.from?.lane,c.at.lane,c.amount])).toEqual([[1,0,-2],[1,1,-2],[1,2,-2]])
})

it('preserves one-round effects for playback without writing them into saves',()=>{
  const b=board(unit('hare',0,0,3),unit('tower',1,0,3),unit('ox',4,3,5,'rival'))
  b.turn=7
  b.deck=['moth','mantis','frog','ox','panda','tower','hare','heron']
  const {frames,next}=takeTurn(b,[{card:'moth',lane:2,row:0},{card:'mantis',lane:3,row:0}],[])
  expect(frames[1].cues?.map(c=>c.kind)).toEqual(['gear','gear','wind','wind'])
  expect(next).not.toHaveProperty('cues')
  expect(next.pieces.every(p=>!p.swift && !p.frozen)).toBe(true)
  expect(next.pieces).toEqual(frames.at(-1)?.pieces)
  const chilled=resolve(board(unit('ox',2,2,5,'rival')),[{card:'flurry',row:2,lane:2}],[]).at(-1)!
  expect(chilled.cues?.[0].kind).toBe('frost')
  expect(chilled.pieces[0].frozen).toBeUndefined()
})
