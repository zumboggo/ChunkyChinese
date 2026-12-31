import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { getAllListeningEvents, getDB, getDashboardStats, getUserSettings, rateWordFsrs } from '../db'
import { applyFsrsRating } from '../scheduler'
import type { FsrsRating, VocabWord } from '../types'
import { cards, gateHealth, legal, result } from './battle'
import { lanternProgress, saveKey } from './progress'
import { ink, turns } from './session'
import { reviewSet } from './queue'
import { reviewCounter, type Attempt } from './reviews'

async function word(id: string): Promise<VocabWord> {
  const now = new Date().toISOString()
  const w: VocabWord = { id, word: '灯' + id, meaning: 'lamp', status: 'new', createdAt: now, updatedAt: now,
    seenCount: 0, correctCount: 0, wrongCount: 0, listenedSeconds: 0 }
  await (await getDB()).put('vocabWords',w)
  return w
}

function rate(a: Attempt, rating: FsrsRating = 'again', seconds = 7) {
  return rateWordFsrs(a.before.id, rating, { lantern: a, source: 'flashcards', sessionId: 'lantern:' + a.id, seconds })
}
const load = async () => (await lanternProgress()).progress

beforeEach(async () => {
  const db = await getDB()
  await Promise.all([db.clear('vocabWords'), db.clear('listeningEvents'), db.clear('settings')])
})

describe('Lantern Pass and the shared schedule', () => {
  it('awards one Ink for each honest rating and never for a regular flashcard', async () => {
    const regular = await word('regular')
    await rateWordFsrs(regular.id, 'easy', { source: 'flashcards' })
    expect(ink(await load())).toBe(0)
    for (const rating of ['again','hard','good','easy'] as const) {
      const before = await word(rating)
      const updated = await rate({before, id: 'event:' + rating},rating)
      expect(updated).toMatchObject(applyFsrsRating(before,rating,new Date(updated!.lastReviewedAt!)))
    }
    const saved = await load()
    expect([ink(saved),turns(saved),saved.reviews%3]).toEqual([4,1,1])
    expect((await getDashboardStats()).ranges.today.cardsReviewed).toBe(5)
  })

  it('retries once, replaces a rating in place and refuses to overwrite a newer review', async () => {
    const before = await word('lamp')
    const attempt = { before, id:'event:1' }
    const [first, retry] = await Promise.all([rate(attempt),rate(attempt)])
    expect(first).toEqual(retry)
    const corrected = await rate({...attempt,correcting:true},'easy',30)
    expect(corrected).toMatchObject(applyFsrsRating(before,'easy',new Date(first!.lastReviewedAt!)))
    expect(await getAllListeningEvents()).toMatchObject([{rating:'easy',seconds:7,timestamp:first!.lastReviewedAt}])
    expect((await load()).reviews).toBe(1)
    await expect(rate({...attempt,id:'event:2'})).rejects.toThrow('changed')
    const db = await getDB()
    await db.put('vocabWords',{...corrected!,lastReviewedAt:'2030-02-01T00:00:00.000Z'})
    await expect(rate({...attempt,correcting:true})).rejects.toThrow('changed')
    expect((await load()).reviews).toBe(1)
  })

  it('respects due dates, the daily new card allowance, and the selected review days', async () => {
    const words = await Promise.all(['a','b','c','d'].map(word))
    const settings = { ...await getUserSettings(), flashcardsPerDay: 2, flashcardReviewDays: 127 }
    const batch = await reviewSet({words,settings},3)
    expect(batch).toHaveLength(2)
    words[0] = (await rate(batch[0]))!
    expect(await reviewSet({words,settings},3)).toHaveLength(1)
    words[1] = (await rateWordFsrs('b','easy',{source:'flashcards'}))!
    expect(await reviewSet({words,settings},3)).toEqual([])
    words[0].fsrsDueAt = new Date(Date.now() - 60000).toISOString()
    expect((await reviewSet({words,settings},3)).map(a=>a.before.id)).toEqual(['a'])
    settings.flashcardReviewDays = 127 ^ (1 << new Date().getDay())
    expect(await reviewSet({words:words.slice(2),settings},3)).toEqual([])
  })

  it('persists partial progress, reserves a turn only on play and serializes simultaneous tabs', async () => {
    for (const id of ['a','b']) await rate({before: await word(id),id})
    const p = await load()
    expect([ink(p),turns(p)]).toEqual([2,0])
    const change = {version:p.version, action: { type:'play' as const,orders:legal(p.battle,'you').slice(0,1) }}
    await expect(lanternProgress(change)).rejects.toThrow('three')
    expect(await load()).toEqual(p)
    await rate({before: await word('c'),id:'c'})
    const attempts = await Promise.allSettled([lanternProgress(change),lanternProgress(change)])
    expect(attempts.map(a=>a.status).sort()).toEqual(['fulfilled','rejected'])
    const saved = await load()
    expect([ink(saved),turns(saved),saved.battle.turn]).toEqual([3,0,2])
    expect(await getAllListeningEvents()).toHaveLength(3)
  })

  it('keeps level 2 through rematches, with no double spends or upgrades mid-battle', async () => {
    const db = await getDB()
    await db.put('settings',36,reviewCounter)
    const train = {type:'level',card:'tower'} as const
    let p = (await lanternProgress({version:0,action:train})).progress
    expect([turns(p),ink(p)]).toEqual([12,24])
    await expect(lanternProgress({version:p.version,action:train})).rejects.toThrow('36 Ink')
    while (!result(p.battle)) {
      const move = legal(p.battle,'you')[0] ?? null
      p = (await lanternProgress({version:p.version,action:{type:'play',orders:move?[move]:[]}})).progress
      if (p.battle.turn===2) {
        await expect(lanternProgress({version:p.version,action:{...train,card:'fox'}})).rejects.toThrow('between')
      }
    }
    const next = (await lanternProgress({version:p.version,action:{type:'rematch'}})).progress
    expect(next).toMatchObject({matches:1,levels:['tower'],spent:p.spent,battle:{turn:1,pieces:[]}})
    expect(ink(next)).toBe(p.bounty?30:24)
  })

  it('keeps a legal hand and saves swaps without charging permanent Ink or rerolling the rival', async () => {
    const p = await load()
    const out = p.battle.deck[0]
    const swap = {type:'swap',out,into:'bear'} as const
    const next = (await lanternProgress({version:p.version,action:swap})).progress
    expect(next.battle.intent).toEqual(p.battle.intent)
    expect(next.battle.deck).not.toContain(out)
    expect(next.battle.deck).toContain('bear')
    expect(next.battle.deck.slice(0,4).filter(c=>cards[c].cost<=2).length).toBeGreaterThanOrEqual(2)
    expect(next.reviews).toBe(p.reviews)
    expect(await load()).toEqual(next)
    await expect(lanternProgress({version:next.version,action:swap})).rejects.toThrow('Swap')
    await (await getDB()).put('settings',3,reviewCounter)
    const march = { type:'play' as const,orders:legal(next.battle,'you').slice(0,1) }
    const after = (await lanternProgress({version:next.version,action:march})).progress
    await expect(lanternProgress({version:after.version,action:{type:'swap',out:'bear',into:out}})).rejects.toThrow('Swap')
  })

  it('upgrades an old single-order save once without erasing damage or earnings', async () => {
    const db = await getDB()
    const p = await load()
    await db.put('settings',12,reviewCounter)
    await db.put('settings',{...p,battle:{...p.battle,turn:2,you:6,rival:8,intent:{card:'ox',lane:1}}},saveKey)
    const next=await load()
    expect([next.battle.you,next.battle.rival,ink(next)]).toEqual([gateHealth-2,gateHealth,12])
    expect(Array.isArray(next.battle.intent)).toBe(true)
    expect(await load()).toEqual(next)
  })
  it('keeps a paid booster and a discard across reloads and rejects double spends',async()=>{
    await (await getDB()).put('settings',18,reviewCounter)
    const p=await load()
    const card=p.battle.deck[0]
    const draw={type:'discard',card,orders:[]} as const
    const next=(await lanternProgress({version:p.version,action:{...draw,orders:[]}})).progress
    expect(ink(next)).toBe(18)
    expect((await load()).battle.discarded?.out).toBe(card)
    await expect(lanternProgress({version:next.version,action:{...draw,orders:[]}})).rejects.toThrow()
    const bought=(await lanternProgress({version:next.version,action:{type:'pack'}})).progress
    const saved=await load()
    expect(saved.offer).toEqual(bought.offer)
    expect(ink(saved)).toBe(0)
    const claim={type:'claim',card:saved.offer![0]} as const
    const chosen=(await lanternProgress({version:saved.version,action:claim})).progress
    expect(chosen.collection).toEqual([claim.card])
    expect(ink(chosen)).toBe(0)
    await expect(lanternProgress({version:chosen.version,action:claim})).rejects.toThrow()
  })

  it('pays exactly one daily bonus after 12 Again ratings, including a corrected rating',async()=>{
    for (let i=0;i<12;i++) {
      const a={id:'event:'+i,before:await word(String(i))}
      await rate(a,'again')
      if (i===11) await rate({...a,correcting:true},'again')
    }
    const p=await load()
    expect(p.daily).toMatchObject({count:12,bonus:6})
    expect([p.reviews,ink(p),turns(p)]).toEqual([12,18,4])
  })
})
