import {useEffect,useState} from 'react'
import {bundledCatalog,type CatalogEntry} from './bundledLibrary'
import type {ChinesePackage} from './animation/package'
import EpisodeMotionBenchmark from './animation/shared/components/EpisodeMotionBenchmark'
import './game.css'

type Sample={pack:ChinesePackage;labels:string[]}

export default function EpisodeBenchmark({entry}:{entry:CatalogEntry}){
 const [loaded,setLoaded]=useState<{samples:Sample[];loadMs:number}>()
 const [error,setError]=useState(false)
 useEffect(()=>{
  const task=new AbortController(),start=performance.now()
  // The diagnostic loads only its declared immutable episodes and never opens a reader attempt.
  async function load(){
   const samples=await Promise.all((entry.cinematic?.benchmark??[]).map(async spec=>{
    const asset=bundledCatalog.find(item=>item.id===spec.id)
    if(!asset||!asset.path.endsWith('.json'))throw Error('Missing benchmark episode')
    const response=await fetch(import.meta.env.BASE_URL+'stories/animated/'+asset.path,{signal:task.signal})
    if(!response.ok)throw Error('Episode unavailable')
    return {pack:await response.json() as ChinesePackage,labels:spec.labels}
   }))
   if(!task.signal.aborted)setLoaded({samples,loadMs:performance.now()-start})
  }
  void load().catch(()=>{if(!task.signal.aborted)setError(true)})
  return ()=>task.abort()
 },[entry])
 return <div className="game-page"><a href={'?episode='+encodeURIComponent(entry.id)}>Back to the episode</a>
  {loaded?<EpisodeMotionBenchmark {...loaded}/>:<p role="status">{error?'The motion test could not load. Reload to try again.':'Loading the two sample episodes…'}</p>}
 </div>
}
