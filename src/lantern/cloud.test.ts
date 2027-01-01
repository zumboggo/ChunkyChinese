import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { exportBackup, getDB, importBackup, rateWordFsrs } from '../db'
import { deal, legal, result, takeTurn, trail } from './battle'
import { lanternProgress } from './progress'
import { ink, turns, type Action } from './session'
import { recoveryKey, scoped } from './reviews'
import { loadLocal, validateSnapshot, type Snapshot } from './snapshot'
import { reconcile, type CloudStore, type Row } from './cloud'

const user='sample'
const progress=async (owner=user)=>(await lanternProgress(undefined,owner)).progress
async function act(action:Action,owner=user) {
  const {version}=await progress(owner)
  return (await lanternProgress({version,action},owner)).progress
}
let serial=0
async function review(count=1,owner=user) {
  const db=await getDB()
  for (let i=0;i<count;i++) {
    const id='word'+(++serial)
    const time=new Date().toISOString()
    const before={id,word:'灯',meaning:'light',status:'new' as const,createdAt:time,updatedAt:time,
      seenCount:0,correctCount:0,wrongCount:0,listenedSeconds:0}
    await db.put('vocabWords',before)
    await rateWordFsrs(id,'again',{source:'flashcards',sessionId:'lantern:'+id,lanternOwner:owner,lantern:{id,before}})
  }
}
class Remote implements CloudStore {
  row?:Row
  async read(){return structuredClone(this.row)}
  async write(row:Row,expected?:string) {
    if(this.row?.revision!==expected)return false
    this.row=structuredClone(row)
    return true
  }
}
// Two distinct local keyspaces connected to the same simulated account.
const phone='phone',laptop='laptop'
async function wipe() {
  const db=await getDB()
  await Promise.all([db.clear('settings'),db.clear('vocabWords'),db.clear('listeningEvents')])
}
beforeEach(wipe)

it('restores the audit scenario, including failed reviews, bonus, upgrades and board',async()=>{
  await review(12)
  const p=await act({type:'level',card:'panda'})
  const next=await act({type:'play',orders:legal(p.battle,'you').slice(0,1)})
  const backup=await exportBackup(user)
  await wipe()
  await importBackup(backup,user)
  const restored=await progress()
  expect(restored).toEqual(next)
  expect([restored.reviews,turns(restored),ink(restored),restored.battle.turn]).toEqual([12,3,6,2])
  expect(await (await getDB()).count('listeningEvents')).toBe(12)
})

it('keeps older backups compatible, rejects corrupt data and retains a recovery copy',async()=>{
  await review(40)
  await act({type:'saveTeam',slot:2})
  const bought=await act({type:'pack'})
  await act({type:'discard',card:bought.battle.deck[0],orders:[]})
  const backup=await exportBackup(user)
  await importBackup('{"settings":{}}',user)
  const broken=JSON.parse(backup)
  broken.lantern.save.battle.deck=[]
  await expect(importBackup(JSON.stringify(broken),user)).rejects.toThrow('Invalid Lantern')
  expect(await exportBackup(user)).toContain(bought.offer![0])
  await act({type:'claim',card:bought.offer![0]})
  await importBackup(backup,user)
  const old=await (await getDB()).get('settings',scoped(recoveryKey,user)) as Snapshot
  expect(old.save.collection).toEqual([bought.offer![0]])
  expect(await progress()).toMatchObject({offer:bought.offer,teams:bought.teams,battle:{discarded:{out:bought.battle.deck[0]}}})
})

it('adopts pre-cloud saves once and keeps accounts and guest play separate',async()=>{
  await review(3,'guest')
  await progress('guest')
  expect((await progress(user)).reviews).toBe(3)
  expect((await progress('different')).reviews).toBe(0)
  expect((await progress('guest')).reviews).toBe(0)
  expect((await progress(user)).reviews).toBe(3)
})

it('preserves offline moves across reload and syncs each direction exactly once',async()=>{
  const cloud=new Remote()
  await review(12,phone)
  await act({type:'level',card:'panda'},phone)
  await expect(reconcile(phone,{...cloud,read:async()=>{throw Error('offline')},write:async()=>false})).rejects.toThrow('offline')
  expect((await progress(phone)).levels).toEqual(['panda'])
  expect((await reconcile(phone,cloud)).status).toBe('synced')
  expect((await reconcile(laptop,cloud)).status).toBe('updated')
  const p=await progress(laptop)
  expect([p.reviews,ink(p),turns(p)]).toEqual([12,6,4])
  const after=await act({type:'play',orders:legal(p.battle,'you').slice(0,1)},laptop)
  await reconcile(laptop,cloud)
  await reconcile(phone,cloud)
  expect((await progress(phone)).battle).toEqual(after.battle)
  expect(turns(await progress(phone))).toBe(3)
  expect((await reconcile(phone,cloud)).status).toBe('synced')
})

it.each(['cloud','device'] as const)('keeps both divergent saves until an explicit choice of %s',async keep=>{
  const cloud=new Remote()
  await review(12,phone)
  await reconcile(phone,cloud)
  await reconcile(laptop,cloud)
  await act({type:'level',card:'ox'},phone)
  await act({type:'level',card:'panda'},laptop)
  await reconcile(phone,cloud)
  const result=await reconcile(laptop,cloud)
  if(result.status!=='conflict') throw Error('missing conflict')
  expect(cloud.row?.snapshot.save.levels).toEqual(['ox'])
  await reconcile(laptop,cloud,{...result.conflict,keep})
  await reconcile(phone,cloud)
  const chosen=keep==='cloud'?'ox':'panda'
  expect((await progress(phone)).levels).toEqual([chosen])
  expect((await progress(laptop)).levels).toEqual([chosen])
  expect(await (await getDB()).get('settings',scoped(recoveryKey,laptop))).toMatchObject({save:{levels:[keep==='cloud'?'panda':'ox']}})
})

it('does not overwrite a review made while a remote download was in flight',async()=>{
  const cloud=new Remote()
  await review(3,phone)
  await reconcile(phone,cloud)
  expect((await reconcile(laptop,{read:async()=>{await review(1,laptop);return cloud.read()},write:async()=>false})).status).toBe('pending')
  expect((await progress(laptop)).reviews).toBe(1)
  expect((await reconcile(laptop,cloud)).status).toBe('conflict')
})

it('retries a stale cloud write and a lost acknowledgement without duplicating credit',async()=>{
  const cloud=new Remote()
  await review(4)
  const stale:CloudStore={read:()=>cloud.read(),write:async()=>false}
  expect((await reconcile(user,stale)).status).toBe('pending')
  const lost:CloudStore={read:()=>cloud.read(),write:async row=>{await cloud.write(row);throw Error('connection lost')}}
  await expect(reconcile(user,lost)).rejects.toThrow('connection lost')
  await reconcile(user,cloud)
  expect(cloud.row?.snapshot.reviews).toBe(4)
  expect((await loadLocal(user)).revision?.base).toBe(cloud.row?.revision)
})

it('preserves an earlier login’s game when another account refreshes the sync metadata',async()=>{
  const db=await getDB()
  await review(6,'guest')
  await db.put('settings',{userId:phone},'syncMetadata')
  expect((await progress(laptop)).reviews).toBe(0)
  await db.put('settings',{userId:laptop},'syncMetadata')
  expect((await progress(phone)).reviews).toBe(6)
  expect((await progress(laptop)).reviews).toBe(0)
})

it('keeps a concurrent review pending until the next upload',async()=>{
  const cloud=new Remote()
  await review(3)
  const status=await reconcile(user,{read:()=>cloud.read(),write:async(row,expected)=>{
    await review()
    return cloud.write(row,expected)
  }})
  expect(status.status).toBe('pending')
  expect(cloud.row?.snapshot.reviews).toBe(3)
  expect((await progress()).reviews).toBe(4)
  expect((await reconcile(user,cloud)).status).toBe('synced')
  expect(cloud.row?.snapshot.reviews).toBe(4)
})

it('accepts game backups throughout each campaign battle, including final results',async()=>{
  await review(24)
  const snapshot=(await loadLocal(user)).snapshot!
  const fixed=()=>0.37
  for(const rival of trail){
    let battle=deal(fixed,undefined,rival)
    for(;;){
      const data={...snapshot,save:{...snapshot.save,battle,spent:battle.turn-1}}
      expect(validateSnapshot(JSON.parse(JSON.stringify(data)))).toEqual(data)
      if(result(battle)) break
      battle=takeTurn(battle,legal(battle,'you').slice(0,1),[],fixed).next
    }
  }
})

it('restores a pinned upgrade on another device and in a backup, including an unclaimed booster',async()=>{
  const cloud=new Remote()
  await review(32,phone)
  await act({type:'track',card:'hare'},phone)
  const before=await act({type:'pack'},phone)
  const backup=await exportBackup(phone)
  await reconcile(phone,cloud)
  await reconcile(laptop,cloud)
  expect(await progress(laptop)).toMatchObject({goal:'hare',offer:before.offer})
  await importBackup(backup,user)
  expect(await progress(user)).toMatchObject({goal:'hare',offer:before.offer})
  const invalid=JSON.parse(backup)
  invalid.lantern.save.goal='viper'
  await expect(importBackup(JSON.stringify(invalid),user)).rejects.toThrow('Invalid Lantern')
  expect((await progress(user)).goal).toBe('hare')
})
