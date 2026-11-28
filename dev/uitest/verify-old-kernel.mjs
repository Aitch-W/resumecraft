// Simulate old in-app kernels (WeChat X5 / Quark U4, Chrome < 88): no aspect-ratio.
// polyfills.ts adds .no-aspect-ratio when CSS.supports says no; we also force the
// property off so the padding-top fallbacks are the only source of ratio heights.
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const APP = process.env.APP_URL || 'http://127.0.0.1:4174'
const out = []
const log = (label, data) => { out.push({ label, data }); console.log(label, JSON.stringify(data)) }

const profile = { name: '王小明', nameEn: 'Wang Xiaoming', title: '前端开发实习生', phone: '138-0000-0000', email: 'demo@example.com', gender: '女', age: '20', salary: '', freshGrad: '是', gradYear: '2027', workYears: '1年以内', base: '杭州', remote: true, arrival: '可立即到岗', duration: '6个月以上长期实习', daysPerWeek: '5天', website: 'demo.example.com', github: 'github.com/example', summary: '示例大学软件工程大二。' }
const resume = {
  id: 'r-test', name: '前端实习·秋招版', updatedAt: new Date().toISOString(), templateId: 'xu-017', profile,
  modules: [
    { id: 'm-edu', type: 'education', title: '教育背景', organization: '示例大学', period: '2023.09 - 2027.06', description: '软件工程本科，GPA 3.6/4.0。', school: '示例大学', degree: '本科', major: '软件工程' },
    { id: 'm-int', type: 'internship', title: '实习经历', organization: '某科技公司', role: '前端开发实习生', period: '2025.07 - 2025.12', description: '负责移动端 H5 活动页开发，首屏加载从 3.2s 优化到 1.4s。' },
  ],
}

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const context = await browser.newContext({ viewport: { width: 480, height: 960 }, deviceScaleFactor: 2 })
await context.addInitScript(([r, p]) => {
  localStorage.setItem('resumecraft.resumes.v1', JSON.stringify([r]))
  localStorage.setItem('resumecraft.profile.v1', JSON.stringify(p))
  const orig = CSS.supports.bind(CSS)
  CSS.supports = (...args) => (String(args[0]).includes('aspect-ratio') || String(args[1] || '').includes('aspect-ratio')) ? false : orig(...args)
}, [resume, profile])
const page = await context.newPage()
const killRatio = async () => {
  for (let i = 0; i < 4; i++) {
    try { await page.addStyleTag({ content: '*{aspect-ratio:auto !important}' }); return } catch { await page.waitForTimeout(1200) }
  }
  throw new Error('killRatio failed')
}

await page.goto(`${APP}/#/editor/r-test`)
await page.waitForTimeout(1600)
await killRatio()
await page.waitForSelector('.resume-page:not(.is-measuring)', { timeout: 20000 })
await page.click('.template-switch')
await page.waitForSelector('.template-switch-grid', { timeout: 20000 })
await page.waitForTimeout(3000)
const sw = await page.evaluate(() => ({
  htmlClass: document.documentElement.className,
  thumbs: Array.from(document.querySelectorAll('.template-switch-thumb')).slice(0, 4).map(el => {
    const r = el.getBoundingClientRect()
    const inner = el.querySelector('.template-thumb')
    const ir = inner?.getBoundingClientRect()
    return { w: Math.round(r.width), h: Math.round(r.height), innerH: ir ? Math.round(ir.height) : 0, page: Boolean(el.querySelector('.template-thumb-page')) }
  }),
}))
log('old-switch', sw)
await page.screenshot({ path: 'dev/old-switch.png', animations: 'disabled', timeout: 15000 })

await page.goto(`${APP}/#/discover`)
await killRatio()
await page.waitForSelector('.template-grid', { timeout: 20000 })
await page.waitForTimeout(2500)
const disc = await page.evaluate(() => Array.from(document.querySelectorAll('.template-preview')).slice(0, 4).map(el => {
  const r = el.getBoundingClientRect()
  return { w: Math.round(r.width), h: Math.round(r.height), page: Boolean(el.querySelector('.template-thumb-page')) }
}))
log('old-discover', disc)
await page.screenshot({ path: 'dev/old-discover.png', animations: 'disabled', timeout: 15000 })

await page.goto(`${APP}/#/create`)
await killRatio()
await page.waitForSelector('.create-template-thumb, .template-grid', { timeout: 20000 })
await page.waitForTimeout(2500)
const cre = await page.evaluate(() => Array.from(document.querySelectorAll('.create-template-thumb')).slice(0, 4).map(el => {
  const r = el.getBoundingClientRect()
  return { w: Math.round(r.width), h: Math.round(r.height), page: Boolean(el.querySelector('.template-thumb-page')) }
}))
log('old-create', cre)
await page.screenshot({ path: 'dev/old-create.png', animations: 'disabled', timeout: 15000 })

fs.writeFileSync('dev/old-kernel-regression.json', JSON.stringify({ results: out }, null, 2))
await browser.close()
console.log('\nOLD KERNEL INSPECTION DONE')