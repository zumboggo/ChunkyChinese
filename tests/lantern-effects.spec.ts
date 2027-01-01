import { test, expect, type Page } from '@playwright/test'

const problems:string[]=[]
test.beforeEach(async({page,baseURL})=>{
  test.skip(!baseURL?.includes('127.0.0.1') && !baseURL?.includes('localhost'),'Local fixture only')
  problems.length=0
  page.on('pageerror',e=>problems.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error' && /key|React|animation/i.test(msg.text())) problems.push(msg.text())})
  await page.route('**/*',r=>new URL(r.request().url()).origin===baseURL?r.continue():r.abort())
  await page.setViewportSize({width:360,height:780})
  await page.addInitScript(()=>{
    const stats={taps:[] as number[],sounds:0}
    Object.assign(window,{stats})
    if(sessionStorage.getItem('missingOutputs')) {
      Object.defineProperty(navigator,'vibrate',{value:undefined})
      Object.defineProperty(window,'AudioContext',{value:undefined})
      return
    }
    Object.defineProperty(navigator,'vibrate',{value:(ms:number)=>{if(ms)stats.taps.push(ms);return true}})
    const play=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args:Parameters<typeof play>){
      stats.sounds++
      return play.call(this,...args)
    }
  })
  await page.goto('/tests/fixtures/lantern.html?effects')
  await expect(page.getByText('Turn 7/8')).toBeVisible()
})
const feedback=(page:Page)=>page.evaluate(()=>(window as Window & {stats:{taps:number[],sounds:number}}).stats)
async function queue(page:Page) {
  await page.getByRole('button',{name:/^C3, .*cast Snow Flurry/}).click()
  await page.keyboard.press('2')
  await page.getByRole('button',{name:'D1, place Watchtower'}).click()
  await page.keyboard.press('3')
  await page.getByRole('button',{name:'B1, place Cloud Hare'}).click()
}
const march=(page:Page)=>page.getByRole('button',{name:'March · 3 cards'}).click()

test('shows ice, growth, poison, gears, wind, a shattered gate and clash damage in order',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.getByRole('button',{name:'Rules'}).click()
  const vibration=page.getByRole('switch',{name:'Battle vibration'})
  await expect(vibration).not.toBeChecked()
  await vibration.click()
  await page.getByRole('button',{name:'Close'}).click()
  await queue(page)
  await page.getByRole('button',{name:'Preview'}).click()
  await expect(page.getByText(/Final damage/)).toContainText('−3')
  await expect(page.locator('.lp-effects')).toHaveCount(0)
  await page.getByRole('button',{name:'Back to orders'}).click()
  expect(await feedback(page)).toEqual({taps:[14],sounds:0})
  const shot=async(name:string,ms:number)=>{
    await page.evaluate(ms=>{
      for (const effect of document.getAnimations()) {
        effect.pause()
        effect.currentTime=ms
      }
    },ms)
    await page.screenshot({path:test.info().outputPath(name+'.jpg'),quality:82})
  }
  await march(page)
  await expect(page.locator('.lp-ice')).toBeVisible()
  await expect(page.locator('.lp-vine')).toBeVisible()
  await expect(page.locator('.lp-bubbles')).toBeVisible()
  await expect(page.locator('.lp-plus')).toHaveText('+1')
  await shot('frost',345)
  await expect(page.locator('.lp-spark.lp-fx-gear')).toHaveCount(2)
  await expect(page.locator('.lp-spark.lp-fx-wind')).toHaveCount(2)
  await shot('gears',385)
  await expect(page.locator('.lp-fallen')).toBeAttached()
  await expect(page.locator('.lp-gate-number')).toHaveText('−3')
  await expect(page.locator('.lp-march p')).toContainText('Rival gate −3')
  await expect(page.locator('.lp-ray.lp-fx-wind')).toHaveCount(1)
  await shot('gate',595)
  await expect(page.locator('.lp-spark.lp-fx-strike')).toBeAttached()
  await expect(page.locator('.lp-minus')).toHaveText(['−3','−3'])
  await shot('clash',355)
  await expect(page.getByRole('heading',{name:'Victory'})).toBeVisible({timeout:8000})
  const stats=await feedback(page)
  expect(stats.taps).toContain(38)
  expect(stats.sounds).toBeGreaterThan(2)
  await page.reload()
  await expect(page.getByRole('heading',{name:'Victory'})).toBeVisible()
  await page.getByRole('button',{name:'Rules'}).click()
  await expect(vibration).toBeChecked()
  expect(problems).toEqual([])
})

test('sound off persists and skipping a replay leaves exactly one turn spent',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.getByRole('button',{name:'Rules'}).click()
  await page.getByRole('switch',{name:'Battle sounds'}).click()
  await page.reload()
  await queue(page)
  await march(page)
  await expect(page.locator('.lp-ice')).toBeVisible()
  await page.getByRole('button',{name:'Skip replay'}).click()
  await expect(page.getByText('13 turns')).toBeVisible()
  await expect(page.getByRole('heading',{name:'Victory'})).toBeVisible()
  await expect(page.locator('.lp-effects')).toHaveCount(0)
  expect(await feedback(page)).toEqual({taps:[],sounds:0})
  expect(problems).toEqual([])
})

test('reduced motion goes straight to the same result without audio or vibration',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await queue(page)
  await march(page)
  await expect(page.getByRole('heading',{name:'Victory'})).toBeVisible()
  await expect(page.locator('.lp-march')).toHaveCount(0)
  await expect(page.getByText('13 turns')).toBeVisible()
  expect(await feedback(page)).toEqual({taps:[],sounds:0})
  expect(problems).toEqual([])
})

test('an unavailable device output cannot block a turn',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.evaluate(()=>sessionStorage.setItem('missingOutputs','yes'))
  await page.reload()
  await page.getByRole('button',{name:'Rules'}).click()
  await expect(page.getByRole('switch',{name:'Battle sounds'})).toBeDisabled()
  await expect(page.getByRole('switch',{name:'Battle vibration'})).toBeDisabled()
  await page.getByRole('button',{name:'Close'}).click()
  await queue(page)
  await march(page)
  await expect(page.locator('.lp-march')).toBeVisible()
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(page.getByRole('heading',{name:'Victory'})).toBeVisible()
  expect(problems).toEqual([])
})
