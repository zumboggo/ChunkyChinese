import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const recordings:Record<string,{text:string;audio:string}[]>=JSON.parse(readFileSync('src/game/animation/intertitleAudio.json','utf8'))
for(const episode of [22,24,25,26,27])test(`episode ${episode} plays only the visible slide and cancels on Next`,async({page},info)=>{
 test.setTimeout(90000)
 await page.addInitScript(()=>{
  const NativeAudio=window.Audio
  ;(window as any).recordings=[]
  window.Audio=new Proxy(NativeAudio,{construct(target,args){const audio=new target(...args);(window as any).recordings.push(audio);return audio}})
 })
 const pack=JSON.parse(readFileSync(`public/stories/animated/supportive-${episode}.json`,'utf8'))
 await page.goto('/')
 await page.getByRole('button',{name:'Game',exact:true}).click()
 await page.getByRole('button',{name:'Choose story: Super Supportive',exact:true}).click()
 await page.getByLabel('Episode',{exact:true}).selectOption(`supportive-${episode}-v1`)
 await page.getByRole('button',{name:'Play / resume episode',exact:true}).click()
 if(pack.notice)await page.getByRole('button',{name:'Accept',exact:true}).click()
 if(await page.getByRole('button',{name:'Skip intro →',exact:true}).count())await page.getByRole('button',{name:'Skip intro →',exact:true}).click()
 const expected=Object.values(recordings).flat()
 const next=page.getByRole('button',{name:'Continue →',exact:true})
 let found=false
 for(let i=0;i<100;i++){
  const chinese=await page.locator('.episode-line:visible strong[lang="zh-CN"]').allTextContents()
  const match=Object.values(recordings).map(p=>p[0]).find(p=>p.text===chinese.join(''))
  if(match){
   await page.getByRole('button',{name:'Play slide audio',exact:true}).click()
   await expect.poll(()=>page.evaluate(()=>(window as any).recordings.at(-1)?.src)).toContain(match.audio)
   await expect.poll(()=>page.evaluate(()=>(window as any).recordings.at(-1)?.duration)).toBeGreaterThan(0)
   await next.click()
   expect(await page.evaluate(()=>(window as any).recordings.at(-1).paused)).toBe(true)
   const second=(await page.locator('.episode-line:visible strong[lang="zh-CN"]').allTextContents()).join('')
   const secondMatch=expected.find(p=>p.text===second)
   expect(secondMatch).toBeTruthy()
   await page.getByRole('button',{name:'Play slide audio',exact:true}).click()
   await expect.poll(()=>page.evaluate(()=>(window as any).recordings.at(-1)?.src)).toContain(secondMatch!.audio)
   await expect.poll(()=>page.evaluate(()=>(window as any).recordings.at(-1)?.duration)).toBeGreaterThan(0)
   await page.getByRole('button',{name:'Previous sentence',exact:true}).click()
   expect(await page.evaluate(()=>(window as any).recordings.at(-1).paused)).toBe(true)
   await page.getByRole('button',{name:'Play slide audio',exact:true}).click()
   await expect.poll(()=>page.evaluate(()=>(window as any).recordings.at(-1)?.src)).toContain(match.audio)
   if(episode===22){
    await page.screenshot({path:info.outputPath('slide-audio.png')})
    await page.locator('.episode-settings > summary').click()
    await page.getByLabel('Spoken Chinese',{exact:true}).check()
    await page.getByLabel('Automatic playback',{exact:true}).check()
    await page.locator('.episode-settings > summary').click()
    await expect.poll(()=>page.evaluate(()=>(window as any).recordings.at(-1)?.src)).toContain(match.audio)
    await expect.poll(()=>page.evaluate(()=>(window as any).recordings.at(-1)?.duration)).toBeGreaterThan(0)
    await page.evaluate(()=>{const audio=(window as any).recordings.at(-1);audio.currentTime=Math.max(0,audio.duration-.15)})
    await expect.poll(()=>page.evaluate(()=>(window as any).recordings.at(-1)?.src)).toContain(secondMatch!.audio)
   }
   found=true;break
  }
  const choice=page.locator('.episode-choice')
  if(await choice.count())await choice.first().click();else await next.click()
 }
 expect(found).toBe(true)
})
