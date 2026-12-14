import {readFileSync} from 'node:fs'
import {test, expect} from '@playwright/test'
import {selectSettings} from './helpers/settings'

for(const surface of [false,true]) {
const scenario=surface?'an imported surface pickup and return':'an imported layered SVG episode';
test(scenario+' keeps its notebook, Mandarin audio and bookmark offline', async ({page, context}, info) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  const pack = JSON.parse(readFileSync('stories/animated/gate-in-the-mist.json','utf8'))
  const set = JSON.parse(readFileSync('public/stories/animated/sets/classroom-morning/set.json','utf8'))
  for (const image of [set,...set.stage.layers]) {
    image.src = 'data:image/webp;base64,' + readFileSync('public/'+image.src,'base64')
  }
  if(surface)set.stage.objects.notebook.surface={angle:-5}
  pack.title = 'Notebook rehearsal'
  pack.assets.backgrounds = {school:set}
  // An imported character may have a new script identifier and its original series art.
  pack.assets.characters.Guide = JSON.parse(readFileSync('stories/animated/moonlight-08-v2.json','utf8')).assets.characters.Hyun
  pack.script = [
    'story 2','scene school','show Guide neutral at student_desk_left','show Guardian curious at doorway',
    surface?'object notebook pickup Guide':'object notebook hold Guide','object notebook open','camera shoulder Guardian Guide cut',
    '# acting Guide polite-disbelief','# acting Guardian deadpan','Guide: 别怕。我和你一起走。',surface?'object notebook return':'object notebook put student_desk_left','camera insert notebook cut',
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
  const guide = page.locator('[data-actor="Guide"]');
  await expect(guide.locator('[data-performance-profile="weed"] [data-weed-option="A"] [data-lip-curve]')).toBeVisible()
  await expect(guide.locator('svg[data-intention="polite-disbelief"]')).toBeVisible()
  await expect(page.locator('[data-actor="Guardian"] svg[data-intention="deadpan"]')).toBeAttached()
  await expect(page.locator('.episode-line')).toContainText('bié')
  await context.setOffline(true)
  await page.getByRole('button',{name:'Play audio',exact:true}).click()
  await expect(page.locator('svg.puppet-speaking')).toHaveCount(1)
  const next = page.getByRole('button',{name:'Continue →',exact:true})
  for(let i=0;i<4 && !await page.locator('[data-shot=insert]').count();i++) await next.click()
  const dock=surface?'[data-surface-object="notebook"]':'[data-stage-object="notebook"][data-state="open"]';
  await expect(page.locator(dock)).toBeVisible();
  if(surface)await expect(page.locator(dock+' [data-held-item="open-notebook"]')).toHaveCount(1);
  await expect(page.locator('.episode-line')).toContainText('等')
  await page.screenshot({path:info.outputPath('notebook.png')})
  await page.getByRole('button',{name:'← Story library',exact:true}).click()
  await play.click()
  await expect(page.locator('[data-shot=insert] '+dock)).toBeVisible()
})
}
