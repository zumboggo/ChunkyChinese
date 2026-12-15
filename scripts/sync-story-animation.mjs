import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {kvotheTroubadourOverlay} from './kvothe-troubadour-overlay.mjs';
import {studentDeskOverlay} from './student-desk-overlay.mjs';
import {weedOptionAOverlay} from './weed-option-a-overlay.mjs';
import {animationSource} from './lib/episode-dependencies.mjs';
const root=resolve(import.meta.dirname,'..');
const source=animationSource(root,process.argv.find(a=>a.startsWith('--source='))?.slice(9));
const check=process.argv.includes('--check');
const previousManifest=JSON.parse(readFileSync(resolve(root,'src/game/animation/shared/manifest.json'),'utf8'));
const stageFiles=['CompanionStation.tsx','CompanionCat.tsx','illustration-plates.ts','EpisodeMotionBenchmark.tsx','animal-motion.js','animal-motion.d.ts','conversation-director.js','conversation-director.d.ts','seated-illustration.js','seated-illustration.d.ts','ConversationRehearsal.tsx','conversation-rehearsal.css','conversation-contact.ts','ContainerIllustration.tsx','SeatedIllustration.tsx','stage-cue-clock.ts','camera-framing.ts',
 'story-engine.js','story-engine.d.ts','cinematic-stage.js','cinematic-stage.d.ts',
 'chair-motion.js','chair-motion.d.ts','chair-rig.tsx','ChairStation.tsx','stage-world.js','stage-world.d.ts','scene-plan.js','scene-plan.d.ts','character-geometry.ts','character-angles.ts','RearFigure.tsx','LocationAtmosphere.tsx','location-atmosphere.css',
 'acting-library.js','acting-library.d.ts','cinematic-stage.tsx','CartoonActor.tsx','StoryStage.tsx',
 'BackgroundLibrary.tsx','acting-motion.ts','activity-motion.ts','scene-motion.ts','story-player.css',
 'contact-motion.js','contact-motion.d.ts','facial-performance.js','facial-performance.d.ts','dramatic-direction.js','dramatic-direction.d.ts',
 'physical-contact.tsx','FacialPerformance.tsx','PuppetActor.tsx','AngleFace.tsx','KevinFace.tsx','RefinedFace.tsx'];
const fileOption=process.argv.find(a=>a.startsWith('--files='));
if(fileOption&&process.argv.includes('--stage'))throw Error('Select --stage or --files, one at a time.');
const selected=process.argv.includes('--stage')?stageFiles:fileOption?.slice(8).split(',');

// Release checks verify the recorded dependency, not another project's live edits.
// An explicit --source keeps the existing opt-in working-tree comparison.
const pinnedCommit=check&&!process.argv.some(a=>a.startsWith('--source='))
 ?JSON.parse(readFileSync(resolve(root,'src/game/animation/shared/manifest.json'),'utf8')).commit:undefined;
if(pinnedCommit&&!/^[a-f0-9]{40}$/.test(pinnedCommit))throw Error('Invalid pinned animation commit');
const engine=['animal-motion','conversation-director','seated-illustration','story-engine','cinematic-stage','stage-world','chair-motion','scene-plan','contact-motion','facial-performance','dramatic-direction','acting-library','scene-beats','character-builder'].flatMap(n=>['js','d.ts'].map(ext=>`functions/learning-content/src/${n}.${ext}`));
const components=['CompanionStation.tsx','CompanionCat.tsx','illustration-plates.ts','EpisodeMotionBenchmark.tsx','ConversationRehearsal.tsx','conversation-rehearsal.css','conversation-contact.ts','ContainerIllustration.tsx','SeatedIllustration.tsx','stage-cue-clock.ts',
 'ChairStation.tsx','chair-rig.tsx','LocationAtmosphere.tsx','location-atmosphere.css','RearFigure.tsx','physical-contact.tsx','FacialPerformance.tsx','cinematic-stage.tsx','classroom-art.ts','kevin-art.ts','AngleFace.tsx','character-angles.ts','acting-motion.ts','ActivityRunner.tsx','activity-motion.ts','BackgroundLibrary.tsx','CartoonActor.tsx','RefinedFace.tsx','KevinFace.tsx','MountedActor.tsx','PuppetActor.tsx','StoryStage.tsx','action-motion.ts','scene-motion.ts','camera-framing.ts','scene-sound.ts','StoryAtmosphere.tsx','character-geometry.ts','story-player.css','ActingLibrary.tsx','ActionLibrary.tsx','CharacterBuilder.tsx','SceneBeatLibrary.tsx','ChoiceWorkshop.tsx','authoring-tools.ts'];
const entries=[...engine.map(path=>[path,`engine/${path.split('/').at(-1)}`]),...components.map(name=>[`src/components/animated/${name}`,`components/${name}`])];
if(selected&&selected.some(name=>!entries.some(([,dest])=>dest.split('/').at(-1)===name)))throw Error('Unknown shared animation file selection');
const manifest={repository:'https://github.com/zumboggo/Learningisfun',commit:pinnedCommit||execFileSync('git',['rev-parse','HEAD'],{cwd:source,encoding:'utf8'}).trim(),files:[]};
// Resolve all overlays and scenery before writing the first file.
const pending=new Map();
for(const [path,dest] of entries){
 const previous=previousManifest.files.find(file=>file.target===dest);
 if(selected&&!selected.includes(dest.split('/').at(-1))){
  if(previous)manifest.files.push({...previous,commit:previous.commit||previousManifest.commit});
  continue;
 }
 const revision=pinnedCommit?(previous?.commit||pinnedCommit):undefined;
 if(revision&&!/^[a-f0-9]{40}$/.test(revision))throw Error('Invalid file animation commit: '+dest);
 const original=revision
  ?execFileSync('git',['show',`${revision}:${path}`],{cwd:source,encoding:'utf8',maxBuffer:10*1024*1024})
  :readFileSync(resolve(source,path),'utf8');
 let content=original.replaceAll('../../../functions/learning-content/src/','../engine/');
 // The Chinese host supplies its own per-line speech and optional interlinear metadata.
 if(dest==='engine/story-engine.d.ts')content=content.replace('chinese?:ClassroomChinese;','');
 // Chunky Chinese owns motion preferences in episode Settings. Keep upstream
 // renderer updates from restoring the old control between scene and dialogue.
 if(dest==='components/StoryStage.tsx')content=content
  .replace('motionPaused,onMotionPause,hideMotionControl=false','motionPaused=false')
  .replace(';onMotionPause?:(paused:boolean)=>void;hideMotionControl?:boolean','')
  .replace('const [localPaused,setLocalPaused]=useState(false),[hidden,setHidden]','const [hidden,setHidden]')
  .replace('const paused=motionPaused??localPaused,setPaused=onMotionPause??setLocalPaused;','const paused=motionPaused;')
  .split('\n').filter(line=>!line.includes('{!hideMotionControl&&')).join('\n');
 if(['components/ConversationRehearsal.tsx','components/EpisodeMotionBenchmark.tsx'].includes(dest))content=content.replace(/\s+hideMotionControl(?=[\s/>])/g,'');
 if(dest==='components/story-player.css')content=content.split('\n').filter(line=>!line.startsWith('.story-motion-toggle{')).join('\n');
 if(dest==='components/CartoonActor.tsx')content=kvotheTroubadourOverlay(weedOptionAOverlay(content));
 content=studentDeskOverlay(content,dest);
 const target=resolve(root,'src/game/animation/shared',dest);
 if(check){if(readFileSync(target,'utf8')!==content)throw Error(`Shared animation drift: ${dest}`);}
 else pending.set(target,content);
 manifest.files.push({source:path,target:dest,sha256:createHash('sha256').update(original).digest('hex')});
}
// Stage media remain public assets, separate from the initial JavaScript bundle.
if(!selected || selected.includes('BackgroundLibrary.tsx')){
 const revision=pinnedCommit?(previousManifest.scenery?.commit || pinnedCommit):manifest.commit;
 const setRoot='public/stories/animated/sets';
 const paths=pinnedCommit
  ?execFileSync('git',['ls-tree','-r','--name-only',revision,'--',setRoot],{cwd:source,encoding:'utf8'}).trim().split('\n').filter(Boolean)
  :readdirSync(resolve(source,setRoot),{withFileTypes:true}).filter(f=>f.isDirectory()).map(f=>setRoot+'/'+f.name+'/set.json');
 const sceneryFiles=new Set();
 const sourceBytes=path=>!pinnedCommit?readFileSync(resolve(source,path)):execFileSync('git',['show',revision+':'+path],{cwd:source,maxBuffer:10*1024*1024});
 for(const path of paths.filter(path=>path.endsWith('/set.json'))){
  const bg=JSON.parse(sourceBytes(path));
  sceneryFiles.add(path);
  for(const image of [bg,...(bg.stage?.layers || [])]){
   if(!/^stories\/[\w/-]+\.webp$/.test(image.src))throw Error('Unexpected scenery asset path in '+path);
   sceneryFiles.add('public/'+image.src);
  }
 }
 for(const path of [...sceneryFiles].sort()){
  const bytes=sourceBytes(path),target=resolve(root,path);
  if(check){if(!readFileSync(target).equals(bytes))throw Error('Shared scenery drift: '+path);}
  else pending.set(target,bytes);
 }
 if(sceneryFiles.size)manifest.scenery={commit:revision,files:[...sceneryFiles].sort()};
}else if(previousManifest.scenery)manifest.scenery=previousManifest.scenery;
// Registered character descriptors are vendored with the stage and verified at their own pin.
if(!selected||selected.includes('StoryStage.tsx')){
 const revision=pinnedCommit?(previousManifest.characterRigs?.commit||pinnedCommit):manifest.commit;
 const dir='public/stories/animated/rigs';
 const files=pinnedCommit?(previousManifest.characterRigs?.files??[]):[dir+'/victor-tabby.json'];
 for(const path of files){
  if(!/^public\/stories\/animated\/rigs\/[\w-]+\.json$/.test(path))throw Error('Unexpected registered rig path: '+path);
  const bytes=pinnedCommit?execFileSync('git',['show',revision+':'+path],{cwd:source}):readFileSync(resolve(source,path));
  const target=resolve(root,path);
  if(check){if(!readFileSync(target).equals(bytes))throw Error('Shared rig drift: '+path);}
  else pending.set(target,bytes);
 }
 if(files.length)manifest.characterRigs={commit:revision,files:files.sort()};
}else if(previousManifest.characterRigs)manifest.characterRigs=previousManifest.characterRigs;
for(const [target,bytes] of pending){mkdirSync(dirname(target),{recursive:true});writeFileSync(target,bytes);}
if(!check)writeFileSync(resolve(root,'src/game/animation/shared/manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(`${check?'Verified':'Synced'} ${manifest.files.length} shared animation files at ${manifest.commit}`);
