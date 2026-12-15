import {lazy,Suspense,useEffect,useState} from 'react'
import {loadBundledEntry,type CatalogEntry} from './bundledLibrary'
import type {ChinesePackage} from './animation/package'
import './game.css'

const Rehearsal=lazy(()=>import('./animation/shared/components/ConversationRehearsal'))
type Comparison={script:string;characters?:ChinesePackage['assets']['characters'];staticActors?:string[];omitActors?:string[];releaseProfiles?:Record<string,string|null>;backgroundStages?:Record<string,NonNullable<ChinesePackage['assets']['backgrounds'][string]['stage']>>}

export default function EpisodeRehearsal({entry,silent=false}:{entry:CatalogEntry;silent?:boolean}){
 const [pack,setPack]=useState<ChinesePackage>(),[baseline,setBaseline]=useState<ChinesePackage>()
 const [error,setError]=useState(''),[comparisonError,setComparisonError]=useState('')
 useEffect(()=>{
  const task=new AbortController()
  async function load(){
   const release=await loadBundledEntry(entry,{signal:task.signal})
   if(task.signal.aborted)return
   setPack(release.pack)
   const path=entry.cinematic?.baseline
   if(!path||silent)return
   try{
    if(!/^stories\/animated\/rehearsals\/[a-z0-9-]+\.json$/.test(path))throw Error('Invalid baseline path')
    const response=await fetch(import.meta.env.BASE_URL+path,{signal:task.signal})
    if(!response.ok)throw Error('Baseline unavailable')
    const base=await response.json() as Comparison
    if(typeof base.script!=='string')throw Error('Invalid baseline script')
    const characters={...release.pack.assets.characters,...base.characters}
    for(const id of base.staticActors||[]){
     if(!Object.prototype.hasOwnProperty.call(release.pack.assets.characters,id))throw Error('Unknown comparison character')
     const actor={...release.pack.assets.characters[id]}
     delete actor.rig
     characters[id]=actor
    }
    for(const id of base.omitActors??[])delete characters[id]
    for(const [id,profile] of Object.entries(base.releaseProfiles??{})){
     if(!characters[id]?.rig)throw Error('Unknown comparison rig')
     const actor={...characters[id],rig:{...characters[id].rig}}
     if(profile===null)delete actor.rig.performanceProfile
     else actor.rig.performanceProfile=profile
     characters[id]=actor
    }
    const backgrounds={...release.pack.assets.backgrounds}
    for(const [id,stage] of Object.entries(base.backgroundStages??{})){
     if(!backgrounds[id])throw Error('Unknown comparison set')
     backgrounds[id]={...backgrounds[id],stage}
    }
    if(!task.signal.aborted)setBaseline({...release.pack,script:base.script,assets:{...release.pack.assets,characters,backgrounds}})
   }catch{if(!task.signal.aborted)setComparisonError('The comparison could not load. The current production can still be rehearsed.')}
  }
  void load().catch(()=>{if(!task.signal.aborted)setError('The episode could not open. Reload to try again.')})
  return ()=>task.abort()
 },[entry,silent])
 return <div className="game-page">
  {!silent&&<a href={'?episode='+encodeURIComponent(entry.id)}>Back to the episode</a>}
  {comparisonError&&<p role="status">{comparisonError}</p>}
  {pack?<Suspense fallback={<p>Opening rehearsal…</p>}><Rehearsal pack={pack} baseline={baseline} silent={silent} comparisonLabel={entry.cinematic?.comparisonLabel}/></Suspense>:<p role="status">{error||'Opening rehearsal…'}</p>}
 </div>
}
