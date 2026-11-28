import { chromium } from 'playwright-core'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const APP = process.env.APP_URL || 'http://127.0.0.1:4174'
const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const context = await browser.newContext({ viewport: { width: 480, height: 960 }, hasTouch: true, isMobile: true })
const page = await context.newPage()
await page.goto(`${APP}/#/features`)
await page.waitForSelector('.glass', { timeout: 20000 })
await page.waitForTimeout(1200)
const r = await page.evaluate(() => ({
  coarse: matchMedia('(pointer: coarse)').matches,
  glassBeforeAnim: Array.from(document.querySelectorAll('.glass')).slice(0, 4).map(el => getComputedStyle(el, '::before').animationName),
}))
console.log(JSON.stringify(r))
await page.getByText('经历项目化', { exact: false }).first().click()
await page.waitForTimeout(700)
const sheet = await page.evaluate(() => {
  const chips = document.querySelector('.sheet-body .filter-chips button')
  return { popup: !!document.querySelector('.adm-popup'), chipBackdrop: chips ? getComputedStyle(chips).backdropFilter : 'n/a' }
})
console.log(JSON.stringify(sheet))
await browser.close()
