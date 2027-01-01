import type { SupabaseClient } from '@supabase/supabase-js'
import { getDB } from '../db'
import { recoveryKey, revisionKey, scoped, type Revision } from './reviews'
import { loadLocal, readLocal, replaceLocal, validateSnapshot, type Snapshot } from './snapshot'

export interface Row { revision:string; snapshot:Snapshot }
export interface CloudStore {
  read():Promise<Row|undefined>
  write(row:Row, expected?:string):Promise<boolean>
}
export type Conflict = { device:Row; cloud:Row }
type Choice = Conflict & {keep:'device'|'cloud'}
export type SyncResult = {status:'synced'|'updated'|'pending'} | {status:'conflict'; conflict:Conflict}
export const syncEvent='lantern-sync'

function remote(client:SupabaseClient,owner:string):CloudStore {
  const table=()=>client.from('lantern_saves')
  return {
    async read() {
      const {data,error}=await table().select('revision,snapshot').eq('user_id',owner).maybeSingle()
      if (error) throw error
      return data??undefined
    },
    async write(row,expected) {
      const query=expected
        ? table().update(row).eq('user_id',owner).eq('revision',expected)
        : table().insert({...row,user_id:owner})
      const {data,error}=await query.select('revision').maybeSingle()
      if (error?.code==='23505') return false
      if (error) throw error
      return data?.revision===row.revision
    },
  }
}

// Network requests happen outside IndexedDB transactions. Re-read the head
// before applying any response so a review or a move made in flight survives.
export async function reconcile(owner:string,cloud:CloudStore,choice?:Choice):Promise<SyncResult> {
  const pending={status:'pending'} as const
  const before=await loadLocal(owner)
  const other=await cloud.read()
  if (other) other.snapshot=validateSnapshot(other.snapshot)
  const {revision,snapshot}=before
  const device=revision && snapshot ? {revision:revision.id,snapshot}:undefined
  const changed=revision && revision.base!==revision.id
  const diverged=other && device && changed && revision.base!==other.revision && revision.id!==other.revision
  if (diverged && device && other && (choice?.device.revision!==device.revision || choice.cloud.revision!==other.revision)) {
    return {status:'conflict', conflict:{device,cloud:other}}
  }
  if (!device && !other) return {status:'synced'}
  if (other && other.revision===revision?.base && !changed) return {status:'synced'}
  const db=await getDB()
  const pull=other && (!device || (!changed && other.revision!==revision?.id) || (diverged && choice?.keep==='cloud'))
  if (pull && other) {
    const tx=db.transaction('settings','readwrite')
    const current=await readLocal(tx.store,owner)
    if (current.revision?.id!==revision?.id) return pending
    if (diverged) await tx.store.put(current.snapshot,scoped(recoveryKey,owner))
    await replaceLocal(tx.store,owner,other.snapshot,other.revision)
    await tx.done
    return {status:'updated'}
  }
  if (!device) return pending
  if (other?.revision!==device.revision) {
    validateSnapshot(device.snapshot)
    if (diverged) await db.put('settings',other?.snapshot,scoped(recoveryKey,owner))
    if (!await cloud.write(device,other?.revision)) return pending
  }
  const tx=db.transaction('settings','readwrite')
  const key=scoped(revisionKey,owner)
  const current=await tx.store.get(key) as Revision|undefined
  if (!current || current.base!==revision?.base) return pending
  await tx.store.put({...current,base:device.revision},key)
  await tx.done
  return current.id===device.revision?{status:'synced'}:pending
}

const jobs=new Map<string,Promise<SyncResult>>()
export function syncGame(client:SupabaseClient,owner:string,choice?:Choice) {
  const existing=jobs.get(owner)
  // A second request may represent a review made after the first read.
  // Queue it behind the pending request instead of treating it as synced.
  const task=(async()=>{
    if (existing) await existing.catch(()=>{})
    const store=remote(client,owner)
    let result=await reconcile(owner,store,choice)
    for(let n=0;n<2 && result.status==='pending';n++) result=await reconcile(owner,store)
    window.dispatchEvent(new CustomEvent(syncEvent,{detail:{owner,result}}))
    return result
  })().finally(()=>{if(jobs.get(owner)===task) jobs.delete(owner)})
  jobs.set(owner,task)
  return task
}
