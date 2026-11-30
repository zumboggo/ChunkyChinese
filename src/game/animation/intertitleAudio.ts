import recordings from './intertitleAudio.json'
import {intertitlePages} from './intertitlePages'
import type {ChineseLine,ChinesePackage} from './package'
const recordedPages:Record<string,{text:string;audio:string}[]>=recordings
/** Match reviewed page text exactly; never play a full passage over a partial page. */
export function intertitleAudio(text:string,line:ChineseLine|undefined,index:number){
 const pages=intertitlePages(line)
 if(pages.length===1)return {text,line}
 const page=pages[Math.min(Math.max(0,index),pages.length-1)]
 const pageText=page.interlinear!.map(c=>c.chinese).join('')
 const recording=recordedPages[text]?.find(p=>p.text===pageText)
 return {text:pageText,line:{...page,pinyin:page.interlinear!.map(c=>c.pinyin??'').join(' '),english:page.interlinear!.map(c=>c.gloss).join(' '),audio:recording?import.meta.env.BASE_URL+recording.audio:undefined}}
}
export function intertitleAudioMedia(pack:ChinesePackage):string[]{
 return [...new Set(Object.entries(pack.chinese?.lines??{}).flatMap(([text,line])=>{
  const pages=intertitlePages(line).map(p=>p.interlinear?.map(c=>c.chinese).join(''))
  return (recordedPages[text]??[]).filter(p=>pages.includes(p.text)).map(p=>p.audio)
 }))]
}
