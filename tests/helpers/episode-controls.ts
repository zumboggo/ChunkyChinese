import {expect,type Page} from '@playwright/test'
/** Await the actual interactive choice. Avoid racing the controller listener after Continue. */
export async function chooseEpisodeOption(page:Page,index:number){
 const option=page.getByRole('button',{name:`Choose option ${index+1}`,exact:true})
 await expect(option).toBeEnabled()
 await page.mouse.move(0,0)
 await option.click()
}

export const episodeText=(page:Page)=>page.locator('.episode-line strong').allTextContents().then(parts=>parts.join(''))
/** Wait on observable content, not arbitrary delays after a click. */
export async function continueEpisode(page:Page){
 const position=()=>page.locator('.animated-story').evaluate(e=>[e.getAttribute('data-story-step'),e.getAttribute('data-reading-screen'),e.querySelector('.episode-line')?.textContent].join('|'))
 const before=await position()
 await page.mouse.move(0,0)
 const next=page.getByRole('button',{name:'Continue →',exact:true})
 await expect(next).toBeEnabled()
 await next.focus()
 await next.press('Enter')
 await expect.poll(async()=>await position()!==before||await page.getByRole('heading',{name:'Scene complete',exact:true}).isVisible()).toBe(true)
}
export async function reviewEpisodeLine(page:Page,text:string,screenshot:string){
 await expect.poll(()=>episodeText(page)).toBe(text)
 const pause=page.getByRole('button',{name:'Pause audio',exact:true})
 // Autoplay may begin after the line appears; settle it before starting review.
 await expect(async()=>{
  if(await pause.isVisible()){await pause.focus();await pause.press('Enter')}
  await expect(page.getByRole('button',{name:/^Play (?:(?:slide|passage) )?audio$/})).toBeVisible({timeout:1000})
 }).toPass({timeout:10000})
 // Autoplay is scheduled on the next frame. If it starts between the Play
 // lookup and activation, that activation pauses it; request playback again
 // and still require an observed playing state before capturing the review.
 await expect(async()=>{
  if(await pause.isVisible())return
  const play=page.getByRole('button',{name:/^Play (?:(?:slide|passage) )?audio$/})
  await play.focus();await play.press('Enter')
  await expect(pause).toBeVisible({timeout:1500})
 }).toPass({timeout:10000,intervals:[200,500]})
 await page.waitForTimeout(900) // Inspect acting during real speech, then the reader-held aftermath.
 await page.screenshot({path:screenshot,fullPage:true})
 if(await pause.isVisible()){await pause.focus();await pause.press('Enter')}
 await page.waitForTimeout(300)
 await expect.poll(()=>episodeText(page)).toBe(text)
}

export async function readEpisodeBookmark(page:Page,release:string){
 return page.evaluate(id=>new Promise<string>((resolve,reject)=>{
  const open=indexedDB.open('ChunkyChineseStory2',1)
  open.onerror=()=>reject(open.error)
  open.onsuccess=()=>{
   const db=open.result,store=db.transaction('records').objectStore('records')
   const keys=store.getAllKeys()
   keys.onsuccess=()=>{
    const key=keys.result.find(k=>String(k).endsWith('progress:'+id))
    if(!key){db.close();resolve('');return}
    const record=store.get(key)
    record.onsuccess=()=>{db.close();resolve(JSON.stringify({steps:record.result.steps,reading:record.result.reading}))}
   }
  }
 }),release)
}
