// Temp probe: correlate longtasks with progressive card mounts during home->discover.
import { chromium } from 'playwright-core'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const APP = process.env.APP_URL || 'http://127.0.0.1:5175'
const browser = await chromium.launch({ executablePath: EDGE, headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 960 } })
  await page.goto(`${APP}/#/`)
  await page.waitForSelector('.resume-masonry[data-ready="true"]', { timeout: 20000 })
  await page.evaluate(() => {
    window.__tasks = []
    window.__mounts = []
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__tasks.push([Math.round(e.startTime), Math.round(e.duration)]) }).observe({ entryTypes: ['longtask'] })
    const real = () => document.querySelectorAll('.template-card:not(.is-skeleton)').length
    new MutationObserver(() => { const n = real(); if (n) window.__mounts.push([Math.round(performance.now()), n]) }).observe(document.body, { childList: true, subtree: true })
    window.__t0 = performance.now()
    ;[...document.querySelectorAll('.tab-item')].find(b => b.textContent.includes('发现'))?.click()
  })
  await page.waitForSelector('.template-grid[data-ready="true"]', { timeout: 30000 })
  await page.waitForTimeout(600)
  const data = await page.evaluate(() => ({
    tasks: window.__tasks.map(([s, d]) => [s - Math.round(window.__t0), d]),
    mounts: window.__mounts.map(([s, n]) => [s - Math.round(window.__t0), n]),
  }))
  console.log(JSON.stringify(data))
} finally {
  await browser.close()
}