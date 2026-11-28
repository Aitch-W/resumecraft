import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const APP = process.env.APP_URL || 'http://127.0.0.1:4174'
const out = []
const log = (label, data) => { out.push({ label, data }); console.log(label, JSON.stringify(data)) }
const errors = []
const fontWarns = []

const profile = {
  name: '王小明', nameEn: 'Wang Xiaoming', title: '前端开发实习生', phone: '138-0000-0000',
  email: 'demo@example.com', gender: '女', age: '20', salary: '', freshGrad: '是', gradYear: '2027',
  workYears: '1年以内', base: '杭州', remote: true, arrival: '可立即到岗', duration: '6个月以上长期实习',
  daysPerWeek: '5天', website: 'demo.example.com', github: 'github.com/example', summary: '示例大学软件工程大二，专注 React 与移动端体验，有两段实习与三个开源项目贡献。',
}
const resume = {
  id: 'r-test', name: '前端实习·秋招版', updatedAt: new Date().toISOString(), templateId: 'xu-017', profile,
  modules: [
    { id: 'm-edu', type: 'education', title: '教育背景', organization: '示例大学', role: '', period: '2023.09 - 2027.06', description: '软件工程本科，GPA 3.6/4.0，主修数据结构、操作系统、Web 开发。', school: '示例大学', degree: '本科', major: '软件工程' },
    { id: 'm-int', type: 'internship', title: '实习经历', organization: '某科技公司', role: '前端开发实习生', period: '2025.07 - 2025.12', description: '负责移动端 H5 活动页开发，首屏加载从 3.2s 优化到 1.4s。\n搭建组件库文档站，覆盖 20+ 组件，团队复用率提升 40%。' },
    { id: 'm-proj', type: 'project', title: '项目经历', organization: 'ResumeCraft', role: '独立开发', period: '2026.03 - 至今', description: '移动优先的离线简历 PWA，50 套模板、拖拽排序、预览即导出 PDF。\nService Worker 网络-first 壳缓存，微信/夸克内嵌浏览器兼容。' },
    { id: 'm-skill', type: 'skills', title: '技能与证书', organization: '', role: '', period: '', description: 'React / TypeScript / Vite / Node.js，英语六级 560。' },
  ],
}

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const context = await browser.newContext({ viewport: { width: 480, height: 960 }, deviceScaleFactor: 2, acceptDownloads: true })
await context.addInitScript(([r, p]) => {
  localStorage.setItem('resumecraft.resumes.v1', JSON.stringify([r]))
  localStorage.setItem('resumecraft.profile.v1', JSON.stringify(p))
}, [resume, profile])
const page = await context.newPage()
page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
page.on('console', m => {
  const text = m.text()
  if (m.type() === 'error') errors.push(`console: ${text}`)
  if (/failed to fetch|font/i.test(text) && m.type() === 'warning') fontWarns.push(text)
})

// --- online first visit: let SW cache the shell ---
await page.goto(`${APP}/#/editor/r-test`)
await page.waitForSelector('.resume-page:not(.is-measuring)', { timeout: 30000 })
await page.evaluate(() => document.fonts.ready)
const swReady = await page.evaluate(async () => {
  const deadline = Date.now() + 15000
  while (Date.now() < deadline) {
    if (navigator.serviceWorker?.controller) return true
    await new Promise(r => setTimeout(r, 300))
  }
  return false
})
log('sw-controller-online', { swReady })

// --- centered template screenshots: normal vs compact ---
const paper = page.locator('.resume-paper').first()
await paper.screenshot({ path: 'dev/batch-centered-normal.png', timeout: 15000 })
await page.getByRole('button', { name: '导出 / 分享' }).click()
await page.waitForSelector('.export-density', { timeout: 10000 })
await page.locator('.export-density button', { hasText: '紧凑' }).click()
await page.waitForTimeout(2500)
await page.locator('.sheet-title button:visible', { hasText: '关闭' }).first().click()
await page.waitForTimeout(800)
const densityNow = await page.evaluate(() => document.querySelector('.resume-paper')?.className || '')
log('density-after-toggle', { className: densityNow.slice(0, 160) })
await paper.screenshot({ path: 'dev/batch-centered-compact.png', timeout: 15000 })

// --- go offline, reload, export PDF ---
await context.setOffline(true)
await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 })
await page.waitForSelector('.resume-page:not(.is-measuring)', { timeout: 30000 })
await page.evaluate(() => document.fonts.ready)
log('offline-reload', { rendered: true })
const fontCheck = await page.evaluate(() => ({
  puhuitiLoaded: document.fonts.check('16px "Alibaba PuHuiTi"'),
  inlineStyle: !!document.querySelector('style[data-fonts="puhuiti-inline"]'),
}))
log('offline-fonts', fontCheck)

await page.getByRole('button', { name: '导出 / 分享' }).click()
await page.waitForSelector('.export-options', { timeout: 10000 })
const [download] = await Promise.all([
  page.waitForEvent('download', { timeout: 90000 }),
  page.locator('.export-options button', { hasText: '导出 PDF' }).click(),
])
const pdfPath = 'dev/offline-export.pdf'
await download.saveAs(pdfPath)
const pdf = fs.readFileSync(pdfPath)
log('offline-pdf', { bytes: pdf.length, suggestedName: download.suggestedFilename() })

// extract first embedded JPEG (DCTDecode stream) for visual proof
let start = -1
for (let i = 0; i < pdf.length - 3; i++) {
  if (pdf[i] === 0xff && pdf[i + 1] === 0xd8 && pdf[i + 2] === 0xff) { start = i; break }
}
let jpgOk = false
if (start >= 0) {
  for (let i = start + 3; i < pdf.length - 1; i++) {
    if (pdf[i] === 0xff && pdf[i + 1] === 0xd9) {
      fs.writeFileSync('dev/offline-export-page1.jpg', pdf.subarray(start, i + 2))
      jpgOk = true
      break
    }
  }
}
log('jpeg-extract', { start, jpgOk })
log('font-warnings', { count: fontWarns.length, samples: fontWarns.slice(0, 3) })
log('errors', errors)

fs.writeFileSync('dev/offline-export-regression.json', JSON.stringify({ out, errors, fontWarns }, null, 2))
await browser.close()
const pass = swReady && fontCheck.puhuitiLoaded && pdf.length > 50000 && jpgOk && fontWarns.length === 0 && errors.length === 0
console.log(pass ? 'OFFLINE-EXPORT PASS' : 'OFFLINE-EXPORT FAIL')
process.exit(pass ? 0 : 1)