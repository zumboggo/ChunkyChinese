import { describe, expect, it } from 'vitest'
import { cards, discard, front, remaining, sameTile, starter, supply, deal, deployment, legal, maxTurns, resolve, result, roster, takeTurn, type Battle, type Card, type Move, type Piece, type Side } from './battle'

const play = (card: Card, lane: number, row=0) => ({ card, lane, row })
const piece = (card: Card, lane: number, side: Side, row: number, power: number): Piece =>
  ({ card, lane, side, row, power, id: side + card + row + lane })
const board = (...pieces: Piece[]): Battle => ({
  turn: 5, you: 8, rival: 8, deck: starter, enemyDeck: starter, pieces, intent: [],
})
const end = (b: Battle, move: Move | null = null) => resolve(b, move ? [move] : [], []).at(-1)!

describe('the five bridges', () => {
  it('sends a runner through in two turns and a walker in four, adding power only once', () => {
    let b = board(piece('ox', 1, 'you', 0, 4), piece('hare', 3, 'rival', 3, 3))
    for (let i = 1; i <= 4; i++) {
      b = { ...b, ...end(b) }
      expect([b.you,b.rival]).toEqual([i < 2 ? 8 : 3, i < 4 ? 8 : 2])
    }
    expect(b.pieces).toHaveLength(0)
  })

  it('stops after a clash and follows an ally that has moved ahead', () => {
    const fox = piece('fox', 0, 'you', 0, 4)
    const target = piece('frog', 0, 'rival', 1, 2)
    expect(end(board(fox,target)).pieces).toEqual([{ ...fox, power: 2, row: 1 }])
    expect(end(board(fox,{ ...target, row: 2 })).pieces).toEqual([{ ...fox, power: 4, row: 2 }])
    expect(end(board(fox,{ ...target, side: 'you' })).pieces[0]).toEqual({...fox,row:1})
    expect(end(board(fox,piece('wall',0,'you',1,4))).pieces[0]).toEqual(fox)
    expect(end(board(fox,{ ...target, power: 4 })).pieces).toEqual([])
  })

  it('resolves the worked example, including range, the stationary tower and a two-lane threat', () => {
    const tower = piece('tower',2,'you',0,3)
    const b = board(tower,piece('ox',3,'you',2,6),piece('fox',1,'rival',1,4))
    b.you = 4
    b.intent = [play('panda',3,3)]
    const defended = end(b,play('panda',1))
    expect(defended.you).toBe(4)
    expect(defended.pieces).toContainEqual(tower)
    expect(defended.pieces.find(p => p.card === 'panda')).toMatchObject({ side:'you',row:1,power:1 })
    const race = end(b,play('hare',4))
    // The gate is directly ahead on step two. The Fox leaves the tower alone.
    expect(race.you).toBe(1)
    expect(race.pieces.map(p => [p.card,p.row,p.power])).toEqual([['tower',0,3],['ox',3,2],['hare',2,6]])
    expect(end({ ...b, ...race, intent:[] }).rival).toBe(0)
    expect(b.pieces[2].power).toBe(4)
  })

  it('limits a tower to one shot within one space, using nearest row, then same lane, then A to E', () => {
    const b = board(piece('tower',2,'you',0,3),piece('ox',1,'rival',1,3),piece('fox',2,'rival',1,2),
      piece('moth',3,'rival',1,2),piece('hare',0,'rival',0,4))
    expect(resolve(b,[],[])[1].pieces.map(p => p.power)).toEqual([3,3,1,2,4])
    b.pieces[1].row = 0
    expect(resolve(b,[],[])[1].pieces.map(p => p.power)).toEqual([3,2,2,2,4])
    const distant = board(piece('tower',2,'you',0,3),piece('ox',1,'rival',2,3))
    expect(resolve(distant,[],[]).some(f => f.label.startsWith('Tower'))).toBe(false)
    expect(end(distant).pieces[1]).toMatchObject({ power: 5, row: 1 })
    expect(end(board(piece('tower',2,'you',0,3),piece('fox',2,'rival',1,3))).pieces[0])
      .toMatchObject({card:'tower',power:1,row:0})
  })

  it('enforces deployment, cycling and forced passes', () => {
    const b = board(piece('tower',2,'you',0,3))
    b.deck = ['tower','ox',...starter.filter(c => c !== 'tower' && c!=='ox')]
    expect(legal(b,'you')).toHaveLength(12)
    expect(() => takeTurn(b,[play('tower',0)],[])).toThrow()
    expect(() => takeTurn(b,[play('ox',2)],[])).toThrow()
    expect(() => takeTurn(b,[],[])).toThrow()
    expect(takeTurn(b,[play('ox',0)],[]).next.deck.at(-1)).toBe('ox')
    const blocked = board(...Array.from({length:5},(_,lane) => piece('frog',lane,'rival',0,1)))
    expect(takeTurn(blocked,[],[]).next.you).toBe(3)
  })

  it('applies level 2 to the player only, including the rotating light and conditional bonuses', () => {
    const b = board(piece('ox',1,'rival',3,4),piece('frog',0,'you',2,2))
    b.you = 3
    const cases: [Card, number, number][] = [
      ['panda',1,4],['ox',0,5],['moth',4,4],['heron',0,4],['fox',2,3],['frog',1,3],['bear',1,7],['lynx',1,5],['hare',4,4],['tower',4,3],
    ]
    for (const [card,lane,power] of cases) {
      const move = play(card,lane)
      expect(deployment(b,move,'you',[]).power).toBe(power)
      expect(deployment(b,move,'you',roster).power).toBe(power+1)
      expect(deployment(b,move,'rival',roster)).toEqual(deployment(b,move,'rival',[]))
    }
  })

  it('finishes simultaneous lethal damage as a draw and decides turn eight on health', () => {
    const b = board(piece('ox',0,'you',3,9),piece('fox',4,'rival',1,8))
    expect(result(takeTurn(b,[play('panda',1)],[]).next)).toBe('Draw')
    expect(result({...board(),turn:9,rival:5})).toBe('Victory')
    expect(result({...board(),turn:9,you:5})).toBe('Defeat')
  })

  it('deploys across the entire surviving front but protects both enemy home rows', () => {
    const b = board(piece('ox',2,'you',3,1),piece('panda',1,'rival',0,2))
    expect(front(b,'you')).toBe(2)
    expect(front(b,'rival')).toBe(1)
    const mine = legal(b,'you')
    expect(mine).toContainEqual(play('panda',4,2))
    expect(mine).toContainEqual(play('panda',1,1))
    expect(mine.some(m=>m.row===3 || sameTile(m,b.pieces[1]))).toBe(false)
    expect(legal(b,'rival').some(m=>m.row===0)).toBe(false)
    expect(legal(b,'rival')).toContainEqual(play('panda',4,1))
    expect(()=>takeTurn(b,[play('panda',4,3)],[])).toThrow()
    b.pieces.shift()
    expect(front(b,'you')).toBe(0)
    expect(()=>takeTurn(b,[play('panda',4,1)],[])).toThrow()
    b.pieces.push(piece('tower',4,'you',1,3))
    expect(front(b,'you')).toBe(1)
  })

  it('opens the next row only after movement, then retreats when the leader dies', () => {
    const b = board()
    expect(()=>takeTurn(b,[play('hare',0),play('frog',2,1)],[])).toThrow()
    const push = takeTurn(b,[play('hare',0)],[]).next
    expect(front(push,'you')).toBe(2)
    push.intent = [play('ox',0,3)]
    const after = takeTurn(push,[play('tower',1)],[]).next
    expect(front(after,'you')).toBe(0)
    expect(after.pieces.filter(p=>p.side==='you').map(p=>p.card)).toEqual(['tower'])
  })

  it('charges the whole order, rotates every card once and never spends twice on a square or card', () => {
    const b = board(piece('panda',0,'you',1,3))
    b.turn = 2
    expect(supply(1)).toBe(2)
    expect(supply(2)).toBe(3)
    expect(supply(8)).toBe(7)
    const orders = [play('panda',2,1),play('frog',0)]
    expect(remaining(b.turn,orders)).toBe(0)
    expect(legal(b,'you',orders)).toEqual([])
    const {next,frames} = takeTurn(b,orders,[])
    expect(frames[0].pieces).toHaveLength(3)
    expect(next.deck.slice(-2)).toEqual(['panda','frog'])
    expect(remaining(next.turn,[])).toBe(4)
    expect(()=>takeTurn(b,[play('tower',1),play('panda',2)],[])).toThrow()
    expect(()=>takeTurn(b,[play('frog',1),play('panda',1)],[])).toThrow()
    expect(()=>takeTurn(b,[play('frog',1),play('frog',2)],[])).toThrow()
    b.intent=[play('panda',2,1)]
    expect(()=>takeTurn(b,orders,[])).toThrow()
  })

  it('offers two opening choices even with all six costly cards in the deck', () => {
    const team = [...roster.filter(c=>cards[c].cost>2).slice(0,6),'tower','frog'] as Card[]
    for (let i=0;i<50;i++) {
      const b = deal(Math.random,team)
      expect(new Set(legal(b,'you').map(m=>m.card)).size).toBe(2)
      b.turn=5
      b.deck=['lynx',...team.filter(c=>c!=='lynx')]
      expect(legal(b,'you')).toContainEqual(play('lynx',1))
    }
  })

  it('checks conditional bonuses relative to the chosen row and never double pays for a crossing', () => {
    const b = board(piece('ox',2,'you',1,3),piece('frog',0,'rival',1,1))
    expect(deployment(b,play('heron',2,2),'you',[]).power).toBe(2)
    expect(deployment(b,play('panda',0,2),'you',[]).power).toBe(2)
    expect(end(b,play('hare',3,2)).rival).toBe(6)
  })

  it('replaces one unplaced card and preserves every other order until marching',()=>{
    const b = board()
    const orders = [play('panda',1)]
    const redrawn = discard(b,'hare',orders)
    expect(redrawn.deck.slice(0,4)).toEqual(['panda','frog','tower',b.deck[4]])
    expect(redrawn.deck.at(-1)).toBe('hare')
    expect(redrawn.intent).toEqual(b.intent)
    expect(()=>discard(redrawn,'frog',orders)).toThrow()
    expect(()=>discard(b,'panda',orders)).toThrow()
    expect(()=>discard(b,'lynx',[])).toThrow()
    expect(takeTurn(redrawn,orders,[]).next.discarded).toBeUndefined()
  })

  it('stacks the Tea House with Monkey and light only on later arrivals',()=>{
    const b = board(piece('tea',3,'you',0,2))
    expect(deployment(b,play('monkey',4),'you',[]).power).toBe(5)
    expect(deployment(b,play('wall',4),'you',[]).power).toBe(6)
    const both = resolve(board(),[play('tea',3),play('monkey',4)],[])[0]
    expect(both.pieces[1].power).toBe(2)
    expect(end(b).pieces[0].row).toBe(0)
  })

  it('applies special abilities before movement and respects blocked slides',()=>{
    const wall = piece('wall',1,'rival',1,6)
    expect(end(board(wall),play('boar',1)).pieces).toEqual([])
    expect(end(board({...wall,power:3}),play('boar',1)).pieces[0]).toMatchObject({row:1,power:3})
    const foe = piece('hare',0,'rival',2,2)
    expect(end(board(foe),play('crane',0)).pieces.map(p=>p.card)).toEqual(['crane'])
    const ally = piece('ox',0,'you',1,3)
    expect(end(board(ally),play('otter',3)).pieces[0].lane).toBe(1)
    expect(end(board(ally,{...wall,side:'you'}),play('otter',3)).pieces[0].lane).toBe(0)
  })

  it('matches the preview to the last frame without changing the position',()=>{
    const b=deal()
    const before=JSON.stringify(b)
    const orders=legal(b,'you').slice(0,1)
    const preview=resolve(b,orders,[]).at(-1)!
    expect(takeTurn(b,orders,[]).next.pieces).toEqual(preview.pieces)
    expect(JSON.stringify(b)).toBe(before)
  })

  it('plays complete seeded matches without overlapping pieces or invalid board states', () => {
    let seed = 217
    const random = () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0)/4294967296)
    for (let i=0; i<150; i++) {
      let b = deal(random)
      while (!result(b)) {
        const enemy: Move[] = []
        for (const m of b.intent) {
          expect(legal(b,'rival',enemy)).toContainEqual(m)
          enemy.push(m)
        }
        const orders: Move[] = []
        for (;;) {
          const options = legal(b,'you',orders)
          if (!options.length) break
          orders.push(options[Math.floor(random()*options.length)])
        }
        expect(remaining(b.turn,orders)).toBeGreaterThanOrEqual(0)
        b = takeTurn(b,orders,i%2 ? [] : roster,random).next
        expect(new Set(b.pieces.map(p => p.row*5+p.lane)).size).toBe(b.pieces.length)
        expect(b.pieces.every(p=>p.row>=0 && p.row<=3 && p.power>0)).toBe(true)
        expect(new Set(b.deck).size).toBe(8)
        expect(b.turn).toBeLessThanOrEqual(maxTurns+1)
      }
      expect(() => takeTurn(b,[],[])).toThrow()
    }
  })
})
