import {readFileSync} from 'node:fs'
import {expect,test,type Page} from '@playwright/test'

const practice='./?episode=saved-seat-v1'
const packPath='stories/animated/saved-seat-v1.json'
type Line={audio:string;interlinear:{chinese:string;pinyin:string;gloss:string}[]}

async function openPractice(page:Page){
  await page.goto(practice)
  await page.getByRole('button',{name:'Accept',exact:true}).click()
  await expect(page.locator('video')).toHaveJSProperty('muted',false)
  await page.getByRole('button',{name:'Skip intro →'}).click()
}
async function next(page:Page){await page.locator('.story-dialogue button[data-next]').first().click()}

for(const [choice,answer] of [['leave','等一下'],['ask','她已经']] as const){
  test('saved-seat '+choice+' route speaks, reveals and resumes',async({page,context},info)=>{
    await openPractice(page)
    const reader=page.locator('.story-intertitles')
    const dialogue=reader.locator('.story-dialogue')
    await expect(dialogue.locator('strong[lang="zh-CN"]').first()).toHaveText('我走过去，')
    await expect(dialogue.locator('[lang="zh-Latn"]').first()).toHaveText('wǒ zǒu guòqu')
    await expect(dialogue.locator('[lang=en]').first()).toHaveText('I walked over')
    await expect(page.locator('.story-stage')).toHaveCount(0)
    await page.getByRole('button',{name:'Play slide audio'}).click()
    await expect(page.getByRole('button',{name:'Pause audio'})).toBeVisible()
    await page.screenshot({path:info.outputPath('reading.png')})
    await next(page)
    await expect(page.locator('[data-surface-object=book]')).toBeVisible()
    for(let i=0;i<6&&!await dialogue.locator('.episode-choice').count();i++)await next(page)
    await expect(dialogue.locator('.episode-choice')).toHaveCount(2)
    await expect(dialogue.getByRole('button',{name:/Hear option:/})).toHaveCount(2)
    await dialogue.locator('.episode-choice').nth(choice==='ask'?1:0).click()
    await expect(dialogue).toContainText(answer)
    for(let i=0;i<9&&!await dialogue.getByText('她把书拿了起来。',{exact:true}).isVisible();i++)await next(page)
    await expect(dialogue.getByText('她把书拿了起来。',{exact:true})).toBeVisible()
    await next(page)
    const mei=page.locator('[data-actor=Mei]')
    await expect(page.locator('[data-surface-object=book]')).toBeVisible({timeout:1500})
    await expect(mei.locator('[data-contact-object=book]')).toBeVisible()
    await expect(page.locator('[data-contact-issue]')).toHaveCount(0)
    await page.screenshot({path:info.outputPath('pickup.png')})
    await page.reload()
    await expect(reader).toHaveAttribute('data-reading-screen','image')
    await expect(mei.locator('[data-contact-object=book]')).toBeVisible()
    await expect(page.locator('[data-surface-object=book]')).toHaveCount(0)
    await context.setOffline(true)
    await next(page)
    await page.getByRole('button',{name:'Play slide audio'}).click()
    await expect(page.getByRole('button',{name:'Pause audio'})).toBeVisible()
    for(let i=0;i<8&&!await mei.locator('[data-held-item=open-book]').count();i++)await next(page)
    await expect(mei.locator('[data-held-item=open-book]')).toBeVisible()
    await expect(page.locator('[data-actor=Lin]')).toHaveAttribute('data-rest','seated')
    await page.screenshot({path:info.outputPath('shared-book.png')})
    await next(page)
    await expect(page.getByText('Scene complete',{exact:true})).toBeVisible()
  })
}
test('each Mandarin choice and page has a decodable matching recording',async({page})=>{
  const pack=JSON.parse(readFileSync(packPath,'utf8'))
  const lines=Object.entries(pack.chinese.lines) as [string,Line][]
  expect(lines).toHaveLength(14)
  for(const [sentence,line] of lines){
    expect(line.interlinear.map(chunk=>chunk.chinese).join('')).toBe(sentence)
    expect(line.interlinear.every(chunk=>chunk.pinyin&&chunk.gloss)).toBeTruthy()
  }
  await page.goto(practice)
  const durations=await page.evaluate(async(sources)=>{
    const audio=new AudioContext()
    try{return await Promise.all(sources.map(async(src)=>{
      const bytes=Uint8Array.from(atob(src.split(',')[1]),value=>value.charCodeAt(0))
      return (await audio.decodeAudioData(bytes.buffer)).duration
    }))}finally{await audio.close()}
  },lines.map(([,line])=>line.audio))
  expect(Math.min(...durations)).toBeGreaterThan(0.5)
})
test.describe('imported chair rehearsal',()=>{
test.use({serviceWorkers:'block'})
test('a fresh chair reveal moves and a resumed reveal is seated',async({page})=>{
  const pack=JSON.parse(readFileSync(packPath,'utf8'))
  const station=JSON.parse(readFileSync('public/stories/animated/sets/interview-room/set.json','utf8'))
  pack.assets.backgrounds.library.stage=station.stage
  pack.script=['story 2','scene library','show Lin neutral at entry_left','I: 我走过去，看见桌子上有一本书。','label sit','chair Lin visitor_chair sit relaxed from left','Lin: 这里有人吗？','end'].join('\n')
  pack.presentation.animationLabels=['sit']
  await page.route('**/stories/animated/saved-seat-v1.json',route=>route.fulfill({json:pack}))
  await openPractice(page)
  await next(page)
  await expect(page.getByText('这里',{exact:true})).toBeVisible()
  await next(page)
  const chair=page.locator('svg[data-chair-phase]')
  await expect(chair).toBeVisible()
  await expect(chair).not.toHaveAttribute('data-chair-done','true')
  await expect.poll(async()=>Number(await chair.getAttribute('data-chair-ms'))).toBeGreaterThan(50)
  await page.reload()
  await expect(chair).toHaveAttribute('data-chair-done','true')
  await expect(chair).toHaveAttribute('data-chair-phase','Listen forward')
})
})
