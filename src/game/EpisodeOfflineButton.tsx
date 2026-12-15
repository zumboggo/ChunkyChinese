import {useEffect,useRef,useState} from 'react'
import type {CatalogEntry} from './bundledLibrary'
import {downloadEpisodes} from './episodeOffline'

export default function EpisodeOfflineButton({entry}:{entry:CatalogEntry}){
 const controller=useRef<AbortController|null>(null)
 const [status,setStatus]=useState<'idle'|'saving'|'saved'|'retry'>('idle')
 useEffect(()=>()=>controller.current?.abort(),[])
 async function download(){
  if(controller.current)return
  const task=new AbortController()
  controller.current=task
  setStatus('saving')
  try{
   const result=await downloadEpisodes(()=>{},task.signal,[entry],{includeLibraryArt:false})
   if(!task.signal.aborted)setStatus(result.failed.length?'retry':'saved')
  }catch{if(!task.signal.aborted)setStatus('retry')}
  finally{controller.current=null}
 }
 const label={idle:'Save for offline',saving:'Saving episode…',saved:'Saved for offline',retry:'Retry offline download'}[status]
 return <button disabled={status==='saving'||status==='saved'} onClick={()=>void download()} aria-live="polite">{label}</button>
}
