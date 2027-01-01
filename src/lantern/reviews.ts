import type { VocabWord } from '../types'

export const reviewCounter = 'lantern:reviews:v1'

export const dailyKey = 'lantern:daily:v1'
export const dailyGoal = 12
export const dailyPrize = 6
export interface Daily { day: string; count: number; bonus: number }

export function today(daily?: Daily, now = new Date()): Daily {
  const day = [now.getFullYear(),now.getMonth()+1,now.getDate()].join('-')
  return daily?.day===day ? daily : {day,count:0,bonus:daily?.bonus ?? 0}
}

export function earnReview(daily?: Daily, now = new Date()): Daily {
  const prior = today(daily,now)
  const count = prior.count+1
  return {...prior,count,bonus:prior.bonus+(count===dailyGoal ? dailyPrize : 0)}
}

// Corrections reuse the event and pre-review schedule. A scheduled repeat
// receives a new ID even if the scheduler offers the same word again.
export interface Attempt {
  id: string
  before: VocabWord
  correcting?: boolean
}

// Keep anonymous saves separate from each signed-in account. These unscoped
// names remain readable for installations that predate cloud saves.
export const saveKey = 'lantern:game:v1'
export const revisionKey = 'lantern:revision:v1'
export const recoveryKey = 'lantern:recovery:v1'
export const scoped = (key: string, owner = 'guest') => owner === 'guest' ? key : key + ':' + owner
export interface Revision { id: string; base?: string }
export interface SettingsStore {
  get(key:string): Promise<unknown>
  put(value:unknown,key:string): Promise<unknown>
  delete(key:string): Promise<void>
}

export async function markChanged(store: SettingsStore, owner: string) {
  const key = scoped(revisionKey,owner)
  const previous = await store.get(key) as Revision | undefined
  await store.put({id:crypto.randomUUID(),base:previous?.base},key)
}

// Move the pre-cloud save once, in the same transaction as the first read.
// Never attach an existing account's data to another login on this browser.
export async function adoptLegacy(store: SettingsStore, owner: string) {
  if (owner==='guest' || await store.get(scoped(saveKey,owner))) return
  if (await store.get(saveKey)===undefined && await store.get(reviewCounter)===undefined) return
  const metadata = await store.get('syncMetadata') as {userId?:string} | undefined
  // Pin the original identity before the app refreshes its sync metadata.
  const original=await store.get('lantern:legacy-owner') ?? metadata?.userId
  if (original && original!==owner) {
    await store.put(original,'lantern:legacy-owner')
    return
  }
  for (const key of [saveKey,reviewCounter,dailyKey,revisionKey,recoveryKey]) {
    const value = await store.get(key)
    if (value===undefined) continue
    await store.put(value,scoped(key,owner))
    await store.delete(key)
  }
  await store.delete('lantern:legacy-owner')
}
