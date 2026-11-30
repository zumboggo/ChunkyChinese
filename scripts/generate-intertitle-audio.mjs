/** Exact-page recordings for released episodes, without changing immutable packages. */
import {readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync,renameSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {spawn} from 'node:child_process'
import {compileStory} from '../src/game/animation/shared/engine/story-engine.js'
const manifest={},jobs=new Map(),cache='.local/story-audio',destination='public/stories/animated/page-audio'
mkdirSync(cache,{recursive:true});mkdirSync(destination,{recursive:true})
for(let episode=22;episode<=27;episode++){
 const pack=JSON.parse(readFileSync(`public/stories/animated/supportive-${episode}.json`,'utf8'))
 const {story}=compileStory(pack.script,pack.assets)
 for(const [text,line] of Object.entries(pack.chinese.lines)){
  if((line.interlinear?.length??0)<=3)continue
  const speaker=story.nodes.find(n=>n.type==='say'&&n.text===text)?.actor
  const voice=['Connie','Hannah','Cly'].includes(speaker)?'zh-CN-XiaoxiaoNeural':'zh-CN-YunxiNeural'
  const pages=[]
  for(let i=0;i<line.interlinear.length;){
   const count=line.interlinear.length-i===3?3:2
   const page=line.interlinear.slice(i,i+count).map(c=>c.chinese).join('');i+=count
   const key=createHash('sha256').update(`edge:${voice}:rate=-10%:pitch=+0Hz:volume=+0%:audio-24khz-48kbitrate-mono-mp3:${page}`).digest('hex')
   const audio=`stories/animated/page-audio/${key}.mp3`
   pages.push({text:page,audio});jobs.set(key,{key,text:page,voice,audio})
  }
  manifest[text]=pages
 }
}
let done=0
const queue=[...jobs.values()]
async function worker(){
 while(queue.length){
  const job=queue.shift(),output=`${cache}/${job.key}.mp3`
  if(!existsSync(output)){
   const input=`${cache}/${job.key}.txt`,temp=output+'.partial.mp3';writeFileSync(input,job.text)
   await new Promise((resolve,reject)=>{
    const child=spawn(process.env.EPISODE_PYTHON||'.local/jedi-tools/bin/python',['scripts/episode-edge-tts.py',input,temp,job.voice],{stdio:'inherit'})
    child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(Error(`Speech generation failed: ${job.key}`)))
   })
   if(readFileSync(temp).length<100)throw Error('Empty recording')
   renameSync(temp,output)
  }
  if(readFileSync(output).length<100)throw Error('Empty recording')
  copyFileSync(output,'public/'+job.audio)
  console.log(`Page audio ${++done}/${jobs.size}`)
 }
}
await Promise.all(Array.from({length:3},worker))
writeFileSync('src/game/animation/intertitleAudio.json',JSON.stringify(manifest,null,2)+'\n')
console.log(`Prepared ${jobs.size} page recordings for ${Object.keys(manifest).length} passages.`)
