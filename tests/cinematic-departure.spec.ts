import {expect,test,type Page} from '@playwright/test'
import {continueEpisode,episodeText,readEpisodeBookmark} from './helpers/episode-controls'

const id='supportive-32-v1',reader='?episode='+id
const closeCall='我一下子把手拿开。再晚一点，我可就少一根手指了。'

async function openReader(page:Page){
 await page.goto(reader)
 const skip=page.getByRole('button',{name:/Skip intro/})
 await expect(skip.or(page.locator('.story-intertitles')).first()).toBeVisible({timeout:45000})
 if(await skip.isVisible())await skip.click()
}

async function readTo(page:Page,text:string){
 for(let i=0;i<84;i++){
  if(await episodeText(page)===text&&await page.locator('.story-intertitles').getAttribute('data-reading-screen')==='text')return
  const choice=page.getByRole('button',{name:'Choose option 1',exact:true})
  if(await choice.isVisible())await choice.click()
  else await continueEpisode(page)
 }
 throw Error('The selected reading line was unreachable')
}

test('the learner sees the cat after its line, can restore the close call, and leaves on the held interruption',async({page},info)=>{
 test.setTimeout(120000)
 await openReader(page)
 await expect.poll(()=>episodeText(page)).toBe('那，现在呢？接下来我们要做什么？')
 await expect(page.locator('.reader-interlinear-pinyin').first()).toBeVisible()
 await expect(page.locator('.reader-interlinear-gloss').first()).toBeVisible()
 await page.getByRole('button',{name:'Play slide audio'}).click()
 await expect(page.getByRole('button',{name:'Pause audio'})).toBeVisible()
 await readTo(page,closeCall)
 await expect(page.locator('.story-stage')).toHaveCount(0)
 await continueEpisode(page)
 const operator=page.locator('[data-animal-operator=Alden]')
 await expect(operator).toHaveAttribute('data-animal-action','dodge')
 await expect.poll(async()=>Number(await operator.getAttribute('data-animal-ms'))).toBeGreaterThan(40)
 await expect(page.locator('[data-companion=Victor]').first()).toBeVisible()
 const cursor=Number((await page.locator('.story-intertitles').getAttribute('data-story-step'))?.split(':')[0])
 await expect.poll(async()=>{const saved=JSON.parse(await readEpisodeBookmark(page,id)||'{}');return saved.reading?.image&&saved.reading.cursor===cursor}).toBe(true)
 await page.reload()
 await expect(page.locator('.story-intertitles')).toHaveAttribute('data-reading-screen','image')
 await expect(operator).toHaveAttribute('data-animal-done','true')
 await page.screenshot({path:info.outputPath('saved-close-call.png')})
 await page.getByRole('button',{name:'Previous sentence'}).click()
 await expect.poll(()=>episodeText(page)).toBe(closeCall)
 await page.emulateMedia({reducedMotion:'reduce'})
 await continueEpisode(page)
 await expect(operator).toHaveAttribute('data-animal-done','true')
 await continueEpisode(page)
 await readTo(page,'就在这时，我听到他又说——')
 await expect(page.locator('.story-stage')).toHaveCount(0)
 await continueEpisode(page)
 await expect(page.locator('.story-stage')).toHaveAttribute('data-camera-anchor','departure')
 await expect(page.getByRole('heading',{name:'Scene complete'})).toHaveCount(0)
 await continueEpisode(page)
 await expect(page.getByRole('heading',{name:'Scene complete'})).toBeVisible()
})

test('the two direction versions preserve the line, and the silent screening exposes no dialogue or clues',async({page},info)=>{
 await page.goto(reader+'&rehearsal=1')
 const shots=page.getByLabel('Select shot'),version=page.getByLabel('Direction version')
 await shots.selectOption({label:'Snort'})
 await page.getByLabel('Show dialogue').check()
 await expect(page.locator('.reel-caption')).toContainText('我一听就笑了')
 await version.selectOption('prior')
 await expect(page.locator('.reel-caption')).toContainText('我一听就笑了')
 await expect(page.locator('[data-companion=Victor]')).toHaveCount(0)
 await version.selectOption('current')
 await shots.selectOption({label:'Resist'})
 await expect(page.locator('[data-animal-action=brace]')).toBeVisible()
 await page.getByLabel('Step forward one frame').click()
 await page.screenshot({path:info.outputPath('rehearsal-carrier.png')})
 await page.goto(reader+'&screening=1')
 const silent=page.getByLabel('Silent film')
 await expect(silent.locator('.story-stage')).toBeVisible()
 await expect(page.locator('.reel-caption,audio,video,h1,select,textarea,.episode-line')).toHaveCount(0)
 await expect(silent).not.toContainText(/Alden|Gorgon|Victor|维克多|阿登|戈尔贡|carrier/i)
})

test('the explicit benchmark opens with no reader attempt and produces a local report',async({page})=>{
 test.setTimeout(90000)
 await page.goto(reader+'&benchmark=1')
 await expect(page.getByRole('heading',{name:'Phone playback test'})).toBeVisible()
 await expect(page.locator('.story-intertitles')).toHaveCount(0)
 await page.getByRole('button',{name:/Run test|Start test/}).click()
 await expect(page.getByRole('button',{name:'Copy report'})).toBeVisible({timeout:70000})
 await page.getByText('Full report',{exact:true}).click()
 const raw=await page.getByLabel('Performance report').inputValue()
 expect(raw).toContain('near_miss');expect(raw).toContain('sip')
})
