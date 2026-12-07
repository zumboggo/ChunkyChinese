import { expect, test } from '@playwright/test'
import JSZip from 'jszip'
import { readFile } from 'node:fs/promises'

test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } })

test('downloads selected lesson types as a ZIP on a phone', async ({ page }) => {
  await page.route('**/listening/*.mp3', route => route.fulfill({ contentType: 'audio/mpeg', body: Buffer.from('ID3-test-audio') }))
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Go to dashboard', exact: true }).click()
  await page.locator('.dashboard-mode-card.listen-start').click()
  const section = page.getByRole('region', { name: 'Take your lessons with you' })
  await section.scrollIntoViewIfNeeded()
  await expect(section.getByRole('button', { name: /Download all/ })).toBeEnabled()
  for (const box of await section.getByRole('checkbox').all()) if (await box.isEnabled()) await box.uncheck()
  await expect(section.getByRole('button', { name: /Download all/ })).toBeDisabled()
  await section.getByRole('checkbox', { name: /Deliveries/ }).check()
  await expect(section.getByRole('button', { name: 'Download all (4 MP3s)' })).toBeEnabled()
  const downloadEvent = page.waitForEvent('download')
  await section.getByRole('button', { name: 'Download all (4 MP3s)' }).click()
  const download = await downloadEvent
  expect(download.suggestedFilename()).toBe('Chunky-Chinese-MP3s.zip')
  const zip = await JSZip.loadAsync(await readFile((await download.path())!))
  expect(Object.keys(zip.files)).toHaveLength(4)
  expect(Object.keys(zip.files).every(name => name.endsWith('.mp3'))).toBe(true)
  await expect(section.getByRole('link', { name: 'Save ZIP' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
