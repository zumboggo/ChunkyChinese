import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
test.use({serviceWorkers:'block'})
const pack=JSON.parse(readFileSync('public/stories/animated/gate-in-the-mist.json','utf8'))
pack.script=`story 2
scene rift
show Guide neutral left
show Guardian neutral right
activity Guide walk right steady
Guide: 别怕。我和你一起走。
activity Guide stop
react Guide nod
Guardian: 等一下！你们要去哪里？
prop Guide sword
Guide: 我们想回家。
end`
test('walking blends through Continue, prop holding and resume',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>{const get=Storage.prototype.getItem;Storage.prototype.getItem=function(key){if(key.includes(':encounters:v1:'))return JSON.stringify({count:1,encounters:Array.from({length:3},()=>({chinese:true,english:false,showChinese:true,showPinyin:true,showGloss:true})),englishPause:3,readingSeconds:5,automaticChoices:false,choiceDelay:0});return get.call(this,key)}})

 await page.route('**/stories/animated/gate-in-the-mist.json',r=>r.fulfill({json:pack}))
 await page.goto('/');await page.getByRole('button',{name:'Game',exact:true}).click()
 await page.locator('.library-toolbox>summary').click()
 await page.getByText('Practice & demonstrations',{exact:true}).click()
 await page.getByRole('button',{name:'Play demonstration',exact:true}).click()
 const walker=page.locator('[data-actor="Guide"] [data-activity="walk"]')
 await expect(walker).toBeVisible()
 const leg=walker.locator('[data-leg="left"] path').first()
 const before=await leg.getAttribute('d');await expect.poll(()=>leg.getAttribute('d')).not.toBe(before)
 await page.getByRole('button',{name:'Continue →',exact:true}).click()
 await expect(page.locator('[data-activity="walk"]')).toHaveCount(0)
 await page.waitForTimeout(550)
 await page.screenshot({path:`output/grounded-animation-${test.info().project.name.replace(/ /g,'-')}.png`})
 await page.getByRole('button',{name:'Continue →',exact:true}).click()
 await expect(page.locator('[data-prop="sword"]')).toBeVisible()
 await page.getByRole('button',{name:'← Story library',exact:true}).click()
 await page.locator('.library-toolbox>summary').click()
 await page.getByText('Practice & demonstrations',{exact:true}).click()
 await page.getByRole('button',{name:'Play demonstration',exact:true}).click()
 await expect(page.locator('[data-prop="sword"]')).toBeVisible()
 await page.emulateMedia({reducedMotion:'reduce'})
 await expect(page.locator('.puppet-still')).toHaveCount(2)
 expect(errors).toEqual([])
})
