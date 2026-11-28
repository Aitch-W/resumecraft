// Headless check: template thumbnails render as scaled full A4 pages (Discover / Create / editor picker).
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const APP = process.env.APP_URL || 'http://127.0.0.1:4174'
const out = []
const log = (label, data) => { out.push({ label, data }); console.log(label, JSON.stringify(data)) }
const errors = []

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const context = await browser.newContext({ viewport: { width: 480, height: 960 }, deviceScaleFactor: 2 })
const page = await context.newPage()
page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`) })

const thumbStats = () => page.evaluate(() => {
  const thumbs = [...document.querySelectorAll('.template-thumb')]
  return thumbs.map(t => {
    const paper = t.querySelector('.resume-paper:not(.is-measuring)')
    const page1 = t.querySelector('.resume-page:not(.is-measuring)')
    const inner = t.querySelector('.template-thumb-page')
    const tr = t.getBoundingClientRect()
    const pr = page1?.getBoundingClientRect()
    return {
      w: Math.round(tr.width), h: Math.round(tr.height),
      ratio: +(tr.width / tr.height).toFixed(3),
      hasPage: Boolean(page1),
      layout: paper ? [...paper.classList].find(c => c.startsWith('layout-')) : null,
      sidebar: Boolean(t.querySelector('.resume-sidebar')),
      banner: Boolean(paper && /layout-banner/.test(paper.className)),
      footVisible: Boolean(t.querySelector('.resume-page-foot') && getComputedStyle(t.querySelector('.resume-page-foot')).display !== 'none'),
      pageFills: pr ? Math.abs(pr.height - tr.height) <= 2 && Math.abs(pr.width - tr.width) <= 2 : false,
      transformed: Boolean(inner && inner.style.transform.startsWith('scale(')),
      clippedOverflow: t.scrollHeight <= t.clientHeight + 1 || getComputedStyle(t).overflow === 'hidden',
    }
  })
})

const settle = async () => { await page.waitForTimeout(900) }

// --- A: Discover template market ---
await page.goto(`${APP}/#/discover`)
await page.waitForSelector('.template-thumb .resume-page:not(.is-measuring)', { timeout: 20000 })
await settle()
const discover = await thumbStats()
const badDiscover = discover.filter(t => !t.hasPage || !t.transformed || !t.pageFills || t.footVisible || Math.abs(t.ratio - 0.707) > 0.01)
log('discover-thumbs', { count: discover.length, bad: badDiscover.length, layouts: [...new Set(discover.map(t => t.layout))], sidebarCards: discover.filter(t => t.sidebar).length, bannerCards: discover.filter(t => t.banner).length })
if (badDiscover.length) throw new Error(`discover thumbs broken: ${JSON.stringify(badDiscover.slice(0, 3))}`)
const badges = await page.evaluate(() => ({
  numbers: document.querySelectorAll('.template-preview .template-number').length,
  added: document.querySelectorAll('.template-preview .template-added').length,
  addButtons: document.querySelectorAll('.template-info button').length,
}))
log('discover-badges', badges)
await page.screenshot({ path: 'dev/thumb-discover-top.png' })
// scroll to a sidebar card and a banner card for visual proof
for (const [kind, file] of [['sidebar', 'dev/thumb-discover-sidebar.png'], ['banner', 'dev/thumb-discover-banner.png']]) {
  const handle = await page.evaluateHandle(k => {
    const cards = [...document.querySelectorAll('.template-card')]
    return cards.find(c => k === 'sidebar' ? c.querySelector('.resume-sidebar') : /layout-banner/.test(c.querySelector('.resume-paper')?.className ?? '')) ?? null
  }, kind)
  const el = handle.asElement()
  if (el) { await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(400); await page.screenshot({ path: file }) }
}
// add flow still works: pick a card without 已可选 badge
const addedName = await page.evaluate(() => {
  const card = [...document.querySelectorAll('.template-card')].find(c => !c.querySelector('.template-added'))
  if (!card) return null
  card.querySelector('.template-info button').click()
  return card.querySelector('.template-info strong')?.textContent
})
await page.waitForTimeout(500)
const addState = await page.evaluate(name => {
  const card = [...document.querySelectorAll('.template-card')].find(c => c.querySelector('.template-info strong')?.textContent === name)
  return { toast: document.querySelector('.adm-toast-main')?.textContent ?? document.querySelector('.adm-toast')?.textContent ?? '', badge: Boolean(card?.querySelector('.template-added')) }
}, addedName)
log('discover-add', { addedName, ...addState })
if (!addedName || !addState.badge || !addState.toast.includes('已添加')) throw new Error('discover add flow broken')
// search filter still re-renders thumbs
await page.fill('.discover-search input', '侧栏')
await settle()
const filtered = await thumbStats()
log('discover-filter', { count: filtered.length, allOk: filtered.every(t => t.hasPage && t.pageFills) })
await page.fill('.discover-search input', '')
await settle()

// --- B: Create page grid + actionbar ---
await page.goto(`${APP}/#/create`)
await page.waitForSelector('.create-template-thumb .template-thumb .resume-page:not(.is-measuring)', { timeout: 20000 })
await settle()
const create = await thumbStats()
const gridThumbs = create.filter(t => t.w > 100)
const barThumb = create.find(t => t.w <= 40)
log('create-thumbs', { grid: gridThumbs.length, gridBad: gridThumbs.filter(t => !t.hasPage || !t.pageFills || t.footVisible).length, bar: barThumb })
if (gridThumbs.some(t => !t.hasPage || !t.pageFills)) throw new Error('create grid thumbs broken')
if (!barThumb || !barThumb.hasPage || barThumb.h > 50 || barThumb.w > 38) throw new Error('actionbar thumb broken')
await page.screenshot({ path: 'dev/thumb-create.png' })
// select a different template: actionbar must follow
const picked = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('.create-template-card')]
  const target = cards.find(c => !c.classList.contains('selected'))
  target.click()
  return target.querySelector('.create-template-meta strong')?.textContent
})
await settle()
const barName = await page.evaluate(() => document.querySelector('.create-actionbar-info strong')?.textContent)
log('create-select', { picked, barName, match: picked === barName })
if (picked !== barName) throw new Error('actionbar did not follow selection')
await page.screenshot({ path: 'dev/thumb-create-selected.png' })

// --- C: editor template-switch popup ---
await page.goto(`${APP}/#/editor/sample-frontend`)
await page.waitForSelector('.template-switch', { timeout: 20000 })
await page.click('.template-switch')
await page.waitForSelector('.template-switch-thumb .template-thumb .resume-page:not(.is-measuring)', { timeout: 20000 })
await settle()
const picker = await thumbStats()
const pickerBad = picker.filter(t => !t.hasPage || !t.pageFills || t.footVisible || Math.abs(t.ratio - 0.707) > 0.01)
log('picker-thumbs', { count: picker.length, bad: pickerBad.length, current: await page.evaluate(() => document.querySelector('.template-current')?.textContent) })
if (pickerBad.length) throw new Error(`picker thumbs broken: ${JSON.stringify(pickerBad.slice(0, 3))}`)
await page.screenshot({ path: 'dev/thumb-picker.png' })
// switching still works: click a non-active card, canvas template changes
const switched = await page.evaluate(() => {
  const card = [...document.querySelectorAll('.template-switch-card')].find(c => !c.classList.contains('active'))
  const name = card.querySelector('.template-switch-meta strong')?.textContent
  card.click()
  return name
})
await page.waitForTimeout(700)
const canvasLayout = await page.evaluate(() => [...document.querySelector('.editor-canvas .resume-paper')?.classList ?? []].find(c => c.startsWith('layout-')))
log('picker-switch', { switched, canvasLayout })
await page.screenshot({ path: 'dev/thumb-picker-switched.png' })

log('console-errors', errors)
fs.writeFileSync('dev/thumb-regression.json', JSON.stringify(out, null, 2))
await browser.close()
if (errors.length) { console.log('NONFATAL console errors above (inspect)') }
console.log('THUMB REGRESSION DONE')