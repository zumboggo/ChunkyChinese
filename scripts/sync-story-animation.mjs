import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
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
const selected=process.argv.find(a=>a.startsWith('--files='))?.slice(8).split(',');

// Release checks verify the recorded dependency, not another project's live edits.
// An explicit --source keeps the existing opt-in working-tree comparison.
const pinnedCommit=check&&!process.argv.some(a=>a.startsWith('--source='))
 ?JSON.parse(readFileSync(resolve(root,'src/game/animation/shared/manifest.json'),'utf8')).commit:undefined;
if(pinnedCommit&&!/^[a-f0-9]{40}$/.test(pinnedCommit))throw Error('Invalid pinned animation commit');
const engine=['story-engine','acting-library','scene-beats','character-builder'].flatMap(n=>['js','d.ts'].map(ext=>`functions/learning-content/src/${n}.${ext}`));
const components=['classroom-art.ts','kevin-art.ts','AngleFace.tsx','character-angles.ts','acting-motion.ts','ActivityRunner.tsx','activity-motion.ts','BackgroundLibrary.tsx','CartoonActor.tsx','RefinedFace.tsx','KevinFace.tsx','MountedActor.tsx','PuppetActor.tsx','StoryStage.tsx','action-motion.ts','scene-motion.ts','camera-framing.ts','scene-sound.ts','StoryAtmosphere.tsx','character-geometry.ts','story-player.css','ActingLibrary.tsx','ActionLibrary.tsx','CharacterBuilder.tsx','SceneBeatLibrary.tsx','ChoiceWorkshop.tsx','authoring-tools.ts'];
const entries=[...engine.map(path=>[path,`engine/${path.split('/').at(-1)}`]),...components.map(name=>[`src/components/animated/${name}`,`components/${name}`])];
if(selected&&selected.some(name=>!entries.some(([,dest])=>dest.split('/').at(-1)===name)))throw Error('Unknown shared animation file selection');
const manifest={repository:'https://github.com/zumboggo/Learningisfun',commit:pinnedCommit||execFileSync('git',['rev-parse','HEAD'],{cwd:source,encoding:'utf8'}).trim(),files:[]};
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
 // Chunky Chinese owns motion preferences in episode Settings. Keep upstream
 // renderer updates from restoring the old control between scene and dialogue.
 if(dest==='components/StoryStage.tsx')content=content
  .replace('motionPaused,onMotionPause,hideMotionControl=false','motionPaused=false')
  .replace(';onMotionPause?:(paused:boolean)=>void;hideMotionControl?:boolean','')
  .replace('const [localPaused,setLocalPaused]=useState(false),[hidden,setHidden]','const [hidden,setHidden]')
  .replace('const paused=motionPaused??localPaused,setPaused=onMotionPause??setLocalPaused;','const paused=motionPaused;')
  .split('\n').filter(line=>!line.includes('{!hideMotionControl&&')).join('\n');
 if(dest==='components/story-player.css')content=content.split('\n').filter(line=>!line.startsWith('.story-motion-toggle{')).join('\n');
 if(dest==='components/CartoonActor.tsx')content=kvotheTroubadourOverlay(weedOptionAOverlay(content));
 content=studentDeskOverlay(content,dest);
 const target=resolve(root,'src/game/animation/shared',dest);
 if(check){if(readFileSync(target,'utf8')!==content)throw Error(`Shared animation drift: ${dest}`);}
 else{mkdirSync(dirname(target),{recursive:true});writeFileSync(target,content);}
 manifest.files.push({source:path,target:dest,sha256:createHash('sha256').update(original).digest('hex')});
}
if(!check)writeFileSync(resolve(root,'src/game/animation/shared/manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(`${check?'Verified':'Synced'} ${manifest.files.length} shared animation files at ${manifest.commit}`);
