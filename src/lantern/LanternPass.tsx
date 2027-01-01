import { useCallback, useEffect, useRef, useState } from 'react'
import { getDB, rateWordFsrs } from '../db'
import { supabase } from '../supabaseSync'
import { syncEvent, syncGame, type Conflict, type SyncResult } from './cloud'
import { lanternProgress } from './progress'
import { reviewSet } from './queue'
import { recoveryKey, scoped } from './reviews'
import { ink, turns, type GameStore } from './session'
import { loadLocal, validateSnapshot, type Snapshot } from './snapshot'
import type { StudyProps } from './study'
import Game from './Game'

function describe({save,reviews,daily}:Snapshot) {
  const p={...save,reviews,daily}
  return reviews+' reviews · '+ink(p)+' Ink · '+turns(p)+' turns · '+save.wins+' wins · '+save.levels.length+' upgrades · round '+Math.min(save.battle.turn,8)
}

function download(snapshot:Snapshot) {
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify({lantern:snapshot})],{type:'application/json'}))
  link.download='lantern-pass-'+new Date().toISOString().slice(0,10)+'.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

export default function LanternPass(props: StudyProps & { owner:string; onExit: () => void }) {
  const {owner}=props
  const signed=owner!=='guest'
  const [status,setStatus]=useState(signed?'Checking':'Local')
  const [refresh,bump]=useState(0)
  const [conflict,setConflict]=useState<Conflict>()
  const [recovery,setRecovery]=useState<Snapshot>()
  const [message,setMessage]=useState('')
  const dialog=useRef<HTMLDialogElement>(null)
  const sync=useCallback(async (choice?:Conflict & {keep:'device'|'cloud'})=>{
    if (!signed || !supabase) return
    if (!navigator.onLine) { setStatus('Offline'); return }
    setStatus('Saving')
    try {
      await syncGame(supabase,owner,choice)
    } catch {
      setStatus('Retry')
    }
  },[owner,signed])

  const open=useCallback(async()=>{
    if (!dialog.current?.open) dialog.current?.showModal()
    const old=await (await getDB()).get('settings',scoped(recoveryKey,owner))
    setRecovery(old?validateSnapshot(old):undefined)
  },[owner])

  useEffect(()=>{
    const updated=(event:Event)=>{
      const detail=(event as CustomEvent<{owner:string;result:SyncResult}>).detail
      if (detail.owner!==owner) return
      const result=detail.result
      if (result.status==='updated') bump(n=>n+1)
      if (result.status==='conflict') {
        setStatus('Choose save')
        setConflict(result.conflict)
        void open()
      } else {
        setStatus(result.status==='pending'?'Retry':'Saved')
        setConflict(undefined)
        if (dialog.current?.open) void open()
      }
    }
    const check=()=>void sync()
    const offline=()=>setStatus('Offline')
    window.addEventListener(syncEvent,updated)
    window.addEventListener('focus',check)
    window.addEventListener('online',check)
    if (signed) window.addEventListener('offline',offline)
    check()
    return ()=>{
      window.removeEventListener(syncEvent,updated)
      window.removeEventListener('focus',check)
      window.removeEventListener('online',check)
      window.removeEventListener('offline',offline)
    }
  },[open,owner,signed,sync])

  const store=useCallback<GameStore>(async change=>{
    const state=await lanternProgress(change,owner)
    if (change) void sync()
    return state
  },[owner,sync])
  const control=<>
    <button className="lp-save-status" aria-label={'Game saves · '+status} onClick={()=>void open()}>{status}</button>
    <dialog className="lp-storage" ref={dialog} aria-label="Game saves" onKeyDown={event=>event.stopPropagation()}>
      <h2>Game saves</h2>
      {conflict ? <>
        <p>Both copies changed. Choose the game to keep on both devices. The other copy stays here for recovery. The two balances won’t be added together.</p>
        {(['device','cloud'] as const).map(keep=><button key={keep} disabled={status==='Saving'}
          onClick={()=>void sync({...conflict,keep})}>
          Keep {keep==='device'?'this device':'cloud save'}
          <small>{describe(conflict[keep].snapshot)}</small>
        </button>)}
      </> : <p>{!signed?'Saved on this device. Sign in from Settings to sync across devices.':
        status==='Saved'?'Saved on this device and in your account.':
        status==='Offline'?'Saved here. Sync resumes when you reconnect.':
        status==='Retry'?'Saved here. Cloud sync is pending. Check your connection and try again.':'Checking your cloud save…'}</p>}
      {signed && <button onClick={()=>void sync()} disabled={status==='Saving'}>Sync now</button>}
      <button onClick={async()=>{
        const {snapshot}=await loadLocal(owner)
        if (snapshot) download(snapshot)
        else setMessage('Your first review or move will start a save.')
      }}>Download game backup</button>
      {recovery && <button onClick={()=>download(recovery)}>Download previous game<small>{describe(recovery)}</small></button>}
      <p>Restore a downloaded copy in Settings → JSON backup.</p>
      {message && <p role="status">{message}</p>}
      <button className="lp-primary" onClick={()=>dialog.current?.close()}>Back to game</button>
    </dialog>
  </>
  return <Game {...props} store={store} saveControl={control} refreshToken={refresh}
    loadReviews={count => reviewSet(props,count)}
    rateReview={async(attempt,rating,seconds) => {
      const word=await rateWordFsrs(attempt.before.id,rating,{
        source:'flashcards', sessionId:'lantern:' + attempt.id, lantern:attempt, lanternOwner:owner, seconds,
      })
      if (word && !attempt.correcting) void sync()
      return word
    }}/>
}
