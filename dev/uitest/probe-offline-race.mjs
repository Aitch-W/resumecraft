import { chromium } from 'playwright-core'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const APP = process.env.APP_URL || 'http://127.0.0.1:4174'
const profile = { name: '王小明', nameEn: 'Wang Xiaoming', title: '前端开发实习生', phone: '138-0000-0000', email: 'demo@example.com', gender: '女', age: '20', salary: '', freshGrad: '是', gradYear: '2027', workYears: '1年以内', base: '杭州', remote: true, arrival: '可立即到岗', duration: '6个月以上长期实习', daysPerWeek: '5天', website: 'demo.example.com', github: 'github.com/example', summary: '示例大学软件工程大二，专注 React 与移动端体验，有两段实习与三个开源项目贡献。' }
const resume = { id: 'r-test', name: '前端实习·秋招版', updatedAt: new Date().toISOString(), templateId: 'xu-017', profile, modules: [
  { id: 'm-edu', type: 'education', title: '教育背景', organization: '示例大学', role: '', period: '2023.09 - 2027.06', description: '软件工程本科，GPA 3.6/4.0，主修数据结构、操作系统、Web 开发。', school: '示例大学', degree: '本科', major: '软件工程' },
  { id: 'm-int', type: 'internship', title: '实习经历', organization: '某科技公司', role: '前端开发实习生', period: '2025.07 - 2025.12', description: '负责移动端 H5 活动页开发，首屏加载从 3.2s 优化到 1.4s。\n搭建组件库文档站，覆盖 20+ 组件，团队复用率提升 40%。' },
  { id: 'm-proj', type: 'project', title: '项目经历', organization: 'ResumeCraft', role: '独立开发', period: '2026.03 - 至今', description: '移动优先的离线简历 PWA，50 套模板、拖拽排序、预览即导出 PDF。\nService Worker 网络-first 壳缓存，微信/夸克内嵌浏览器兼容。' },
  { id: 'm-skill', type: 'skills', title: '技能与证书', organization: '', role: '', period: '', description: 'React / TypeScript / Vite / Node.js，英语六级 560。' },
] }
const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const context = await browser.newContext({ viewport: { width: 480, height: 960 }, deviceScaleFactor: 2, acceptDownloads: true })
await context.addInitScript(([r, p]) => { localStorage.setItem('resumecraft.resumes.v1', JSON.stringify([r])); localStorage.setItem('resumecraft.profile.v1', JSON.stringify(p)) }, [resume, profile])
const page = await context.newPage()
await page.goto(`${APP}/#/editor/r-test`)
await page.waitForSelector('.resume-page:not(.is-measuring)', { timeout: 30000 })
await page.evaluate(async () => { const d = Date.now() + 15000; while (Date.now() < d) { if (navigator.serviceWorker?.controller) return; await new Promise(r => setTimeout(r, 300)) } })
await page.getByRole('button', { name: '导出 / 分享' }).click()
await page.waitForSelector('.export-density', { timeout: 10000 })
await page.locator('.export-density button', { hasText: '紧凑' }).click()
await page.waitForTimeout(2500)
await page.locator('.sheet-title button:visible', { hasText: '关闭' }).first().click()
await page.waitForTimeout(800)
const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('resumecraft.resumes.v1'))[0].density)
console.log('stored-density-after-toggle', stored)
await context.setOffline(true)
await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 })
await page.waitForSelector('.resume-page:not(.is-measuring)', { timeout: 30000 })
const after = await page.evaluate(() => ({ stored: JSON.parse(localStorage.getItem('resumecraft.resumes.v1'))[0].density, editorCls: document.querySelector('.resume-paper')?.className }))
console.log('after-reload', JSON.stringify(after))
await page.evaluate(() => {
  window.__samples = []
  const obs = new MutationObserver(() => {
    const host = document.querySelector('.pdf-export-host')
    if (!host) return
    const paper = host.querySelector('.resume-paper')
    const meta = host.querySelector('.module-meta')
    const role = meta?.querySelector('.module-role')
    const desc = host.querySelector('.module-description p')
    if (!paper || !meta || !desc) return
    const r = el => { const b = el.getBoundingClientRect(); return { t: +b.top.toFixed(1), b: +b.bottom.toFixed(1), w: +b.width.toFixed(1) } }
    const s = { cls: paper.className.slice(0, 120), paperW: +paper.getBoundingClientRect().width.toFixed(1), meta: r(meta), role: role ? r(role) : null, desc: r(desc), metaFs: getComputedStyle(meta).fontSize, pages: host.querySelectorAll('.resume-page:not(.is-measuring)').length, measuring: !!host.querySelector('.is-measuring') }
    const last = window.__samples[window.__samples.length - 1]
    if (!last || JSON.stringify(last) !== JSON.stringify(s)) window.__samples.push(s)
    if (window.__samples.length > 60) window.__samples.shift()
  })
  obs.observe(document.body, { childList: true, subtree: true, attributes: true })
})
await page.getByRole('button', { name: '导出 / 分享' }).click()
await page.waitForSelector('.export-options', { timeout: 10000 })
const [download] = await Promise.all([
  page.waitForEvent('download', { timeout: 90000 }),
  page.locator('.export-options button', { hasText: '导出 PDF' }).click(),
])
await download.saveAs('dev/probe-offline.pdf')
const samples = await page.evaluate(() => window.__samples)
console.log('HOST SAMPLES', JSON.stringify(samples, null, 1))
await browser.close()
