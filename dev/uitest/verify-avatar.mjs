// Headless check: #80 feat-card black border removed + #81 reusable avatar photo.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const APP = process.env.APP_URL || 'http://localhost:5174'
const IMG = path.resolve('public/images/pig-hero.jpg')
const IMG2 = path.resolve('public/images/pig-writing.jpg')
const out = []
const log = (label, data) => { out.push({ label, data }); console.log(label, JSON.stringify(data)) }
const errors = []

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const context = await browser.newContext({ viewport: { width: 480, height: 960 }, deviceScaleFactor: 2 })
const page = await context.newPage()
page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`) })

const settle = async () => { await page.waitForTimeout(900) }
const popup = text => page.locator('.adm-popup', { hasText: text })
const clickText = (scope, text) => page.evaluate(({ scope, text }) => {
  const root = scope ? document.querySelector(scope) : document
  const el = [...root.querySelectorAll('button, .adm-list-item-content')].find(b => b.textContent.includes(text))
  if (!el) throw new Error(`click target not found: ${text}`)
  el.click()
}, { scope, text })

// --- A: home avatar upload ---
await page.goto(`${APP}/#/`)
await page.waitForSelector('.resume-masonry[data-ready="true"]', { timeout: 20000 })
await page.waitForSelector('.resume-card-preview .resume-page:not(.is-measuring)', { timeout: 20000 })
await settle()
const avatarBtn = page.locator('.home-avatar')
if (!(await avatarBtn.count())) throw new Error('home avatar button missing')
await avatarBtn.click()
await page.waitForSelector('.adm-popup h2', { timeout: 8000 })
await popup('个人头像').locator('input[type="file"]').setInputFiles(IMG)
await page.waitForSelector('.home-avatar img', { timeout: 10000 })
const homeAvatar = await page.evaluate(() => {
  const img = document.querySelector('.home-avatar img')
  return { src: img.src.slice(0, 22), cam: Boolean(document.querySelector('.home-avatar .avatar-cam')) }
})
log('home-avatar', homeAvatar)
if (!homeAvatar.src.startsWith('data:image/jpeg')) throw new Error('home avatar not a compressed data url')
await clickText(null, '关闭')
await page.waitForTimeout(700)
const homeThumbPhotos = await page.evaluate(() => [...document.querySelectorAll('.resume-card-preview .resume-monogram.has-photo img')].length)
log('home-thumb-photos', { count: homeThumbPhotos })
if (!homeThumbPhotos) throw new Error('home resume thumbs did not reuse the avatar')
await page.screenshot({ path: 'dev/avatar-home.png' })

// --- B: feat cards have no UA black border (#80) ---
await page.goto(`${APP}/#/features`)
await page.waitForSelector('.feat-hero', { timeout: 15000 })
await settle()
const featBorders = await page.evaluate(() => [...document.querySelectorAll('.feat-card')].map(el => {
  const cs = getComputedStyle(el)
  return { w: cs.borderTopWidth, style: cs.borderTopStyle, color: cs.borderTopColor }
}))
log('feat-card-borders', featBorders)
if (featBorders.length < 2 || featBorders.some(b => b.w !== '0px' || b.style !== 'none')) throw new Error(`feat cards still have a border: ${JSON.stringify(featBorders)}`)
await page.screenshot({ path: 'dev/avatar-features.png' })

// --- C: profile page avatar + basic-info photo field ---
await page.goto(`${APP}/#/profile`)
await page.waitForSelector('.profile-hero', { timeout: 15000 })
await settle()
const profileAvatar = await page.evaluate(() => ({
  img: Boolean(document.querySelector('.profile-avatar img')),
  cam: Boolean(document.querySelector('.profile-avatar .avatar-cam')),
}))
log('profile-avatar', profileAvatar)
if (!profileAvatar.img) throw new Error('profile hero avatar did not reuse the photo')
await page.screenshot({ path: 'dev/avatar-profile.png' })
await clickText(null, '个人基础资料')
await page.waitForSelector('.photo-picker img', { timeout: 8000 })
log('profile-form-photo', { pickerImg: true })
await clickText(null, '关闭')
await page.waitForTimeout(700)

// --- D: create flow reuse card ---
await page.goto(`${APP}/#/create`)
await page.waitForSelector('.quick-primary', { timeout: 15000 })
await settle()
await clickText(null, '使用此模板')
await page.waitForSelector('.reuse-profile-card', { timeout: 8000 })
const reuseImg = await page.evaluate(() => Boolean(document.querySelector('.reuse-avatar img')))
log('create-reuse-avatar', { img: reuseImg })
if (!reuseImg) throw new Error('create reuse card did not show the avatar')
await page.screenshot({ path: 'dev/avatar-create.png' })

// --- E: editor fallback, photo sheet, basic info merge ---
const resumeId = await page.evaluate(() => JSON.parse(localStorage.getItem('resumecraft.resumes.v1'))[0].id)
await page.goto(`${APP}/#/editor/${resumeId}`)
await page.waitForSelector('.template-switch', { timeout: 15000 })
await page.waitForSelector('.resume-page:not(.is-measuring) .resume-monogram.has-photo img', { timeout: 15000 })
await settle()
log('editor-fallback-photo', { monogramImg: true })
await page.screenshot({ path: 'dev/avatar-editor.png' })

await page.evaluate(() => document.querySelector('.resume-page:not(.is-measuring) .resume-monogram').click())
await page.waitForSelector('.photo-preview.has-photo img', { timeout: 8000 })
const sheetMeta = await page.evaluate(() => document.querySelector('.photo-meta strong').textContent)
log('editor-photo-sheet', { meta: sheetMeta })
if (!sheetMeta.includes('复用个人头像')) throw new Error('photo sheet should say it reuses the personal avatar')
await page.screenshot({ path: 'dev/avatar-editor-sheet.png' })
await clickText(null, '管理个人头像')
await page.waitForSelector('.adm-popup h2', { timeout: 8000 })
const bridgePreview = await popup('个人头像').locator('.photo-preview img').count()
log('avatar-bridge', { previewImg: bridgePreview })
if (!bridgePreview) throw new Error('manage-avatar bridge did not show current photo')
await clickText(null, '关闭')
await page.waitForTimeout(700)

await page.evaluate(() => document.querySelector('.resume-page:not(.is-measuring) .resume-profile').click())
await page.waitForSelector('.photo-picker img', { timeout: 8000 })
await clickText(null, '更新到简历')
await page.waitForTimeout(900)
const merged = await page.evaluate(() => {
  const resumes = JSON.parse(localStorage.getItem('resumecraft.resumes.v1'))
  const profile = JSON.parse(localStorage.getItem('resumecraft.profile.v1'))
  const r = resumes.find(item => item.id === resumes[0].id)
  return { resumePhotoStripped: !r.profile.photo, globalKept: Boolean(profile.photo), monogramStill: Boolean(document.querySelector('.resume-page:not(.is-measuring) .resume-monogram.has-photo img')) }
})
log('editor-profile-merge', merged)
if (!merged.resumePhotoStripped || !merged.globalKept || !merged.monogramStill) throw new Error('basic-info merge broke photo reuse')

// --- F: share link carries the resolved photo ---
await clickText(null, '导出 / 分享')
await page.waitForSelector('.export-options', { timeout: 8000 })
await clickText(null, '生成在线简历地址')
await page.waitForSelector('.share-result input', { timeout: 8000 })
const shareUrl = await page.evaluate(() => document.querySelector('.share-result input').value)
log('share-url', { ok: shareUrl.includes('#/share/'), length: shareUrl.length })
if (!shareUrl.includes('#/share/')) throw new Error('share url not generated')
await page.goto(shareUrl)
await page.waitForSelector('.share-page .resume-monogram img', { timeout: 15000 })
await settle()
log('share-photo', { monogramImg: true })
await page.screenshot({ path: 'dev/avatar-share.png' })

// --- G: per-resume override then remove restores fallback ---
await page.goto(`${APP}/#/editor/${resumeId}`)
await page.waitForSelector('.resume-page:not(.is-measuring) .resume-monogram', { timeout: 15000 })
await settle()
await page.evaluate(() => document.querySelector('.resume-page:not(.is-measuring) .resume-monogram').click())
await page.waitForSelector('.photo-preview', { timeout: 8000 })
await popup('简历照片').locator('input[type="file"]').setInputFiles(IMG2)
await page.waitForTimeout(1200)
const override = await page.evaluate(() => {
  const resumes = JSON.parse(localStorage.getItem('resumecraft.resumes.v1'))
  return { stored: Boolean(resumes[0].photo), meta: document.querySelector('.photo-meta strong').textContent }
})
log('editor-override', override)
if (!override.stored || !override.meta.includes('本简历专用照片')) throw new Error('per-resume override failed')
await clickText(null, '移除专用照片')
await page.waitForTimeout(900)
const restored = await page.evaluate(() => {
  const resumes = JSON.parse(localStorage.getItem('resumecraft.resumes.v1'))
  return { stored: Boolean(resumes[0].photo), monogramStill: Boolean(document.querySelector('.resume-page:not(.is-measuring) .resume-monogram.has-photo img')) }
})
log('editor-override-removed', restored)
if (restored.stored || !restored.monogramStill) throw new Error('removing override should restore the personal avatar')

log('console-errors', errors)
fs.writeFileSync('dev/avatar-regression.json', JSON.stringify({ results: out, errors }, null, 2))
await browser.close()
if (errors.length) throw new Error(`console errors present: ${JSON.stringify(errors)}`)
console.log('AVATAR VERIFY DONE')