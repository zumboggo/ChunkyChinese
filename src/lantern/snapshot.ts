import { getDB } from '../db'
import { gateHealth, isSpell, maxTurns, nextPrice, recruits, roster, trail, validTeam, type Card, type Move } from './battle'
import { lanternProgress } from './progress'
import { ink, owns, turns, type Save } from './session'
import {
  adoptLegacy, dailyKey, markChanged, recoveryKey, reviewCounter, revisionKey, saveKey, scoped, today,
  type Daily, type Revision, type SettingsStore,
} from './reviews'

export type Snapshot = { format: 1; save: Save; reviews: number; daily: Daily }
export type Local = { snapshot?: Snapshot; revision?: Revision }

const count = (n:number,max=Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n>=0 && n<=max
const cards = (v:Card[], pool=roster) => Array.isArray(v) && v.every(c=>pool.includes(c))
const unique = (v:unknown[]) => new Set(v).size===v.length
const tile = (m:Move) => m && roster.includes(m.card) && count(m.row,3) && count(m.lane,4)

// Both JSON files and cloud rows are untrusted. Reject broken boards and
// balances before writing any part of a backup into local storage.
export function validateSnapshot(input:unknown): Snapshot {
  const invalid = () => { throw new Error('Invalid Lantern Pass save. Your current game has been kept.') }
  if (!input || typeof input!=='object') return invalid()
  const {format,save:s,reviews,daily:d}=input as Snapshot
  if (format!==1 || !s?.battle || !d || !count(reviews) || !count(s.version) || !count(s.spent) ||
      !count(s.matches) || !count(s.wins,s.matches) || typeof d.day!=='string' || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(d.day) ||
      !count(d.count,reviews) || !count(d.bonus) || !cards(s.levels) || s.levels.length>roster.length*3 ||
      roster.some(c=>s.levels.filter(x=>c===x).length>3)) return invalid()
  const b=s.battle, owned=s.collection??[], offer=s.offer??[], cleared=s.cleared??[]
  if (!cards(owned,recruits) || !cards(offer,recruits) || offer.length>3 || !unique([...owned,...offer]) ||
      (s.goal!==undefined && (!owns(s,s.goal) || !nextPrice(s.goal,s.levels))) ||
      !Array.isArray(cleared) || !cleared.every(id=>trail.includes(id)) || !unique(cleared) ||
      (s.bounty!==undefined && !cleared.includes(s.bounty)) ||
      (s.teams!==undefined && (!s.teams || typeof s.teams!=='object' || !Object.keys(s.teams).every(k=>['1','2','3'].includes(k)))) ||
      ![b.deck,b.enemyDeck,...Object.values(s.teams??{})].every(team=>cards(team) && validTeam(team)) ||
      !count(b.turn,maxTurns+1) || !b.turn || !count(b.you,gateHealth) || !count(b.rival,gateHealth) ||
      (b.rivalId!==undefined && !trail.includes(b.rivalId)) || (b.first!==undefined && !['you','rival'].includes(b.first)) ||
      (b.discarded!==undefined && (!b.discarded || !b.deck.includes(b.discarded.out) || !b.deck.slice(0,4).includes(b.discarded.into))) ||
      !Array.isArray(b.intent) || b.intent.length>4 || !b.intent.every(m=>tile(m) && b.enemyDeck.includes(m.card)) ||
      !Array.isArray(b.pieces) || b.pieces.length>20 || !unique(b.pieces.map(p=>p?.id)) ||
      !b.pieces.every(p=>tile(p) && !isSpell(p.card) && typeof p.id==='string' && count(p.power) && p.power>0 &&
        ['rival','you'].includes(p.side) && (p.status===undefined || ['growth','poison'].includes(p.status))) ||
      !unique(b.pieces.map(p=>p.row*5+p.lane))) return invalid()
  const progress={...s,reviews,daily:d}
  if (ink(progress)<0 || turns(progress)<0 || JSON.stringify(input).length>50000) return invalid()
  return {format,save:s,reviews,daily:d}
}

export async function readLocal(store:SettingsStore, owner:string):Promise<Local> {
  const revision=await store.get(scoped(revisionKey,owner)) as Revision|undefined
  const save=await store.get(scoped(saveKey,owner)) as Save|undefined
  const reviews=Number(await store.get(scoped(reviewCounter,owner))??0)
  if (!save || (!save.version && !reviews && !save.spent && !save.matches && save.battle.turn===1)) return {revision}
  const daily=today(await store.get(scoped(dailyKey,owner)) as Daily|undefined)
  return {snapshot:{format:1,save,reviews,daily},revision}
}

export async function loadLocal(owner:string):Promise<Local> {
  // Background sync shouldn't start a random battle on an unused device.
  const db=await getDB()
  const probe=db.transaction('settings','readwrite')
  await adoptLegacy(probe.store,owner)
  const save=await probe.store.get(scoped(saveKey,owner)) as Save|undefined
  const earned=await probe.store.get(scoped(reviewCounter,owner))
  await probe.done
  if (!save && !earned) return {}
  if (!save || !Array.isArray(save.battle.intent)) await lanternProgress(undefined,owner)
  const tx=db.transaction('settings','readwrite')
  const local=await readLocal(tx.store,owner)
  if (local.snapshot && !local.revision) {
    local.revision={id:crypto.randomUUID()}
    await tx.store.put(local.revision,scoped(revisionKey,owner))
  }
  await tx.done
  return local
}

export async function replaceLocal(store:SettingsStore,owner:string,snapshot:Snapshot,cloudId?:string) {
  const current=await readLocal(store,owner)
  if (current.snapshot && !cloudId) await store.put(current.snapshot,scoped(recoveryKey,owner))
  const {save,reviews,daily}=snapshot
  // Advance the local concurrency token, even on restore of an older game.
  const version=Math.max(save.version,(current.snapshot?.save.version??0)+1)
  await store.put({...save,version},scoped(saveKey,owner))
  await store.put(reviews,scoped(reviewCounter,owner))
  await store.put(daily,scoped(dailyKey,owner))
  if (cloudId) await store.put({base:cloudId,id:cloudId},scoped(revisionKey,owner))
  else await markChanged(store,owner)
}
