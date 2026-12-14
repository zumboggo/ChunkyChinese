import {readFileSync} from 'node:fs'
import {test, expect} from '@playwright/test'
import {selectSettings} from './helpers/settings'

test('an imported layered SVG episode keeps its notebook, Mandarin audio and bookmark offline', async ({page, context}, info) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  const pack = JSON.parse(readFileSync('stories/animated/gate-in-the-mist.json','utf8'))
  const set = JSON.parse(readFileSync('public/stories/animated/sets/classroom-morning/set.json','utf8'))
  for (const image of [set,...set.stage.layers]) {
    image.src = 'data:image/webp;base64,' + readFileSync('public/'+image.src,'base64')
  }
  pack.title = 'Notebook rehearsal'
  pack.assets.backgrounds = {school:set}
  pack.script = [
    'story 2','scene school','show Guide neutral at student_desk_left','show Guardian curious at doorway',
    'object notebook hold Guide','object notebook open','camera shoulder Guardian Guide cut',
    'Guide: 别怕。我和你一起走。','object notebook put student_desk_left','camera insert notebook cut',
    'Guardian: 等一下！你们要去哪里？','end'
  ].join('\n')
  await page.goto('/')
  await page.getByRole('button',{name:'Settings',exact:true}).first().click()
  await selectSettings(page,'Imports & Packs')
  await page.getByLabel('Episode ZIP or JSON').setInputFiles({name:'stage.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pack))})
  await expect(page.getByRole('status').filter({hasText:'Notebook rehearsal is ready'})).toBeVisible()
  await page.getByRole('button',{name:'Game',exact:true}).click()
  const choose = page.getByRole('button',{name:'Choose story: Daily Life'})
  await choose.click()
  const options = page.getByLabel('Episode',{exact:true})
  const id = await options.getByText(/Notebook rehearsal/).getAttribute('value')
  await options.selectOption(id!)
  const play = page.getByRole('button',{name:'Play / resume episode',exact:true})
  await play.click()
  await expect(page.locator('[data-set=school] [data-held-item="open-notebook"]')).toBeVisible()
  await expect(page.locator('.episode-line')).toContainText('bié')
  await context.setOffline(true)
  await page.getByRole('button',{name:'Play audio',exact:true}).click()
  await expect(page.locator('svg.puppet-speaking')).toHaveCount(1)
  const next = page.getByRole('button',{name:'Continue →',exact:true})
  for(let i=0;i<4 && !await page.locator('[data-shot=insert]').count();i++) await next.click()
  await expect(page.locator('[data-stage-object=notebook][data-state=open]')).toBeVisible()
  await expect(page.locator('.episode-line')).toContainText('等')
  await page.screenshot({path:info.outputPath('notebook.png')})
  await page.getByRole('button',{name:'← Story library',exact:true}).click()
  await play.click()
  await expect(page.locator('[data-shot=insert] [data-stage-object=notebook]')).toBeVisible()
})
