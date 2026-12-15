import {openDB} from 'idb'
import type {ChinesePackage} from './package'
import type {StoryProgress} from './StoryPlayback'
const database=()=>openDB('ChunkyChineseStory2',1,{upgrade(db){db.createObjectStore('records')}})
export async function read<T>(key:string):Promise<T|undefined>{return (await database()).get('records',key)}
export async function write(key:string,value:unknown){return (await database()).put('records',value,key)}
export const scope=(identity:string)=>`story2:${encodeURIComponent(identity)}:`
export interface EpisodeIntroMedia {src:string;poster:string;title:string;durationSeconds?:number;context?:import('./EpisodeContextCrawl').EpisodeContext}
export interface Release {previewOnly?:boolean;id:string;pack:ChinesePackage;created:string;resumeFrom?:string;category?:'daily-life'|'lms'|'name-of-the-wind'|'jedi'|'super-supportive'|'practice';episode?:number;intro?:EpisodeIntroMedia}
/** Only directions that settle between readable steps may change on a compatible reissue.
 * A beat or act has readable text, so its line participates in the comparison. */
const visualDirection = /^(?:scene|show|move|camera|rest|react|prop|effect|walk|place|look|orient|express|object|perform|activity|scroll|lighting|ambience|environment|sound|chair|container|animal)\s+(?!\s*\[)|^# (?:acting|gesture|touch)\s/
export const playbackScript=(script:string)=>script.split('\n').filter(line=>!visualDirection.test(line.trim())).join('\n')
/** Visual-only revisions replay the same steps without rewriting old attempts. */
export async function progressForRelease(identity:string,release:Release):Promise<StoryProgress|undefined>{
 const current=await read<StoryProgress>(scope(identity)+'progress:'+release.id)
 if(current||!release.resumeFrom)return current
 const previous=await read<ChinesePackage>('bundled:'+release.resumeFrom)
 if(!previous||playbackScript(previous.script)!==playbackScript(release.pack.script))return undefined
 return read<StoryProgress>(scope(identity)+'progress:'+release.resumeFrom)
}
export async function publish(identity:string,pack:ChinesePackage){const encoded=new TextEncoder().encode(JSON.stringify(pack));const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoded))).map(n=>n.toString(16).padStart(2,'0')).join('');const existing=await read<Release>(scope(identity)+'release:'+digest);if(existing)return existing;const episode=pack.title.match(/^(?:Moonlight(?: Sculptor)?|The Name of the Wind|(?:The Voices Beneath the Water|Super Supportive)\s*·\s*Episode)\s+(\d+)\b/i);const category=pack.title.startsWith('Super Supportive')?'super-supportive' as const:pack.title.startsWith('The Name of the Wind')?'name-of-the-wind' as const:pack.title.startsWith('The Voices Beneath the Water')?'jedi' as const:'lms' as const;const release:Release={id:digest,pack:structuredClone(pack),created:new Date().toISOString(),...(episode?{category,episode:Number(episode[1])}:{})};await write(scope(identity)+'release:'+digest,release);return release}
export async function releases(identity:string):Promise<Release[]>{const db=await database(),keys=await db.getAllKeys('records');return Promise.all(keys.filter(k=>String(k).startsWith(scope(identity)+'release:')).map(k=>db.get('records',k)))}
export async function saveProgress(identity:string,id:string,value:StoryProgress,release?:Release){
 const db=await database(),tx=db.transaction('records','readwrite')
 await tx.store.put(value,scope(identity)+'progress:'+id)
 if(release){
  await tx.store.put(release,scope(identity)+'latest-played')
  if(release.category)await tx.store.put(release.id,scope(identity)+'recent:'+release.category)
 }
 await tx.done
}
export const latestPlayed=(identity:string)=>read<Release>(scope(identity)+'latest-played')

export async function seriesResume(identity:string,category:string,episodes:Release[]){
 const db=await database()
 const prefix=scope(identity)
 const recent=await db.get('records',prefix+'recent:'+category)
 const marked=episodes.find(r=>r.id===recent)
 if(marked)return marked
 // Older saves have no per-series bookmark. Recover the furthest opened episode.
 const keys=new Set(await db.getAllKeys('records',IDBKeyRange.bound(prefix+'progress:',prefix+'progress:\uffff')))
 return [...episodes].reverse().find(r=>keys.has(prefix+'progress:'+r.id)||(r.resumeFrom&&keys.has(prefix+'progress:'+r.resumeFrom)))
}
