import { chromium } from 'playwright-core'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const APP = process.env.APP_URL || 'http://127.0.0.1:4174'
const profile = { name: '王小明', nameEn: 'Wang Xiaoming', title: '前端开发实习生', phone: '138-0000-0000', email: 'demo@example.com', gender: '女', age: '20', salary: '', freshGrad: '是', gradYear: '2027', workYears: '1年以内', base: '杭州', remote: true, arrival: '可立即到岗', duration: '6个月以上长期实习', daysPerWeek: '5天', website: 'demo.example.com', github: 'github.com/example', summary: '示例大学软件工程大二。' }
const resume = { id: 'r-test', name: 't', updatedAt: new Date().toISOString(), templateId: 'xu-017', density: 'compact', profile, modules: [ { id: 'm-edu', type: 'education', title: '教育背景', organization: '示例大学', role: '', period: '2023.09 - 2027.06', description: '软件工程本科，GPA 3.6/4.0，主修数据结构、操作系统、Web 开发。', school: '示例大学', degree: '本科', major: '软件工程' } ] }
const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const context = await browser.newContext({ viewport: { width: 480, height: 960 } })
await context.addInitScript(([r, p]) => { localStorage.setItem('resumecraft.resumes.v1', JSON.stringify([r])); localStorage.setItem('resumecraft.profile.v1', JSON.stringify(p)) }, [resume, profile])
const page = await context.newPage()
await page.goto(`${APP}/#/editor/r-test`)
await page.waitForSelector('.resume-page:not(.is-measuring)', { timeout: 30000 })
await page.waitForTimeout(800)
const info = await page.evaluate(() => {
  const pick = sel => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { sel, top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), h: +r.height.toFixed(1), display: cs.display, position: cs.position, mt: cs.marginTop, mb: cs.marginBottom, lh: cs.lineHeight, fs: cs.fontSize, wrap: cs.flexWrap } }
  return ['.module-meta', '.module-meta .meta-main', '.module-meta strong', '.module-meta .module-role', '.module-meta .module-period', '.module-description', '.module-description p'].map(pick)
})
console.log(JSON.stringify(info, null, 1))
await browser.close()
