import { chromium } from 'playwright-core'
const browser = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true })
const page = await (await browser.newContext({ viewport: { width: 480, height: 960 }, deviceScaleFactor: 2 })).newPage()
await page.goto('http://localhost:5173/#/profile')
await page.waitForSelector('.settings-list')
await page.waitForTimeout(1500)
console.log(JSON.stringify(await page.evaluate(() => {
  const pick = sel => { const el = document.querySelector(sel); if (!el) return null; const cs = getComputedStyle(el); return { color: cs.color, opacity: cs.opacity, anims: el.getAnimations({ subtree: false }).map(a => a.animationName || a.constructor.name) } }
  const list = document.querySelector('.settings-list')
  return {
    title: pick('.settings-list .adm-list-item-title'),
    desc: pick('.settings-list .adm-list-item-description'),
    prefix: pick('.settings-list .adm-list-item-prefix'),
    section: pick('.profile-section-title'),
    localStrong: pick('.local-data-card strong'),
    listAnims: list.getAnimations({ subtree: true }).map(a => ({ name: a.animationName, state: a.playState, time: a.currentTime })),
    rootFg: getComputedStyle(document.documentElement).getPropertyValue('--site-fg'),
    admText: getComputedStyle(document.documentElement).getPropertyValue('--adm-color-text'),
  }
}), null, 2))
await browser.close()