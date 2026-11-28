// 参赛帖展示截图：移动端 390x844@2x + 桌面端 1440x900。
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const APP = process.env.APP_URL || 'http://localhost:5173'
const OUT = process.env.OUT_DIR || path.resolve(process.cwd(), '../../post-assets')
fs.mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const errors = []
const shot = async (page, name) => {
  await page.waitForTimeout(1100)
  await page.screenshot({ path: path.join(OUT, name) })
  console.log('shot', name)
}

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
  isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
})
const page = await mobile.newPage()
page.on('pageerror', e => errors.push('pageerror: ' + e.message))
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()) })

await page.goto(APP + '/#/', { waitUntil: 'networkidle' })
await shot(page, 'post-home.png')

const firstId = await page.evaluate(() => JSON.parse(localStorage.getItem('resumecraft.resumes.v1'))[0].id)
await page.goto(APP + '/#/editor/' + firstId)
await shot(page, 'post-editor.png')

// 分享链接：用与 src/share.ts 相同的编码，数据内嵌 URL
const shareData = await page.evaluate(() => {
  const resumes = JSON.parse(localStorage.getItem('resumecraft.resumes.v1'))
  const stored = JSON.parse(localStorage.getItem('resumecraft.templates.v1') || '[]')
  const resume = resumes[0]
  const template = stored.find(t => t.id === resume.templateId)
  const bytes = new TextEncoder().encode(JSON.stringify({ resume, template }))
  let binary = ''
  bytes.forEach(b => { binary += String.fromCharCode(b) })
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
})
await page.goto(APP + '/#/share/' + shareData)
await shot(page, 'post-share.png')

await page.goto(APP + '/#/discover')
await shot(page, 'post-discover.png')

await page.goto(APP + '/#/features')
await shot(page, 'post-features.png')

await page.goto(APP + '/#/interview')
await shot(page, 'post-interview.png')

await page.goto(APP + '/#/create')
await shot(page, 'post-create.png')

// 离线横幅：编辑页断网
await page.goto(APP + '/#/editor/' + firstId)
await page.waitForTimeout(800)
await mobile.setOffline(true)
await page.waitForTimeout(600)
await page.screenshot({ path: path.join(OUT, 'post-offline.png') })
console.log('shot post-offline.png')
await mobile.setOffline(false)

// AI 人机验证弹窗（本地 dev 网关）
await page.evaluate(() => localStorage.setItem('resumecraft.ai-gateway.v1', 'http://localhost:8787'))
await page.goto(APP + '/#/features')
await page.waitForTimeout(900)
const aiBtn = page.locator('button:has-text("润色"), [role="button"]:has-text("润色")').first()
if (await aiBtn.count()) {
  await aiBtn.click()
  await page.waitForTimeout(1200)
  await page.screenshot({ path: path.join(OUT, 'post-ai-gate.png') })
  console.log('shot post-ai-gate.png')
} else {
  console.log('skip ai-gate: no 润色 button on features')
}

const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 })
const dpage = await desktop.newPage()
dpage.on('pageerror', e => errors.push('desktop pageerror: ' + e.message))
await dpage.goto(APP + '/#/', { waitUntil: 'networkidle' })
await dpage.waitForTimeout(1400)
await dpage.screenshot({ path: path.join(OUT, 'post-desktop.png') })
console.log('shot post-desktop.png')

await browser.close()
console.log('errors:', errors.length ? errors : 'none')