import {lazy,Suspense,useEffect,useRef,useState} from 'react'
import {bundledCatalog,loadBundledEntry} from './bundledLibrary'
import EpisodePlayback from './animation/EpisodePlayback'
import type {StoryProgress} from './animation/StoryPlayback'
import {progressForRelease,saveProgress,type Release} from './animation/storage'
import {compileStory,replayStory} from './animation/shared/engine/story-engine.js'
import EpisodeOfflineButton from './EpisodeOfflineButton'
import App from '../App'
const Rehearsal=lazy(()=>import('./EpisodeRehearsal'))
const Benchmark=lazy(()=>import('./EpisodeBenchmark'))
import {useGameNavigation} from './useGameNavigation'
import './game.css'
import './night-cinema.css'

/** A cinematic series link enters the normal Game reader and its account bookmark.
 * Standalone practices retain their independent local bookmark.
 */
export default function PublicEpisode({id}:{id:string}){
 const entry=bundledCatalog.find(item=>item.id===id)
 if(entry?.cinematic){
  const params=new URLSearchParams(location.search)
  if(params.get('benchmark')==='1'&&entry.cinematic.benchmark?.length)return <Suspense fallback={<p>Opening motion test…</p>}><Benchmark entry={entry}/></Suspense>
  const silent=!!entry.cinematic.screening&&params.get('screening')==='1'
  if(silent||params.get('rehearsal')==='1'){
   return <Suspense fallback={<p>Opening rehearsal…</p>}><Rehearsal entry={entry} silent={silent}/></Suspense>
  }
  return <App/>
 }
 return <PracticeEpisode id={id}/>
}
function PracticeEpisode({id}:{id:string}){
 const root=useRef<HTMLElement>(null)
 useGameNavigation(root)
 const [session,setSession]=useState<{release:Release;initial?:StoryProgress}|null>(null)
 const [error,showError]=useState(''),[reload,refresh]=useState(0)
 const identity='public-practice'
 const entry=bundledCatalog.find(item=>item.id===id&&item.category==='practice')
 useEffect(()=>{
  let active=true
  if(!entry){showError('This practice episode is unavailable.');return}
  async function open(){
   const release=await loadBundledEntry(entry!)
   let initial=await progressForRelease(identity,release).catch(()=>undefined)
   if(initial){
    try {
     const {story}=compileStory(release.pack.script,release.pack.assets)
     if(!story)throw Error('Invalid episode')
     replayStory(story,initial.steps,initial.seed)
    }catch{initial=undefined}
   }
   if(active)setSession({release,initial})
  }
  void open().catch(e=>{if(active)showError(e instanceof Error?e.message:'Episode download failed.')})
  return ()=>{active=false}
 },[entry,reload])
 const [run,setRun]=useState(0),[saveWarning,setSaveWarning]=useState('')
 function restart(){
  if(!session)return
  const saved={steps:[],quizzes:[],seed:1}
  void saveProgress(identity,id,saved).catch(()=>{})
  setSession({...session,initial:saved});setRun(old=>old+1)
 }
 if(error||!session)return <main ref={root} className="game-page"><h1>Mandarin practice</h1><p role="status">{error||'Opening the episode…'}</p>{error&&<button onClick={()=>{showError('');refresh(n=>n+1)}}>Try again</button>}</main>
 return <main ref={root} className="game-page story-studio game-playing" aria-label="Mandarin practice">
  {saveWarning&&<p role="status">{saveWarning}</p>}
  <EpisodePlayback key={run} pack={session.release.pack} intro={session.release.intro} initial={session.initial} onRestartEpisode={restart}
   offlineControl={entry&&<EpisodeOfflineButton entry={entry}/>}
   onProgress={p=>{void saveProgress(identity,id,p).catch(()=>setSaveWarning('Your browser could not save this position. You can continue reading here.'))}}
   onBack={()=>location.assign(import.meta.env.BASE_URL)} preferencesKey="story2:public-practice:display"/>
 </main>
}
