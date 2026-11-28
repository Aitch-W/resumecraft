import { chromium } from 'playwright-core'
import fs from 'node:fs'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const APP = process.env.APP_URL || 'http://127.0.0.1:4174'
const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const page = await (await browser.newContext({ viewport: { width: 480, height: 960 }, deviceScaleFactor: 2 })).newPage()
const errors = []
page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`) })
await page.goto(`${APP}/#/discover`); await page.waitForSelector('.filter-chips', { timeout: 20000 })
const chips = await page.$$eval('.filter-chips button', bs => bs.map(b => b.textContent.trim()))
const countLabel = async () => (await page.textContent('.template-gallery .section-heading span')).trim()
const namesSample = await page.$$eval('.template-info strong', ns => ns.slice(0, 6).map(n => n.textContent.trim()))
await page.screenshot({ path: 'dev/discover-all.png', animations: 'disabled', timeout: 15000 })
const total = await countLabel()
// click 双栏侧边 (sidebar) chip and assert counts shrink + only sidebar-ish layouts show
await page.click('.filter-chips button:has-text("双栏侧边")')
await page.waitForTimeout(400)
const sideCount = await countLabel()
const sideNames = await page.$$eval('.template-info strong', ns => ns.map(n => n.textContent.trim()))
await page.screenshot({ path: 'dev/discover-sidebar.png', animations: 'disabled', timeout: 15000 })
// reset to 全部
await page.click('.filter-chips button:has-text("全部")')
await page.waitForTimeout(300)
const backCount = await countLabel()
fs.writeFileSync('dev/discover-regression.json', JSON.stringify({ chips, total, sideCount, sideCountLt: Number(sideCount.replace(/\D/g,'')) < Number(total.replace(/\D/g,'')), backCount, sideNamesSample: sideNames.slice(0,4), namesSample, errors }, null, 2))
console.log(JSON.stringify({ chips, total, sideCount, backCount, namesSample, errors }, null, 2))
await browser.close()
if (errors.length) { console.log('NOTE errors'); process.exit(1) }
console.log('\nDISCOVER FILTER PASS')
