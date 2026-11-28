// #83 — Prove the reworked service worker can no longer pin a stale/broken shell.
// Old SW was cache-first for index.html with a fixed cache name, so WeChat/Quark kept
// serving the pre-fix (blank) bundle forever. New SW is network-first for the shell and
// bumps the cache version, so a poisoned cache cannot cause a blank page while online.
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const APP = process.env.APP_URL || 'http://127.0.0.1:4173'
// Read the current production build hash from dist so this survives rebuilds.
const BUILD_JS = (fs.readFileSync('dist/index.html', 'utf8').match(/assets\/index-[A-Za-z0-9_-]+\.js/) || [''])[0]
if (!BUILD_JS) throw new Error('could not read build hash from dist/index.html — run the build first')
const out = []
const log = (label, data) => { out.push({ label, data }); console.log(label, JSON.stringify(data)) }
const errors = []

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const context = await browser.newContext({ viewport: { width: 480, height: 960 }, deviceScaleFactor: 2 })
const page = await context.newPage()
page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`) })

const waitController = async () => {
  await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller !== null, { timeout: 20000 })
}
const waitsForApp = async () => {
  await page.waitForSelector('.bottom-nav', { timeout: 20000 })
  await page.waitForSelector('.resume-masonry[data-ready="true"], .skeleton', { timeout: 20000 })
}

// --- A: first load installs + activates the SW (main.tsx reloads once on takeover) ---
await page.goto(`${APP}/#/`)
await waitController()
await page.reload()
await waitController()
await waitsForApp()
const firstLoad = await page.evaluate(async () => {
  const keys = (await caches.keys()).sort()
  const reg = await navigator.serviceWorker.getRegistration()
  const html = await (await fetch('/')).text()
  const jsRef = (html.match(/assets\/index-[A-Za-z0-9_-]+\.js/) || [''])[0]
  return { cacheKeys: keys, hasV3: keys.includes('resumecraft-v3'), hasV2: keys.includes('resumecraft-v2'), scope: reg?.scope, jsRef }
})
log('sw-first-load', firstLoad)
if (!firstLoad.hasV3) throw new Error(`current cache v3 missing: ${JSON.stringify(firstLoad.cacheKeys)}`)
if (firstLoad.hasV2) throw new Error('stale resumecraft-v2 cache was not evicted on activate')
if (firstLoad.jsRef !== BUILD_JS) throw new Error(`served shell is not the current build: got ${firstLoad.jsRef}, want ${BUILD_JS}`)

// --- B: poison the shell cache with a broken index.html (the old blank-page content) ---
const poisoned = await page.evaluate(async () => {
  const bad = '<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div>'
    + '<script type="module" src="/assets/DOES_NOT_EXIST-bundle.js"></script></body></html>'
  const cache = await caches.open('resumecraft-v3')
  await cache.put(new Request('/'), new Response(bad, { status: 200, headers: { 'content-type': 'text/html' } }))
  await cache.put(new Request('/index.html'), new Response(bad, { status: 200, headers: { 'content-type': 'text/html' } }))
  return (await cache.match('/')) ? true : false
})
log('poison-seeded', { poisoned })
if (!poisoned) throw new Error('failed to seed poisoned shell into cache')

// --- C: reload (network-first) must IGNORE the poisoned cache and render the real app ---
await page.reload()
await waitsForApp()
const afterPoison = await page.evaluate(() => ({
  // If the poisoned bundle had run, #root would be empty and window.__bad would exist.
  rootHasApp: Boolean(document.querySelector('#root')?.children.length),
  navRendered: Boolean(document.querySelector('.bottom-nav')),
  brokenScriptFetched: [...document.scripts].some(s => /DOES_NOT_EXIST/.test(s.src)),
}))
log('reload-after-poison', afterPoison)
if (!afterPoison.rootHasApp || !afterPoison.navRendered) throw new Error('poisoned cache still served a blank/broken shell — network-first failed')
if (afterPoison.brokenScriptFetched) throw new Error('the stale poisoned bundle script ran')

// --- D: the real shell stayed cacheable for offline (cache was refreshed to good HTML) ---
const cacheIsGood = await page.evaluate(async (buildJs) => {
  const cache = await caches.open('resumecraft-v3')
  const hit = await cache.match('/')
  const text = hit ? await hit.text() : ''
  return { present: Boolean(hit), referencesRealBuild: text.includes(buildJs) }
}, BUILD_JS)
log('cache-refreshed-good', cacheIsGood)
if (!cacheIsGood.present || !cacheIsGood.referencesRealBuild) throw new Error('network-first did not refresh the shell cache with the good build')

await page.screenshot({ path: 'dev/sw-cache-fixed.png', animations: 'disabled', timeout: 15000 })

log('console-errors', errors)
fs.writeFileSync('dev/sw-cache-regression.json', JSON.stringify({ results: out, errors }, null, 2))
await browser.close()
if (errors.length) { console.log('NOTE: console errors present, see json') }
console.log('\nSW CACHE PASS — a stale/poisoned shell can no longer blank the page (network-first + v2 eviction)')
