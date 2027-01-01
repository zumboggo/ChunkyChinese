import { test, expect, type BrowserContext, type Page } from '@playwright/test'

test('diagonal targeting, offline discard, reconnect and second-device recovery',async({browser,baseURL})=>{
  test.skip(!baseURL?.includes('127.0.0.1') && !baseURL?.includes('localhost'),'Local Vite fixture only')
  const url=baseURL+'/tests/fixtures/lantern.html'
  let row: {revision:string}|undefined
  const devices: BrowserContext[]=[]
  async function device() {
    const ctx=await browser.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    devices.push(ctx)
    await ctx.route('**/*',async route=>{
      const req=route.request()
      const target=new URL(req.url())
      if (target.origin===baseURL) return route.continue()
      if (target.pathname!=='/rest/v1/lantern_saves') return route.abort()
      const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,PATCH,OPTIONS',
        'Access-Control-Allow-Headers':req.headers()['access-control-request-headers']??'*'}
      if (req.method()==='OPTIONS') return route.fulfill({status:204,headers})
      if (req.method()==='POST' && !row) row=req.postDataJSON()
      if (req.method()==='PATCH' && target.searchParams.get('revision')==='eq.'+row?.revision) row=req.postDataJSON()
      const data=req.method()==='GET'?row:(row && {revision:row.revision})
      const single=req.headers().accept?.includes('vnd.pgrst.object')
      return route.fulfill({json:single?data:(data?[data]:[]),headers})
    })
    return ctx.newPage()
  }
  const saved=(p:Page)=>p.getByRole('button',{name:'Game saves · Saved'})
  try {
    const one=await device()
    await one.goto(url+'?start')
    await expect(saved(one)).toBeVisible()
    for(const [width,height] of [[340,740],[360,780],[390,844],[412,915]]) {
      await one.setViewportSize({width,height})
      await expect(one.getByText(/Ready · Poison/)).toBeVisible()
      const size=await one.locator('footer').evaluate(el=>[document.documentElement.scrollWidth,Math.ceil(el.getBoundingClientRect().bottom)])
      console.log('Phone',width,height,'content width and bottom',size)
      await one.screenshot({path:test.info().outputPath('phone-'+width+'.jpg')})
      expect(size[0]).toBeLessThanOrEqual(width)
      expect.soft(size[1]).toBeLessThanOrEqual(height)
    }
    await one.keyboard.press('2')
    await one.keyboard.press('ArrowRight')
    await expect(one.getByText('Cast at A4')).toBeVisible()
    await one.keyboard.press('ArrowRight')
    await expect(one.getByText('Cast at B3')).toBeVisible()
    await one.keyboard.press('p')
    await expect(one.getByText('B3 queued')).toBeVisible()
    await one.keyboard.press('5')
    await one.context().setOffline(true)
    await one.getByRole('button',{name:/Discard Snow Flurry/}).click()
    await expect(one.getByText('Discard used')).toBeVisible()
    await expect(one.getByRole('button',{name:/Game saves · Offline/})).toBeVisible()
    await one.context().setOffline(false)
    await expect(saved(one)).toBeVisible()
    await one.reload()
    await expect(one.getByText('Discard used')).toBeVisible()
    const two=await device()
    await two.goto(url)
    await expect(two.getByText('Discard used')).toBeVisible()
    await expect(two.getByText('Turn 5/8')).toBeVisible()
    await saved(two).click()
    await expect(two.getByRole('dialog')).toContainText('Saved on this device and in your account')
    const download=two.waitForEvent('download')
    await two.getByText('Download game backup').click()
    expect((await download).suggestedFilename()).toContain('lantern-pass')
  } finally {
    await Promise.all(devices.map(ctx=>ctx.close()))
  }
})
