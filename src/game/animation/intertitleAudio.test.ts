import {describe,it,expect} from 'vitest'
import {readFileSync,existsSync} from 'node:fs'
import {intertitlePages} from './intertitlePages'
import {intertitleAudio,intertitleAudioMedia} from './intertitleAudio'
import type {ChinesePackage} from './package'
describe('Slide recordings',()=>{
 for(let episode=22;episode<=27;episode++)it(`covers every split page in episode ${episode}, retaining whole-passage audio`,()=>{
  const pack=JSON.parse(readFileSync(`public/stories/animated/supportive-${episode}.json`,'utf8')) as ChinesePackage
  const before=JSON.stringify(pack)
  const media=intertitleAudioMedia(pack)
  for(const [text,line] of Object.entries(pack.chinese!.lines)){
   const pages=intertitlePages(line)
   pages.forEach((page,index)=>{
    const result=intertitleAudio(text,line,index)
    if(pages.length===1){expect(result.line).toBe(line);return}
    expect(result.text).toBe(page.interlinear!.map(c=>c.chinese).join(''))
    expect(result.line!.audio).toBeTruthy()
    expect(result.line!.audio).not.toBe(line.audio)
    expect(result.line!.english).toBe(page.interlinear!.map(c=>c.gloss).join(' '))
    const path=result.line!.audio!.replace(import.meta.env.BASE_URL,'')
    expect(media).toContain(path);expect(existsSync('public/'+path)).toBe(true)
    expect(readFileSync('public/'+path).length).toBeGreaterThan(100)
   })
  }
  expect(JSON.stringify(pack)).toBe(before)
 })
 it('uses only visible text for device speech if no matching recording exists',()=>{
  const line={audio:'whole-passage',english:'Whole passage',interlinear:Array.from({length:5},(_,i)=>({chinese:`字${i}`,gloss:`word ${i}`,pinyin:'zi'}))}
  const result=intertitleAudio('unknown',line,1)
  expect(result.text).toBe('字2字3字4');expect(result.line!.audio).toBeUndefined()
  expect(result.line!.english).toBe('word 2 word 3 word 4')
 })
})
