import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const APP = process.env.APP_URL || 'http://127.0.0.1:4174'
const out = []
const log = (label, data) => { out.push({ label, data }); console.log(label, JSON.stringify(data)) }
const errors = []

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
const context = await browser.newContext({ viewport: { width: 480, height: 960 }, deviceScaleFactor: 2 })
await context.addInitScript(([r, p]) => {
  localStorage.setItem('resumecraft.resumes.v1', JSON.stringify([r]))
  localStorage.setItem('resumecraft.profile.v1', JSON.stringify(p))
}, [resume, profile])
const page = await context.newPage()
page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`) })

// --- create page: import card contrast ---
await page.goto(`${APP}/#/create`)
await page.waitForSelector('.quick-primary', { timeout: 20000 })
await page.waitForTimeout(1200)
const card = await page.evaluate(() => {
  const el = document.querySelector('.quick-primary')
  const cs = getComputedStyle(el)
  return {
    supportsBackdrop: CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)'),
    backgroundImage: cs.backgroundImage.slice(0, 120),
    backgroundColor: cs.backgroundColor,
    color: cs.color,
    aspectRatioSupported: CSS.supports('aspect-ratio', '1 / 1'),
  }
})
log('import-card', card)
await page.screenshot({ path: 'dev/batch-create.png', animations: 'disabled', timeout: 15000 })

// --- editor: template switch sheet thumbnails ---
await page.goto(`${APP}/#/editor/r-test`)
await page.waitForSelector('.resume-page:not(.is-measuring)', { timeout: 20000 })
await page.click('.template-switch')
await page.waitForSelector('.template-switch-grid', { timeout: 20000 })
await page.waitForTimeout(3500)
const thumbs = await page.evaluate(() => {
  return Array.from(document.querySelectorAll('.template-switch-thumb')).slice(0, 12).map(el => {
    const r = el.getBoundingClientRect()
    const inner = el.querySelector('.template-thumb-page')
    const ir = inner?.getBoundingClientRect()
    const sk = el.querySelector('.skeleton')
    return { w: Math.round(r.width), h: Math.round(r.height), page: Boolean(inner), pw: ir ? Math.round(ir.width) : 0, ph: ir ? Math.round(ir.height) : 0, skeleton: Boolean(sk) }
  })
})
log('switch-thumbs', thumbs)
await page.screenshot({ path: 'dev/batch-switch.png', animations: 'disabled', timeout: 15000 })

// --- features: project drawer ---
await page.goto(`${APP}/#/features`)
await page.waitForSelector('.feat-card', { timeout: 20000 })
await page.waitForTimeout(800)
const glass = await page.evaluate(() => ({
  animatedGlass: document.querySelectorAll('.glass').length,
  supportsHas: CSS.supports('selector(:has(*))'),
}))
log('features-glass', glass)
await page.click('.feat-card:nth-of-type(2)').catch(async () => {
  await page.locator('.feat-card').nth(1).click()
})
await page.waitForTimeout(1200)
await page.screenshot({ path: 'dev/batch-project.png', animations: 'disabled', timeout: 15000 })

log('console-errors', errors)
fs.writeFileSync('dev/phone-batch-regression.json', JSON.stringify({ results: out, errors }, null, 2))
await browser.close()
console.log('\nPHONE BATCH INSPECTION DONE')