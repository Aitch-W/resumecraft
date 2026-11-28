// Headless check: #75 luminous frosted glass (Figma params) + #76 mascot classes.
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const APP = process.env.APP_URL || 'http://localhost:5174'
const out = []
const log = (label, data) => { out.push({ label, data }); console.log(label, JSON.stringify(data)) }
const errors = []

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const context = await browser.newContext({ viewport: { width: 480, height: 960 }, deviceScaleFactor: 2 })
const page = await context.newPage()
page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`) })

const settle = async () => { await page.waitForTimeout(900) }

const glassInfo = selector => page.evaluate(sel => {
  const el = document.querySelector(sel)
  if (!el) return { missing: true }
  const before = getComputedStyle(el, '::before')
  const after = getComputedStyle(el, '::after')
  const cs = getComputedStyle(el)
  const r = el.getBoundingClientRect()
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 60))
  return {
    glass: el.classList.contains('glass'),
    variant: el.classList.contains('glass-dark') ? 'dark' : el.classList.contains('glass-light') ? 'light' : null,
    isolation: cs.isolation,
    overflow: cs.overflow,
    backdrop: cs.backdropFilter || cs.webkitBackdropFilter,
    base: cs.backgroundImage,
    beforeGlow: before.backgroundImage.includes('radial-gradient'),
    beforeBlur: before.filter,
    beforeAnim: before.animationName,
    afterGrain: after.backgroundImage.includes('data:image/svg+xml'),
    afterShadow: after.boxShadow,
    afterPointer: after.pointerEvents === 'none',
    hitInside: el.contains(hit),
  }
}, selector)

const assertMaterial = (info, variant, label) => {
  if (!info.glass || info.variant !== variant) throw new Error(`${label}: wrong glass variant ${JSON.stringify(info)}`)
  if (info.beforeBlur !== 'blur(60px)') throw new Error(`${label}: behind-blob blur must be 60px, got ${info.beforeBlur}`)
  if (!info.backdrop.includes('blur(10px)')) throw new Error(`${label}: backdrop blur must be 10px, got ${info.backdrop}`)
  const inner = variant === 'dark' ? '100px' : '70px'
  if (!info.afterShadow.includes(inner)) throw new Error(`${label}: inner shadow blur must be ${inner}, got ${info.afterShadow}`)
  if (!info.beforeGlow || !info.afterGrain || !info.afterPointer || !info.hitInside) throw new Error(`${label}: glass layers broken ${JSON.stringify(info)}`)
}

// --- A: Home ---
await page.goto(`${APP}/#/`)
const skSeen = await page.waitForSelector('.skeleton', { timeout: 5000 }).then(() => true).catch(() => false)
log('home-skeleton-first', { seen: skSeen })
if (!skSeen) throw new Error('home did not show skeleton scan before content')
await page.waitForSelector('.resume-masonry[data-ready="true"]', { timeout: 20000 })
await page.waitForSelector('.resume-card-preview .template-thumb .resume-page:not(.is-measuring)', { timeout: 20000 })
await settle()

const homeThumbs = await page.evaluate(() => [...document.querySelectorAll('.resume-card-preview .template-thumb')].map(t => {
  const page1 = t.querySelector('.resume-page:not(.is-measuring)')
  const inner = t.querySelector('.template-thumb-page')
  const tr = t.getBoundingClientRect()
  const pr = page1?.getBoundingClientRect()
  return {
    w: Math.round(tr.width), h: Math.round(tr.height),
    ratio: +(tr.width / tr.height).toFixed(3),
    hasPage: Boolean(page1),
    pageFills: pr ? Math.abs(pr.height - tr.height) <= 2 && Math.abs(pr.width - tr.width) <= 2 : false,
    transformed: Boolean(inner && inner.style.transform.startsWith('scale(')),
    footVisible: Boolean(t.querySelector('.resume-page-foot') && getComputedStyle(t.querySelector('.resume-page-foot')).display !== 'none'),
  }
}))
const badHome = homeThumbs.filter(t => !t.hasPage || !t.transformed || !t.pageFills || t.footVisible || Math.abs(t.ratio - 0.707) > 0.01)
log('home-thumbs', { count: homeThumbs.length, bad: badHome.length, sizes: homeThumbs.map(t => `${t.w}x${t.h}`) })
if (!homeThumbs.length || badHome.length) throw new Error(`home thumbs broken: ${JSON.stringify(badHome.slice(0, 3))}`)

const homeCards = await page.evaluate(() => [...document.querySelectorAll('.resume-card-preview')].map(el => ({
  glass: el.classList.contains('glass'), light: el.classList.contains('glass-light'),
  before: getComputedStyle(el, '::before').backgroundImage.includes('radial-gradient'),
})))
log('home-card-glass', homeCards)
if (homeCards.some(c => !c.glass || !c.light || !c.before)) throw new Error('home resume cards not glass-light')

const heroGlass = await glassInfo('.create-hero')
log('home-create-hero-glass', heroGlass)
assertMaterial(heroGlass, 'dark', 'create-hero')
if (!heroGlass.base.includes('rgba(6, 26, 20, 0.96)')) throw new Error('create-hero dark glass must use the deepened base')

await page.screenshot({ path: 'dev/glass-home-top.png' })
await page.evaluate(() => document.querySelector('.history-section')?.scrollIntoView())
await page.waitForTimeout(500)
await page.screenshot({ path: 'dev/glass-home-cards.png' })

await page.evaluate(() => window.scrollTo(0, 0))
await page.waitForTimeout(300)
const firstCard = page.locator('.resume-card-preview').first()
await firstCard.hover()
await page.waitForTimeout(450)
const hintOpacity = await page.evaluate(() => getComputedStyle(document.querySelector('.resume-card-preview .edit-hint')).opacity)
log('home-hint-hover', { opacity: hintOpacity })
if (Number(hintOpacity) < 0.9) throw new Error('edit hint did not appear on hover')

await page.evaluate(() => document.querySelector('.resume-card-footer button').click())
await page.waitForTimeout(400)
const sheetVisible = await page.evaluate(() => Boolean(document.querySelector('.adm-action-sheet')))
log('home-menu', { sheetVisible })
if (!sheetVisible) throw new Error('resume action sheet did not open')
await page.evaluate(() => {
  const cancel = document.querySelector('.adm-action-sheet-cancel a') ?? document.querySelector('.adm-mask')
  cancel?.click()
})
await page.waitForTimeout(600)

await firstCard.dblclick()
await page.waitForTimeout(800)
const editorUrl = page.url()
log('home-dblclick', { url: editorUrl, ok: /#\/editor\//.test(editorUrl) })
if (!/#\/editor\//.test(editorUrl)) throw new Error('double-click did not open editor')
await page.goBack()
await page.waitForTimeout(600)

// --- B: Create ---
await page.goto(`${APP}/#/create`)
await page.waitForSelector('.quick-primary', { timeout: 15000 })
await settle()
const createGlass = {
  primary: await glassInfo('.quick-primary'),
  lights: await page.evaluate(() => [...document.querySelectorAll('.import-template.glass-light')].map(el => ({
    before: getComputedStyle(el, '::before').backgroundImage.includes('radial-gradient'),
    label: el.textContent.slice(0, 12),
  }))),
  templateCards: await page.evaluate(() => [...document.querySelectorAll('.create-template-card')].slice(0, 4).map(el => ({
    glass: el.classList.contains('glass'), light: el.classList.contains('glass-light'),
  }))),
}
log('create-glass', createGlass)
assertMaterial(createGlass.primary, 'dark', 'quick-primary')
if (createGlass.lights.length < 2 || createGlass.lights.some(l => !l.before)) throw new Error('create light cards broken')
if (createGlass.templateCards.some(c => !c.glass || !c.light)) throw new Error('create template cards not glass')
await page.screenshot({ path: 'dev/glass-create.png' })

// --- C: Features ---
await page.goto(`${APP}/#/features`)
await page.waitForSelector('.feat-hero', { timeout: 15000 })
await settle()
const featHero = await glassInfo('.feat-hero')
const featCardJd = await glassInfo('.feat-grid .feat-card:first-child')
const featCardProject = await glassInfo('.feat-grid .feat-card:last-child')
const featHistory = await page.evaluate(() => {
  const el = document.querySelector('.feat-history')
  const cs = getComputedStyle(el)
  return { glass: el.classList.contains('glass'), bg: cs.backgroundColor, border: cs.borderTopWidth, backdrop: cs.backdropFilter || cs.webkitBackdropFilter }
})
const mascot = await page.evaluate(() => {
  const img = document.querySelector('.feat-hero-mascot')
  if (!img) return { missing: true }
  const cs = getComputedStyle(img)
  const r = img.getBoundingClientRect()
  const hit = document.elementFromPoint(r.left + r.width * 0.8, r.top + r.height * 0.75)
  return { loaded: img.naturalWidth > 0, src: img.getAttribute('src'), mask: (cs.maskImage || cs.webkitMaskImage).includes('linear-gradient'), hitIsImg: hit === img || img.contains(hit), credit: Boolean(document.querySelector('.mascot-credit')) }
})
log('features-glass', { hero: featHero, cards: [featCardJd, featCardProject], history: featHistory, mascot })
assertMaterial(featHero, 'light', 'feat-hero')
assertMaterial(featCardJd, 'dark', 'feat-card-jd')
assertMaterial(featCardProject, 'dark', 'feat-card-project')
if (featHistory.glass || featHistory.bg !== 'rgb(252, 253, 251)' || featHistory.border !== '1px' || featHistory.backdrop !== 'none') throw new Error(`feat history must be solid, no glass: ${JSON.stringify(featHistory)}`)
if (!mascot.loaded || !mascot.src.includes('pig-hero') || !mascot.mask || !mascot.hitIsImg) throw new Error('feat hero mascot broken')
await page.screenshot({ path: 'dev/glass-features.png' })
await page.evaluate(() => document.querySelector('.feat-history')?.scrollIntoView())
await page.waitForTimeout(400)
await page.screenshot({ path: 'dev/glass-features-history.png' })

// --- D: Profile ---
await page.goto(`${APP}/#/profile`)
await page.waitForSelector('.profile-hero', { timeout: 15000 })
await settle()
const profileHero = await glassInfo('.profile-hero')
const profileLists = await page.evaluate(() => ({
  dataCard: (() => { const el = document.querySelector('.local-data-card'); const cs = getComputedStyle(el); return { glass: el.classList.contains('glass'), bg: cs.backgroundColor, backdrop: cs.backdropFilter || cs.webkitBackdropFilter } })(),
  lists: [...document.querySelectorAll('.settings-list')].map(el => ({
    glass: el.classList.contains('glass'),
    bg: getComputedStyle(el).backgroundColor,
    bodyBg: getComputedStyle(el.querySelector('.adm-list-body')).backgroundColor,
  })),
}))
log('profile-glass', { hero: profileHero, ...profileLists })
assertMaterial(profileHero, 'dark', 'profile-hero')
if (profileLists.dataCard.glass || profileLists.dataCard.bg !== 'rgb(252, 253, 251)' || profileLists.dataCard.backdrop !== 'none') throw new Error('local-data-card must be solid, no glass')
if (profileLists.lists.length !== 3 || profileLists.lists.some(l => l.glass || l.bg !== 'rgb(252, 253, 251)' || l.bodyBg !== 'rgba(0, 0, 0, 0)')) throw new Error('settings lists must be solid, no glass')
await page.screenshot({ path: 'dev/glass-profile.png' })

// --- E: Discover ---
await page.goto(`${APP}/#/discover`)
await page.waitForSelector('.template-grid .skeleton', { timeout: 15000 })
const skStyle = await page.evaluate(() => {
  const el = document.querySelector('.template-grid .skeleton')
  const cs = getComputedStyle(el)
  const after = getComputedStyle(el, '::after')
  return { bg: cs.backgroundColor, sweep: after.backgroundImage }
})
log('skeleton-gray', skStyle)
const skRgb = skStyle.bg.match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/)
if (!skRgb || (skRgb[4] !== undefined && Number(skRgb[4]) < 1)) throw new Error('skeleton must be opaque')
const skChannels = skRgb.slice(1, 4).map(Number)
if (Math.max(...skChannels) - Math.min(...skChannels) > 6 || skStyle.sweep.includes('217, 249, 157')) throw new Error('skeleton must be neutral gray without green sweep')
await page.screenshot({ path: 'dev/glass-discover-skeleton.png' })
await page.waitForSelector('.template-grid[data-ready="true"]', { timeout: 30000 })
await settle()
const discover = await page.evaluate(() => ({
  searchBackdrop: (() => { const cs = getComputedStyle(document.querySelector('.discover-search')); return cs.backdropFilter || cs.webkitBackdropFilter })(),
  previews: [...document.querySelectorAll('.template-preview')].slice(0, 6).map(el => ({ glass: el.classList.contains('glass'), light: el.classList.contains('glass-light') })),
  note: (() => { const el = document.querySelector('.discover-note'); return { glass: el.classList.contains('glass'), dark: el.classList.contains('glass-dark') } })(),
}))
log('discover-glass', discover)
if (!discover.searchBackdrop.includes('blur(10px)')) throw new Error('discover search not frosted')
if (discover.previews.some(p => !p.glass || !p.light)) throw new Error('template previews not glass')
if (!discover.note.glass || !discover.note.dark) throw new Error('discover note not glass-dark')
await page.screenshot({ path: 'dev/glass-discover.png' })

// --- E2: nav-click transition smoothness (longtask probe) ---
await page.goto(`${APP}/#/`)
await page.waitForSelector('.resume-masonry[data-ready="true"]', { timeout: 20000 })
await page.evaluate(() => {
  window.__longtasks = []
  new PerformanceObserver(list => { for (const e of list.getEntries()) window.__longtasks.push(Math.round(e.duration)) }).observe({ entryTypes: ['longtask'] })
})
await page.evaluate(() => { [...document.querySelectorAll('.tab-item')].find(b => b.textContent.includes('发现'))?.click() })
await page.waitForSelector('.template-grid[data-ready="true"]', { timeout: 30000 })
const longtasks = await page.evaluate(() => window.__longtasks)
log('discover-transition-longtasks', { max: Math.max(0, ...longtasks), count: longtasks.length, tasks: longtasks })
if (Math.max(0, ...longtasks) > 300) throw new Error('transition blocked by long task > 300ms')

// --- F: Interview ---
await page.goto(`${APP}/#/interview`)
await page.waitForSelector('.interview-mode', { timeout: 15000 })
await settle()
const interview = await page.evaluate(() => ({
  mascotImgs: [...document.querySelectorAll('.mascot-frame')].map(i => ({ src: i.getAttribute('src'), loaded: i.naturalWidth > 0 })),
  modes: [...document.querySelectorAll('.interview-mode')].map(el => ({
    glass: el.classList.contains('glass'),
    variant: el.classList.contains('glass-dark') ? 'dark' : el.classList.contains('glass-light') ? 'light' : null,
  })),
  stageCss: (() => {
    const probe = document.createElement('div')
    probe.className = 'mascot-stage is-writing'
    document.body.appendChild(probe)
    const frames = document.createElement('div')
    frames.className = 'mascot-frames'
    const write = document.createElement('img')
    write.className = 'mascot-frame mascot-write'
    frames.appendChild(write)
    probe.appendChild(frames)
    const anim = getComputedStyle(write).animationName
    const framesAnim = getComputedStyle(frames).animationName
    probe.remove()
    return { writeAnim: anim, framesAnim }
  })(),
}))
log('interview-glass', interview)
if (interview.modes.length < 2 || interview.modes.some(m => !m.glass || !m.variant)) throw new Error('interview mode cards not glass')
if (!interview.modes.some(m => m.variant === 'dark') || !interview.modes.some(m => m.variant === 'light')) throw new Error('interview modes need light+dark')
if (interview.stageCss.writeAnim !== 'mascot-write-blink' || interview.stageCss.framesAnim !== 'mascot-desk-nod') throw new Error('mascot animation classes missing')
if (interview.mascotImgs.length < 2 || interview.mascotImgs.some(m => !m.loaded)) throw new Error('interview mascot frames not loaded')
await page.screenshot({ path: 'dev/glass-interview.png' })

// --- G: Editor ---
await page.goto(`${APP}/#/`)
await page.waitForSelector('.resume-masonry[data-ready="true"]', { timeout: 20000 })
await settle()
await page.locator('.resume-card-preview').first().dblclick()
await page.waitForSelector('.template-switch', { timeout: 15000 })
await settle()
const switchGlass = await glassInfo('.template-switch')
log('editor-switch-glass', switchGlass)
assertMaterial(switchGlass, 'light', 'template-switch')
await page.evaluate(() => document.querySelector('.canvas-view-toggle').click())
await page.waitForSelector('.preview-bar', { timeout: 10000 })
await settle()
const previewBar = await glassInfo('.preview-bar')
const previewPaper = await page.evaluate(() => Boolean(document.querySelector('.editor-canvas.is-preview .resume-paper')))
log('editor-preview-glass', { bar: previewBar, paper: previewPaper })
assertMaterial(previewBar, 'dark', 'preview-bar')
if (!previewPaper) throw new Error('preview paper missing')
await page.screenshot({ path: 'dev/glass-editor-preview.png' })

// --- H: nav frost + reduced motion ---
await page.goto(`${APP}/#/profile`)
await page.waitForSelector('.profile-hero', { timeout: 15000 })
const navFrost = await page.evaluate(() => {
  const nav = getComputedStyle(document.querySelector('.bottom-nav'))
  const pill = getComputedStyle(document.querySelector('.tab-pill'))
  const plus = getComputedStyle(document.querySelector('.tab-plus'))
  return {
    navBackdrop: nav.backdropFilter || nav.webkitBackdropFilter,
    navGradient: nav.backgroundImage.includes('linear-gradient'),
    pillGradient: pill.backgroundImage.includes('linear-gradient'),
    pillBackdrop: pill.backdropFilter || pill.webkitBackdropFilter,
    plusBorder: plus.borderTopColor,
  }
})
log('nav-frost', navFrost)
if (!navFrost.navBackdrop.includes('blur(18px)') || !navFrost.navGradient || !navFrost.pillGradient || !navFrost.pillBackdrop.includes('blur(6px)')) throw new Error('bottom nav not frosted glass')

const driftBefore = await page.evaluate(() => getComputedStyle(document.querySelector('.profile-hero'), '::before').animationDuration)
await page.evaluate(() => { document.body.classList.add('reduce-motion') })
const driftAfter = await page.evaluate(() => getComputedStyle(document.querySelector('.profile-hero'), '::before').animationDuration)
await page.evaluate(() => { document.body.classList.remove('reduce-motion') })
log('reduced-motion', { driftBefore, driftAfter })
if (driftAfter !== '0.01ms' && driftAfter !== '1e-05s') throw new Error('reduce-motion did not stop glass drift')

log('console-errors', errors)
fs.writeFileSync('dev/glass-regression.json', JSON.stringify({ results: out, errors }, null, 2))
await browser.close()
if (errors.length) { console.log('NOTE: console errors present, see json') }
console.log('GLASS VERIFY DONE')