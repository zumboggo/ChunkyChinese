import {test,expect,type Page} from '@playwright/test'

async function startEpisode(page:Page,index:number){
 await page.getByRole('button',{name:'Choose story: Legendary Moonlight Sculptor'}).click();
 await page.getByLabel('Episode',{exact:true}).selectOption({index});
 await page.getByLabel('More episode options',{exact:true}).click();
 await page.getByRole('button',{name:'Restart episode',exact:true}).click();
 await enterPlayer(page);
}
async function enterPlayer(page:Page){
 const controls=page.locator('.episode-settings>summary');
 const intro=page.getByRole('button',{name:/^(?:Skip context|Continue to teaser|Skip intro|Continue to episode) →$/});
 await expect(async()=>{
  if(await intro.isVisible())await intro.click();
  await expect(controls).toBeVisible({timeout:1200});
 }).toPass({timeout:20000});
}
test('episode settings stay tucked away and persist between episodes and reloads',async({page},info)=>{
 await page.goto('/')
 await page.getByRole('button',{name:'Game',exact:true}).click()
 await startEpisode(page,0)
 const settings=page.locator('.episode-settings')
 await expect(settings).toBeVisible()
 await expect(page.getByRole('button',{name:/Pause scene motion/})).toHaveCount(0)
 await expect(page.getByLabel('Game text size')).toBeHidden()
 await page.screenshot({path:info.outputPath('episode-settings.png'),fullPage:true})
 await settings.locator(':scope>summary').click()
 await page.getByLabel('Game text size').selectOption('2')
 await page.getByRole('checkbox',{name:'Chinese characters',exact:true}).uncheck()
 await page.getByRole('checkbox',{name:'Pinyin',exact:true}).uncheck()
 await page.getByRole('checkbox',{name:'English text',exact:true}).uncheck()
 await expect(page.locator('.episode-line strong,.episode-line .reader-interlinear-pinyin,.episode-line .reader-interlinear-gloss')).toHaveCount(0)
 await expect(page.getByRole('button',{name:'Play audio',exact:true})).toBeVisible()
 await settings.getByText('Sound & motion',{exact:true}).click()
 await page.getByLabel('Voice volume',{exact:true}).fill('0.4')
 await page.getByLabel('Sound captions',{exact:true}).check()
 await page.getByLabel('Effects volume',{exact:true}).fill('0.2')
 await page.getByLabel('Pause scene motion',{exact:true}).check()
 await expect(page.locator('.story-stage')).toHaveAttribute('data-idle-paused','true')
 await page.getByLabel('Reduce motion',{exact:true}).check()
 await settings.locator(':scope>summary').focus()
 await page.keyboard.press('Escape')
 await expect(page.getByLabel('Game text size')).toBeHidden()
 await page.getByRole('button',{name:'← Story library',exact:true}).click()
 await startEpisode(page,1)
 await settings.locator(':scope>summary').click()
 await expect(page.getByLabel('Game text size')).toHaveValue('2')
 await expect(page.getByRole('checkbox',{name:'Chinese characters',exact:true})).not.toBeChecked()
 await expect(page.getByRole('checkbox',{name:'Pinyin',exact:true})).not.toBeChecked()
 await expect(page.getByRole('checkbox',{name:'English text',exact:true})).not.toBeChecked()
 await expect(page.locator('.episode-line strong,.episode-line .reader-interlinear-pinyin,.episode-line .reader-interlinear-gloss')).toHaveCount(0)
 await settings.getByText('Sound & motion',{exact:true}).click()
 await expect(page.getByLabel('Voice volume',{exact:true})).toHaveValue('0.4')
 await expect(page.getByLabel('Effects volume',{exact:true})).toHaveValue('0.2')
 await expect(page.getByLabel('Sound captions',{exact:true})).toBeChecked()
 await expect(page.getByLabel('Reduce motion',{exact:true})).toBeChecked()
 await expect(page.getByLabel('Pause scene motion',{exact:true})).toBeChecked()
 await page.getByRole('button',{name:'Continue →',exact:true}).click()
 await page.reload()
 await page.getByRole('button',{name:'Game',exact:true}).click()
 await page.getByRole('button',{name:'Play / resume episode',exact:true}).click()
 await enterPlayer(page)
 await settings.locator(':scope>summary').click()
 await settings.getByText('Sound & motion',{exact:true}).click()
 await expect(page.getByLabel('Voice volume',{exact:true})).toHaveValue('0.4')
 await expect(page.getByLabel('Game text size')).toHaveValue('2')
 await expect(page.getByRole('checkbox',{name:'Chinese characters',exact:true})).not.toBeChecked()
 await expect(page.getByRole('checkbox',{name:'Pinyin',exact:true})).not.toBeChecked()
 await expect(page.getByRole('checkbox',{name:'English text',exact:true})).not.toBeChecked()
 await expect(page.locator('.episode-line strong,.episode-line .reader-interlinear-pinyin,.episode-line .reader-interlinear-gloss')).toHaveCount(0)
})
