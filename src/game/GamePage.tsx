import {continuityScript,snapshotFromState,type ContinuitySnapshot} from './animation/continuity'
import {useEffect,useRef,useState,type CSSProperties} from 'react'
import {pinyin} from 'pinyin-pro'
import type {HotkeySettings,VocabWord} from '../types'
import {compileStory,replayStory,type StoryPackage} from './animation/shared/engine/story-engine.js'
import {read,releases,scope,write,publish,saveProgress,progressForRelease,seriesResume,type Release} from './animation/storage'
import {chineseTexts,download,exportPackage,importPackage,size,validateChinese,type ChinesePackage} from './animation/package'
import StoryPlayback,{type StoryProgress} from './animation/StoryPlayback'
import EpisodePlayback from './TrackedEpisode'
import BackgroundLibrary from './animation/shared/components/BackgroundLibrary'
import ActingLibrary from './animation/shared/components/ActingLibrary'
import SceneBeatLibrary from './animation/shared/components/SceneBeatLibrary'
import ChoiceWorkshop from './animation/shared/components/ChoiceWorkshop'
import LmsCast from './LmsCast'
import ChineseAngleRehearsal from './ChineseAngleRehearsal'
import EpisodeDownloads from './EpisodeDownloads'
import EpisodeLibrary, {nextEpisode} from './EpisodeLibrary'
import EpisodeOfflineButton from './EpisodeOfflineButton'
import {episodePreview} from './episodePreview'
import {bundledCatalog,bundledPreviews,loadBundledEntry,loadBundledLibrary} from './bundledLibrary'
import {useGameNavigation} from './useGameNavigation'
import './game.css'
import './night-cinema.css'
import './library-home.css'
export default function GamePage({identity,hotkeys,readerCompactText}:{identity:string;hotkeys:HotkeySettings;words:VocabWord[];readerCompactText:boolean}){
 const navigationRoot=useRef<HTMLElement>(null)
 const [textSize,setTextSize]=useState(()=>{try{const n=Number(localStorage.getItem(scope(identity)+'text-size'));return Number.isInteger(n)&&n>=0&&n<7?n:0}catch{return 0}})
 useGameNavigation(navigationRoot)
 const [demo,setDemo]=useState<ChinesePackage|null>(null),[pack,setPack]=useState<ChinesePackage|null>(null),[library,setLibrary]=useState<Release[]>([]),[bundled,setBundled]=useState<Release[]>(bundledPreviews),[status,setStatus]=useState('Opening story library…'),[studio,setStudio]=useState(false),[preview,setPreview]=useState(false),[playing,setPlaying]=useState<{release:Release;progress?:StoryProgress;playbackKey:string;inherited?:ContinuitySnapshot}|null>(null),[ready,setReady]=useState(false)
 useEffect(()=>{let active=true;void(async()=>{try{const [draft,items,cached]=await Promise.all([read<ChinesePackage>(scope(identity)+'draft'),releases(identity),read<ChinesePackage>('demo:gate:v1')]);let sample=cached;if(!sample){const r=await fetch(import.meta.env.BASE_URL+'stories/animated/gate-in-the-mist.json');if(!r.ok)throw Error('Could not load the demonstration.');sample=await r.json();await write('demo:gate:v1',sample)}if(active){setDemo(sample!);setPack(draft??sample!);setLibrary(items);setReady(true);setStatus('Stories and drafts stay on this device for your account.')}}catch(e){if(active)setStatus(String(e))}})();return()=>{active=false}},[identity])
 // Older catalog entries without summaries remain compatible; new releases ship metadata.
 useEffect(()=>{let active=true;void loadBundledLibrary(release=>{if(active)setBundled(items=>[...items.filter(item=>item.id!==release.id),release])},bundledCatalog.filter(e=>!e.summary));return()=>{active=false}},[])
 const [pebble,setPebble]=useState(false)
 const [opening,setOpening]=useState(false)
 const [playMessage,setPlayMessage]=useState('')
 const playbackSequence=useRef(0)
 async function completeRelease(release:Release){const entry=bundledCatalog.find(e=>e.id===release.id);return release.previewOnly&&entry?loadBundledEntry(entry):release}

 useEffect(()=>{if(!ready||!pack)return;const t=setTimeout(()=>{void write(scope(identity)+'draft',pack).then(()=>setStatus('Draft saved on this device.')).catch(e=>setStatus('Draft could not be saved: '+String(e)))},350);return()=>clearTimeout(t)},[pack,ready,identity])
 function edit(p:Partial<StoryPackage>){setPack(old=>old?{...old,...p}:old);setPreview(false)}
 async function play(release:Release,restart=false){if(opening)return;setOpening(true);setPlayMessage('Downloading episode… This may take up to two minutes on a slow connection. Please keep this page open.');setStatus('Opening episode…');try{release=await completeRelease(release);const saved=restart?undefined:await progressForRelease(identity,release);const progress:StoryProgress=saved??{steps:[],quizzes:[],seed:crypto.getRandomValues(new Uint32Array(1))[0]};if(!progress.attemptId){progress.attemptId=crypto.randomUUID();progress.partialTiming=progress.steps.length>0;}const c=compileStory(continuityScript(release.pack.script,release.pack.continuity,progress.continuity),release.pack.assets);if(!c.story||!Array.isArray(progress.quizzes)||progress.quizzes.some(q=>!Array.isArray(q)||q.length!==4||q.some(a=>!Number.isInteger(a)||a<0||a>3))||!Number.isInteger(progress.seed))throw Error('This saved attempt cannot be read. Restart the episode to begin again.');replayStory(c.story,progress.steps,progress.seed);await saveProgress(identity,release.id,progress,release);let inherited:ContinuitySnapshot|undefined;const prior=bundledCatalog.find(e=>e.id===release.pack.continuity?.sourceId);if(prior&&release.pack.continuity&&!progress.continuity){try{const savedPrior=await read<StoryProgress>(scope(identity)+'progress:'+prior.id);if(savedPrior){const previous=await loadBundledEntry(prior);const compiledPrior=compileStory(continuityScript(previous.pack.script,previous.pack.continuity,savedPrior.continuity),previous.pack.assets);inherited=snapshotFromState(release.pack.continuity,replayStory(compiledPrior.story,savedPrior.steps,savedPrior.seed),savedPrior.continuity)}}catch{/* Offline: manual recap remains available. */}}setPlaying({release,progress,inherited,playbackKey:String(++playbackSequence.current)});setStudio(false);setStatus('');setPlayMessage('')}catch(e){const message='Could not open this episode. '+(e instanceof Error?e.message:String(e));setStatus(message);setPlayMessage(message)}finally{setOpening(false)}}
 // Direct links enter the same attempt as a library selection, including signed-in readers.
 const requestedEpisode=useRef(new URLSearchParams(location.search).get('episode'))
 useEffect(()=>{
  const id=requestedEpisode.current
  if(!id||!bundledCatalog.some(entry=>entry.id===id&&entry.cinematic))return
  const release=bundled.find(item=>item.id===id)
  if(!release)return
  requestedEpisode.current=null
  void play(release)
 },[bundled])
 function backToLibrary(){
  setPlaying(null)
  const url=new URL(location.href)
  if(url.searchParams.has('episode')){
   url.searchParams.delete('episode');url.searchParams.delete('rehearsal')
   history.replaceState(history.state,'',url)
  }
 }
 const cinematicEntry=playing&&bundledCatalog.find(entry=>entry.id===playing.release.id&&entry.cinematic)
 const textSizeControl=(<><label className="game-text-size">Game text size <select aria-label="Game text size" value={textSize} onChange={e=>{const n=Number(e.target.value);setTextSize(n);try{localStorage.setItem(scope(identity)+'text-size',String(n))}catch{setStatus('Text size changed for this visit; device storage is unavailable.')}}}>{Array.from({length:7},(_,i)=><option key={i} value={i}>{i===0?'1 — Default':`${i+1} — ${100+i*15}%`}</option>)}</select></label>{<p className="cinema-chunk-help">X: choice A / continue · Y: choice B / replay audio · B: previous sentence · D-pad: scroll</p>}</>)
 const upcoming=playing?nextEpisode([...bundled,...library],playing.release):undefined
 const errors=pack?validateChinese(pack).errors:[]
 if(pebble)return <section className="game-page" aria-label="Pebble episodes"><button onClick={()=>setPebble(false)}>← Story library</button><iframe title="Pebble episode reader" data-pebble-identity={identity} src={`${import.meta.env.BASE_URL}pebble-reader.html`} style={{width:'100%',height:'calc(100dvh - 150px)',minHeight:500,border:0,borderRadius:16,marginTop:12}}/></section>
 return <section ref={navigationRoot} className={`game-page story-studio ${playing?'game-playing':studio?'':'game-library'}${readerCompactText?' game-compact-text':''}`} aria-label="Game" style={{'--game-text-scale':(1+textSize*.15)*(readerCompactText?0.5:1)} as CSSProperties}>{!playing&&<header><p className="game-kicker">CHINESE THROUGH STORIES</p><h1>{studio?'Episode studio':'Your story starts here'}</h1><p>{studio?'Write the adventure. Choose the cast. Test every turn.':'Immersive adventures with expressive characters, meaningful choices and replayable Mandarin.'}</p></header>}

 {studio&&<p className="game-controller-help">Controller: X choice A / continue · Y choice B / replay audio · B previous sentence · D-pad scroll · LB / RB previous / next control</p>}
 {!playing&&studio&&textSizeControl}
 <p role="status" className={!studio&&!playing&&!/could not|unavailable|error/i.test(status)?'library-quiet-status':undefined}>{status}</p>
 {playing?<><EpisodePlayback releaseId={playing.release.id} onBack={backToLibrary} offlineControl={cinematicEntry&&<><EpisodeOfflineButton key={cinematicEntry.id} entry={cinematicEntry}/><a href={'?episode='+cinematicEntry.id+'&rehearsal=1'}>Rehearse this conversation</a></>} inherited={playing.inherited} key={playing.playbackKey} onRestartEpisode={()=>void play(playing.release,true)} intro={bundledCatalog.find(entry=>entry.id===playing.release.id)?.intro??playing.release.intro} pack={playing.release.pack} initial={playing.progress} settingsContent={textSizeControl} releaseCategory={playing.release.category} preferencesKey={scope(identity)+'display'} nextEpisodePreview={upcoming?episodePreview(upcoming):undefined} onNextEpisode={upcoming?()=>void play(upcoming):undefined} hotkeys={hotkeys} onProgress={p=>{void saveProgress(identity,playing.release.id,p,playing.release).catch(e=>setStatus('Progress could not be saved: '+String(e)))}}/></>:<>

 {!studio?<><EpisodeLibrary displayControls={textSizeControl} resolveResume={(category,episodes)=>seriesResume(identity,category,episodes)} opening={opening} playMessage={playMessage} key={identity} preferencesKey={scope(identity)+'library'} items={[...bundled,...library]} onPlay={(r,restart)=>void play(r,restart)} onExport={r=>void completeRelease(r).then(loaded=>exportPackage(loaded.pack)).then(b=>download(b,r.id+'.zip')).catch(e=>setStatus(String(e)))} onEdit={r=>{setPack(structuredClone(r.pack));setStudio(true)}}/> <button className="pebble-library-entry library-destination" onClick={()=>setPebble(true)}><span aria-hidden="true">⌚</span><span>Pebble episodes</span><span aria-hidden="true">›</span></button><details className="library-toolbox"><summary>Tools &amp; offline <span aria-hidden="true">⌄</span></summary><div className="library-toolbox-content"><EpisodeDownloads/><LmsCast/><ChineseAngleRehearsal/><nav className="library-tools"><button onClick={()=>{setStudio(!studio);setPreview(false)}}>{studio?'← Story library':'Create episode'}</button><label className="file-button">Import episode ZIP / JSON<input type="file" accept=".zip,.json" onChange={e=>{const f=e.target.files?.[0];if(f)void importPackage(f).then(p=>{setPack(p);setStudio(true);setPreview(false);setStatus('Imported into your draft.')}).catch(e=>setStatus(String(e)));e.target.value=''}}/></label></nav><details className="practice-library"><summary>Practice &amp; demonstrations</summary><div className="game-cards">{bundled.filter(r=>r.category==='practice').map(r=><article key={r.id}><h2>{r.pack.title}</h2><p>{r.pack.description}</p><button onClick={()=>void play(r)}>Play / resume episode</button><button onClick={()=>void play(r,true)}>Restart episode</button></article>)}{demo&&<article><h2>{demo.title}</h2><p>{demo.description}</p><button onClick={()=>void play({id:'demo-gate-v1',pack:demo,created:''})}>Play demonstration</button><button onClick={()=>void play({id:'demo-gate-v1',pack:demo,created:''},true)}>Restart demonstration</button><button onClick={()=>{setPack(structuredClone(demo));setStudio(true)}}>Use as a starting point</button></article>}</div></details></div></details></>:pack&&<><button onClick={()=>{setStudio(false);setPreview(false)}}>← Story library</button>
 <div className="studio-actions"><button disabled={!!errors.length} onClick={()=>setPreview(!preview)}>{preview?'Close preview':'Play preview'}</button><button disabled={!!errors.length} onClick={()=>void exportPackage(pack).then(b=>download(b,'episode.zip')).catch(e=>setStatus(String(e)))}>Export ZIP</button><button disabled={!!errors.length} onClick={()=>void publish(identity,pack).then(async()=>{setLibrary(await releases(identity));setStatus('Fixed version added to your library. Later draft edits do not change it.');setStudio(false)}).catch(e=>setStatus(String(e)))}>Publish to my library</button><button onClick={()=>{setPack({...structuredClone(pack),title:pack.title+' — copy'});setStatus('Working on a copy. Published versions are unchanged.')}}>Duplicate</button></div>
 {preview?<StoryPlayback key={JSON.stringify(pack.script)} pack={pack} hotkeys={hotkeys}/>:<><label>Episode title<input value={pack.title} onChange={e=>edit({title:e.target.value})}/></label><label>Description<textarea value={pack.description} onChange={e=>edit({description:e.target.value})}/></label>
 <BackgroundLibrary pack={pack} onChange={edit}/><details><summary>Backgrounds and asset packs</summary><p>Characters: {Object.keys(pack.assets.characters).join(', ')}. Backgrounds: {Object.keys(pack.assets.backgrounds).join(', ')}.</p><label>Add background image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>5_000_000){setStatus('Choose an image under 5 MB.');return}const reader=new FileReader();reader.onload=()=>{const id=file.name.replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9_-]/g,'_');const name=/^[a-zA-Z]/.test(id)?id:'scene_'+id;edit({assets:{...pack.assets,backgrounds:{...pack.assets.backgrounds,[name]:{src:String(reader.result)}}}});setStatus(`Added background ${name}. Use scene ${name} in the script.`)};reader.readAsDataURL(file)}}/></label><p>Use the acting library to import/export character recipes, create polished SVG characters, or reuse approved hybrid packs.</p></details>
 <ChoiceWorkshop pack={pack} onChange={edit}/><SceneBeatLibrary pack={pack} onChange={edit}/><ActingLibrary pack={pack} onChange={edit}/>
 <label htmlFor="story-script">Story script</label><textarea id="story-script" className="story-script" spellCheck={false} value={pack.script} onChange={e=>edit({script:e.target.value})}/>
 <details><summary>Chinese · pinyin, meaning and audio</summary><p>Text stays in the Story 2 script. Pronunciation and audio are matched to exact text, so moving a line does not attach the wrong speech. New audio is generated by the episode authoring command or uploaded here.</p><button onClick={()=>{const lines={...pack.chinese?.lines};for(const t of chineseTexts(pack))lines[t]={...lines[t],pinyin:pinyin(t)};setPack({...pack,chinese:{lines}})}}>Generate pinyin</button>{chineseTexts(pack).map(text=><fieldset key={text}><legend lang="zh-CN">{text}</legend><label>Pinyin<input value={pack.chinese?.lines[text]?.pinyin??''} onChange={e=>setPack({...pack,chinese:{lines:{...pack.chinese?.lines,[text]:{...pack.chinese?.lines[text],pinyin:e.target.value}}}})}/></label><label>Meaning<input value={pack.chinese?.lines[text]?.english??''} onChange={e=>setPack({...pack,chinese:{lines:{...pack.chinese?.lines,[text]:{...pack.chinese?.lines[text],english:e.target.value}}}})}/></label><label>Mandarin audio<input type="file" accept="audio/mp4,audio/mpeg,audio/ogg,audio/wav" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>2_000_000){setStatus('Choose a clip under 2 MB.');return}const reader=new FileReader();reader.onload=()=>setPack(old=>old?{...old,chinese:{lines:{...old.chinese?.lines,[text]:{...old.chinese?.lines[text],audio:String(reader.result)}}}}:old);reader.readAsDataURL(f)}}/></label><small>{pack.chinese?.lines[text]?.audio?'Audio included':'No audio yet; text remains playable'}</small></fieldset>)}</details>
 {pack.quiz.length>0&&<details><summary>Imported knowledge questions</summary><p>This package includes four knowledge questions, supported by the shared player. Personal Chinese stories can also be unscored.</p><button onClick={()=>edit({quiz:[]})}>Make this draft unscored</button></details>}
 </>}
 <p>{(size(pack)/1_000_000).toFixed(2)} / 5 MB</p>{errors.length?<ul role="alert">{errors.map((e,i)=><li key={i}>Line {e.line}: {e.message}</li>)}</ul>:<p>Story and assets are valid. Preview contrasting routes before publishing.</p>}
 </>}
 </>}
 </section>
}
