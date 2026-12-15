import {expect,test,type Page} from '@playwright/test'
import {continueEpisode,episodeText} from './helpers/episode-controls'
import {preview} from 'vite'

const release='supportive-31-v1'
const route='?episode='+release
const trust='我相信你。'
const stage=(page:Page)=>page.locator('.story-stage')

async function skipOpening(page:Page){
 const skip=page.getByRole('button',{name:/Skip intro/})
 await expect(skip.or(page.locator('.story-intertitles')).first()).toBeVisible({timeout:45000})
 if(await skip.isVisible())await skip.click()
}

async function bookmark(page:Page){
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

test('the public series link shares the exact learner bookmark with the library and rehearsal leaves it intact',async({page},info)=>{
 test.setTimeout(90000)
 await page.goto(route)
 await skipOpening(page)
 await expect.poll(()=>episodeText(page)).toBe(trust)
 await expect(page.locator('.reader-interlinear-pinyin').first()).toBeVisible()
 await expect(page.locator('.reader-interlinear-gloss').first()).toBeVisible()
 await page.getByRole('button',{name:'Play slide audio',exact:true}).click()
 await expect(page.getByRole('button',{name:'Pause audio',exact:true})).toBeVisible()
 await continueEpisode(page)
 await expect(stage(page)).toHaveAttribute('data-shot','medium-two')
 await continueEpisode(page)
 await continueEpisode(page)
 await continueEpisode(page)
 await expect.poll(()=>episodeText(page)).toBe('我把包着绷带的右手放在桌子上。')
 await continueEpisode(page)
 await expect(stage(page)).toHaveAttribute('data-camera-anchor','desk')
 await expect.poll(async()=>{const p=JSON.parse(await bookmark(page)||'{}');return p.steps?.length===3&&p.reading?.image}).toBe(true)
 const saved=await bookmark(page)
 await page.reload()
 await expect(stage(page)).toHaveAttribute('data-camera-anchor','desk')
 await page.screenshot({path:info.outputPath('taped-hand.png')})
 await page.getByRole('button',{name:'Previous sentence'}).click()
 await expect(stage(page)).toHaveCount(0)
 await continueEpisode(page)
 await page.getByRole('button',{name:'← Story library'}).click()
 await expect(page).not.toHaveURL(/episode=/)
 const chooser=page.getByRole('button',{name:/^Choose story:/}).first()
 if(await chooser.getAttribute('aria-expanded')!=='true')await chooser.click()
 await page.getByLabel('Book',{exact:true}).selectOption('super-supportive')
 await page.getByLabel('Episode',{exact:true}).selectOption(release)
 await page.getByRole('button',{name:'Play / resume episode'}).click()
 await expect(stage(page)).toHaveAttribute('data-camera-anchor','desk')
 await page.getByLabel('Episode options').click()
 await page.getByRole('link',{name:'Rehearse this conversation'}).click()
 const shots=page.getByRole('combobox',{name:'Select shot'})
 await expect(shots.locator('option')).toHaveCount(16)
 await shots.selectOption({label:'Lid open'})
 const currentRig=page.locator('[data-seated-illustration=Gorgon]')
 await expect(currentRig).toHaveAttribute('data-container-action','open')
 await expect(page.locator('[data-container-body=jar]')).toHaveCount(1)
 await page.getByLabel('Step forward one frame').click()
 await expect.poll(async()=>Number(await currentRig.getAttribute('data-container-ms'))).toBeGreaterThan(0)
 await page.getByLabel('Show dialogue').check()
 await expect(page.locator('.reel-caption')).toContainText('打开了')
 await page.getByLabel('Direction version').selectOption('prior')
 await expect(currentRig).toHaveCount(0)
 await page.getByLabel('Direction version').selectOption('current')
 await expect(currentRig).toBeVisible()
 await expect.poll(()=>bookmark(page)).toBe(saved)
 await page.getByRole('link',{name:'Back to the episode'}).click()
 await expect(stage(page)).toHaveAttribute('data-camera-anchor','desk')
})

test('an explicit download cold-opens the Mandarin reader and its native comparison offline',async({context,page,browserName})=>{
 test.skip(!process.env.EPISODE_OFFLINE_PRODUCTION,'Requires built files and the production service worker')
 test.setTimeout(180000)
 // WebKit's protocol-level offline switch rejects new-page navigation before its worker runs.
 // Cutting the origin itself exercises the same real service worker and cached build.
 const server=browserName==='webkit'?(await preview({preview:{host:'127.0.0.1',port:0,strictPort:true},logLevel:'error'})).httpServer:undefined
 const stopOrigin=async()=>{
  if(server?.listening)await new Promise<void>(done=>{server.close(()=>done());server.closeAllConnections()})
 }
 const address=server?.address()
 const origin=address&&typeof address==='object'?'http://127.0.0.1:'+address.port:undefined
 try{
 if(origin)await context.route(/^https:/,request=>request.abort())
 await page.goto(origin?origin+'/'+route:route)
 await skipOpening(page)
 await page.getByLabel('Episode options').click()
 await page.getByRole('button',{name:'Save for offline'}).click()
 await expect(page.getByRole('button',{name:'Saved for offline'})).toBeVisible({timeout:140000})
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller))
 if(origin){
  await stopOrigin()
  await expect(fetch(origin+'/offline-probe')).rejects.toThrow()
 }else await context.setOffline(true)
 const cold=await context.newPage()
 await cold.goto(page.url())
 await skipOpening(cold)
 await expect.poll(()=>episodeText(cold)).toBe(trust)
 await cold.getByRole('button',{name:'Play slide audio'}).click()
 await expect(cold.getByRole('button',{name:'Pause audio'})).toBeVisible()
 await continueEpisode(cold)
 await expect(stage(cold)).toHaveAttribute('data-shot','medium-two')
 await cold.goto(new URL(route+'&rehearsal=1',cold.url()).href)
 await cold.getByLabel('Direction version').selectOption('prior')
 await expect(cold.locator('.reel-picture .story-stage')).toBeVisible()
 await cold.getByLabel('Direction version').selectOption('current')
 await cold.getByLabel('Select shot').selectOption({label:'Sip'})
 await expect(cold.locator('[data-seated-illustration=Gorgon]')).toHaveAttribute('data-container-action','sip')
 }finally{await stopOrigin()}
})

test('a fresh jar opening reaches and twists, while a saved reveal restores the open vessel',async({page},info)=>{
 test.setTimeout(90000)
 await page.goto(route)
 await skipOpening(page)
 const reader=page.locator('.story-intertitles'),line='他没再多说什么，打开了桌子上那个瓶子。'
 for(let n=0;n<52;n++){
  if(await episodeText(page)===line&&await reader.getAttribute('data-reading-screen')==='text')break
  const pick=page.getByRole('button',{name:'Choose option 1',exact:true})
  if(await pick.isVisible())await pick.click()
  else await continueEpisode(page)
 }
 await expect.poll(()=>episodeText(page)).toBe(line)
 await continueEpisode(page)
 const gorgon=page.locator('[data-seated-illustration=Gorgon]')
 await expect(gorgon).toHaveAttribute('data-container-action','open')
 await expect.poll(async()=>Number(await gorgon.getAttribute('data-container-ms'))).toBeGreaterThan(40)
 await expect(page.locator('[data-container-body=jar]')).toHaveCount(1)
 const expected=await reader.getAttribute('data-story-step')
 await expect.poll(async()=>{const p=JSON.parse(await bookmark(page)||'{}');return p.reading?.image&&Number(expected?.split(':')[0])===p.reading.cursor}).toBe(true)
 await page.reload()
 await expect(reader).toHaveAttribute('data-reading-screen','image')
 await expect(gorgon).toHaveAttribute('data-container-done','true')
 await expect(gorgon).not.toHaveAttribute('data-container-action','open')
 await expect(page.locator('[data-container-lid=lid]')).toHaveCount(1)
 await page.screenshot({path:info.outputPath('restored-open-jar.png')})
 await page.getByRole('button',{name:'Previous sentence'}).click()
 await expect(stage(page)).toHaveCount(0)
 await page.emulateMedia({reducedMotion:'reduce'})
 await continueEpisode(page)
 await expect(gorgon).toHaveAttribute('data-container-done','true')
})
