// 补截：AI 人机验证弹窗（面试入口，本地 dev 网关）
import { chromium } from 'playwright-core'
import path from 'node:path'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const APP = process.env.APP_URL || 'http://localhost:5173'
const OUT = process.env.OUT_DIR || path.resolve(process.cwd(), '../../post-assets')

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await ctx.addInitScript(() => localStorage.setItem('resumecraft.ai-gateway.v1', 'http://localhost:8787'))
const page = await ctx.newPage()
page.on('pageerror', e => console.log('pageerror:', e.message))
await page.goto(APP + '/#/interview', { waitUntil: 'networkidle' })
await page.waitForTimeout(1000)
await page.locator('text=开始看题').first().click()
await page.waitForTimeout(800)
await page.locator('button:has-text("生成全部问答")').first().click()
await page.waitForTimeout(2000)
await page.screenshot({ path: path.join(OUT, 'post-ai-gate.png') })
console.log('shot post-ai-gate.png')
await browser.close()