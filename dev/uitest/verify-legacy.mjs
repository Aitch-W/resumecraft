// #82 — Prove the built dist renders on old in-app-browser kernels (WeChat X5 / Quark U4).
// Runs the REAL production bundle in Edge, but strips the modern runtime APIs and
// makes aspect-ratio appear unsupported before load, simulating a Chrome 64-87 kernel.
// The polyfills + CSS padding fallbacks must carry the full experience with no errors.
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const APP = process.env.APP_URL || 'http://127.0.0.1:4173'
const out = []
const log = (label, data) => { out.push({ label, data }); console.log(label, JSON.stringify(data)) }
const errors = []

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const context = await browser.newContext({ viewport: { width: 480, height: 960 }, deviceScaleFactor: 2 })

// Simulate an old kernel: remove APIs that Chrome 64-91 lacks, and report aspect-ratio
// as unsupported so polyfills.ts flags <html class="no-aspect-ratio">.
await context.addInitScript(() => {
  const stripped = []
  const del = (obj, name) => { try { if (obj && name in obj) { delete obj[name]; stripped.push(name) } } catch { /* ignore */ } }
  del(Array.prototype, 'at')
  del(String.prototype, 'at')
  del(String.prototype, 'replaceAll')
  del(String.prototype, 'matchAll')
  del(Array.prototype, 'flat')
  del(Array.prototype, 'flatMap')
  del(Object, 'fromEntries')
  del(Promise, 'allSettled')
  del(Promise, 'any')
  del(Promise.prototype, 'finally')
  del(window, 'ResizeObserver')
  del(window, 'IntersectionObserver')
  del(window, 'requestIdleCallback')
  del(window, 'cancelIdleCallback')
  del(window, 'queueMicrotask')
  try { del(Object.getPrototypeOf(window.crypto), 'randomUUID') } catch { /* ignore */ }
  try {
    const orig = CSS.supports.bind(CSS)
    CSS.supports = function (a, b) {
      const prop = (b === undefined && typeof a === 'string') ? a.split(':')[0] : a
      if (String(prop).trim() === 'aspect-ratio') return false
      return orig(a, b)
    }
    stripped.push('CSS.supports:aspect-ratio=false')
  } catch { /* ignore */ }
  window.__stripped = stripped
})

const page = await context.newPage()
page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`) })
const settle = async () => { await page.waitForTimeout(1000) }
// Infinite mascot animation + heavy backdrop-filter can stall headless capture;
// disable animations and never let a screenshot abort the functional checks.
const shot = async path => {
  try { await page.screenshot({ path, animations: 'disabled', timeout: 15000 }) }
  catch (e) { console.log(`screenshot-skipped ${path}: ${e.message.split('\n')[0]}`) }
}
const clickText = (scope, text) => page.evaluate(({ scope, text }) => {
  const root = scope ? document.querySelector(scope) : document
  const el = [...root.querySelectorAll('button, .adm-list-item-content')].find(b => b.textContent.includes(text))
  if (!el) throw new Error(`click target not found: ${text}`)
  el.click()
}, { scope, text })

// --- A: home mounts and polyfills restored the stripped APIs ---
await page.goto(`${APP}/#/`)
await page.waitForSelector('.resume-masonry[data-ready="true"]', { timeout: 25000 })
await page.waitForSelector('.resume-card-preview .resume-page:not(.is-measuring)', { timeout: 25000 })
await settle()
const apis = await page.evaluate(() => ({
  strippedCount: (window.__stripped || []).length,
  randomUUID: typeof crypto.randomUUID,
  randomUUIDWorks: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(crypto.randomUUID()),
  arrayAt: typeof Array.prototype.at,
  atWorks: [1, 2, 3].at(-1) === 3,
  replaceAll: typeof String.prototype.replaceAll,
  replaceAllWorks: 'a+b+c'.replaceAll('+', '-') === 'a-b-c',
  resizeObserver: typeof window.ResizeObserver,
  intersectionObserver: typeof window.IntersectionObserver,
  fromEntries: typeof Object.fromEntries,
  flat: typeof Array.prototype.flat,
  promiseFinally: typeof Promise.prototype.finally,
  queueMicrotask: typeof window.queueMicrotask,
  noAspectRatioClass: document.documentElement.classList.contains('no-aspect-ratio'),
}))
log('polyfills', apis)
if (!apis.randomUUIDWorks || !apis.atWorks || !apis.replaceAllWorks) throw new Error('core polyfills not functional')
if (apis.resizeObserver !== 'function' || apis.intersectionObserver !== 'function') throw new Error('observer shims missing')
if (!apis.noAspectRatioClass) throw new Error('no-aspect-ratio fallback class not applied')

// --- B: aspect-ratio fallback gives resume sheets/thumbnails real height ---
const homeLayout = await page.evaluate(() => {
  const ratio = el => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), r: r.width ? +(r.height / r.width).toFixed(3) : 0 } }
  return {
    pages: [...document.querySelectorAll('.resume-card-preview .resume-page:not(.is-measuring)')].slice(0, 4).map(ratio),
    thumbs: [...document.querySelectorAll('.resume-card-preview .template-thumb')].slice(0, 4).map(ratio),
    cards: document.querySelectorAll('.resume-card').length,
  }
})
log('home-layout', homeLayout)
if (!homeLayout.cards) throw new Error('no resume cards rendered')
if (homeLayout.pages.some(p => p.h <= 0)) throw new Error(`resume sheet collapsed to zero height: ${JSON.stringify(homeLayout.pages)}`)
if (homeLayout.thumbs.length && homeLayout.thumbs.some(t => t.h <= 0)) throw new Error(`thumbnail collapsed: ${JSON.stringify(homeLayout.thumbs)}`)
await shot('dev/legacy-home.png')

// --- C: editor renders a real A4 sheet via the fallback ---
const firstId = await page.evaluate(() => JSON.parse(localStorage.getItem('resumecraft.resumes.v1') || '[]')[0]?.id)
if (!firstId) throw new Error('no seeded resume id')
await page.goto(`${APP}/#/editor/${firstId}`)
await page.waitForSelector('.resume-page:not(.is-measuring)', { timeout: 25000 })
await settle()
const editorLayout = await page.evaluate(() => {
  const el = document.querySelector('.editor-canvas .resume-page:not(.is-measuring)') || document.querySelector('.resume-page:not(.is-measuring)')
  const r = el.getBoundingClientRect()
  return { w: Math.round(r.width), h: Math.round(r.height), ratio: +(r.height / r.width).toFixed(3), modules: document.querySelectorAll('.module-editable, .resume-module').length }
})
log('editor-layout', editorLayout)
if (editorLayout.h <= 0) throw new Error('editor resume sheet collapsed to zero height')
if (Math.abs(editorLayout.ratio - 1.414) > 0.06) throw new Error(`editor sheet not A4 ratio: ${editorLayout.ratio}`)
await shot('dev/legacy-editor.png')

// --- D: create flow exercises crypto.randomUUID end to end ---
await page.goto(`${APP}/#/create`)
await page.waitForSelector('.create-template-card', { timeout: 20000 })
await settle()
await page.evaluate(() => document.querySelector('.create-template-card').click())
await page.waitForTimeout(300)
const createBtn = await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(x => /使用此模板|开始制作|创建/.test(x.textContent))
  if (b) { b.click(); return b.textContent.trim() }
  return null
})
log('create-click', { label: createBtn })
await page.waitForTimeout(1500)
const afterCreate = await page.evaluate(() => ({ hash: location.hash, resumes: JSON.parse(localStorage.getItem('resumecraft.resumes.v1') || '[]').length }))
log('after-create', afterCreate)
await shot('dev/legacy-create.png')

// --- E: features + discover render with non-zero card heights ---
await page.goto(`${APP}/#/features`)
await page.waitForSelector('.feat-hero', { timeout: 20000 })
await settle()
const feat = await page.evaluate(() => [...document.querySelectorAll('.feat-card')].slice(0, 4).map(el => Math.round(el.getBoundingClientRect().height)))
log('feat-heights', feat)
if (feat.some(h => h <= 0)) throw new Error('feature card collapsed')
await shot('dev/legacy-features.png')

await page.goto(`${APP}/#/discover`)
await page.waitForSelector('.template-thumb, .discover-template', { timeout: 20000 })
await settle()
const discover = await page.evaluate(() => [...document.querySelectorAll('.template-thumb')].slice(0, 6).map(el => Math.round(el.getBoundingClientRect().height)))
log('discover-thumb-heights', discover)
if (discover.length && discover.some(h => h <= 0)) throw new Error('discover thumbnail collapsed')
await shot('dev/legacy-discover.png')

log('console-errors', errors)
if (errors.length) throw new Error(`runtime errors: ${errors.join(' | ')}`)
fs.writeFileSync('dev/legacy-regression.json', JSON.stringify(out, null, 2))
console.log('\nLEGACY COMPAT PASS — built bundle renders with old-kernel API surface')
await browser.close()