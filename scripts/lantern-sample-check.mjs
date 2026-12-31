import {chromium} from '@playwright/test'
import {mkdir,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const html=await readFile('lantern-sample.html','utf8')
await mkdir('screens',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:412,height:915},isMobile:true,hasTouch:true})
  page.setDefaultTimeout(6000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>route.abort())
  await page.setContent(html)
  const capture=async name=>{
    const dim=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,document.documentElement.scrollHeight])
    console.log(name,dim)
    const img=await page.screenshot({type:'jpeg',quality:88,path:'screens/'+name+'.jpg',animations:'disabled'})
    // A self-contained sample-only preview for the mobile test log.
    for (const part of img.toString('base64').match(/.{1,4000}/g)) console.log('LP-'+name+' '+part)
    assert.equal(dim[0],dim[1])
  }
  await page.locator('.lp-hand').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await capture('phone')
  await page.setViewportSize({width:360,height:800})
  await page.getByRole('button',{name:/Inspect Red Panda/}).click()
  await page.getByRole('dialog').waitFor()
  await page.getByRole('button',{name:/Close/}).click()
  await page.setViewportSize({width:1280,height:800})
  await page.screenshot({type:'jpeg',quality:87,path:'screens/desktop.jpg',animations:'disabled'})
  assert.equal(await page.locator('.lp-hand').getByRole('button').count(),4)
  await page.setViewportSize({width:340,height:740})
  await capture('small')
  const click=name=>page.getByRole('button',{name}).click()
  await click(/My deck/)
  await click(/Frostpeak, /)
  await capture('deck')
  await click(/Show all factions/)
  await click(/Back to battle/)
  await click(/C2, place Red Panda/)
  await click('Preview')
  await click('Previous step')
  await click('Back to orders')
  await click(/Undo/)
  await click(/Discard Red Panda/)
  await page.getByText(/Discard used/).waitFor()
  assert.deepEqual(errors,[])
} finally {await browser.close()}
