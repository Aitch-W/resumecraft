import { chromium } from 'playwright-core'
import { writeFileSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = 'http://localhost:5173/#/editor/sample-frontend'
const out = {}
const errors = []

const browser = await chromium.launch({ executablePath: EDGE, headless: true, args: ['--force-color-profile=srgb'] })
const context = await browser.newContext({ viewport: { width: 480, height: 960 }, deviceScaleFactor: 2, acceptDownloads: true })
const page = await context.newPage()
page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`) })

async function settle() {
  await page.waitForFunction(() => !document.querySelector('.resume-page.is-measuring') && document.querySelectorAll('.resume-page:not(.is-measuring)').length > 0, null, { timeout: 15000 })
  await page.waitForTimeout(450)
}

async function layoutInfo(label) {
  const info = await page.evaluate(() => ({
    paperClass: document.querySelector('.resume-page:not(.is-measuring)')?.className ?? '',
    pages: Array.from(document.querySelectorAll('.resume-page:not(.is-measuring)')).map((p, i) => ({
      page: i + 1,
      items: Array.from(p.querySelectorAll('[data-flow]')).map(el => ({
        flow: el.dataset.flow,
        id: el.dataset.flowId ?? '',
        part: el.dataset.flowPart ?? '',
        stub: el.classList.contains('module-stub'),
        continued: el.classList.contains('module-continued'),
        resumed: el.classList.contains('module-resumed'),
      })),
    })),
  }))
  out[label] = info
  console.log(`[${label}] pages=${info.pages.length} class=${info.paperClass.split(' ').filter(c => c.startsWith('density') || c.startsWith('layout')).join(' ')}`)
  for (const p of info.pages) console.log(`  p${p.page}: ${p.items.map(it => `${it.flow}${it.id ? ':' + it.id.slice(0, 8) : ''}${it.part && it.part !== 'all' ? '(' + it.part + ')' : ''}${it.stub ? '[stub]' : ''}${it.continued ? '[续下]' : ''}${it.resumed ? '[续上]' : ''}`).join(' | ')}`)
  return info
}

async function exportPdf(name) {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    page.click('.preview-bar .adm-button'),
  ])
  await download.saveAs(`dev/${name}.pdf`)
  console.log(`[export] dev/${name}.pdf`)
}

async function setDensity(mode) {
  const idx = mode === 'compact' ? 2 : 1
  await page.click(`.preview-bar .density-toggle button:nth-child(${idx})`)
  await page.waitForFunction(m => document.querySelector('.resume-page:not(.is-measuring)')?.className.includes(`density-${m}`), mode, { timeout: 10000 })
  await settle()
}

async function setTemplate(id) {
  await page.evaluate(tid => {
    const resumes = JSON.parse(localStorage.getItem('resumecraft.resumes.v1'))
    const r = resumes.find(x => x.id === 'sample-frontend')
    r.templateId = tid
    localStorage.setItem('resumecraft.resumes.v1', JSON.stringify(resumes))
    const added = JSON.parse(localStorage.getItem('resumecraft.addedTemplates.v1') || '[]')
    if (!added.includes(tid)) { added.push(tid); localStorage.setItem('resumecraft.addedTemplates.v1', JSON.stringify(added)) }
  }, id)
  await page.reload()
  await settle()
}

try {
  await page.goto(BASE)
  await settle()
  await layoutInfo('edit-initial')

  // 进入导出预览（标准密度）
  await page.click('.canvas-view-toggle')
  await settle()
  await layoutInfo('preview-standard')
  await page.screenshot({ path: 'dev/density-standard-preview.png', fullPage: true })

  // 切换紧凑
  await setDensity('compact')
  await layoutInfo('preview-compact')
  await page.screenshot({ path: 'dev/density-compact-preview.png', fullPage: true })

  // 两种密度分别导出
  await exportPdf('density-compact')
  await setDensity('normal')
  await layoutInfo('preview-standard-again')
  await exportPdf('density-standard')

  // 导出面板里的切换口
  await page.click('.editor-nav .adm-button')
  await page.waitForSelector('.export-density', { timeout: 5000 })
  await page.screenshot({ path: 'dev/density-export-sheet.png' })
  const sheetToggle = await page.evaluate(() => Array.from(document.querySelectorAll('.export-density .density-toggle button')).map(b => ({ text: b.textContent, active: b.classList.contains('active') })))
  console.log('[export-sheet] toggle:', JSON.stringify(sheetToggle))
  await page.click('.export-density .density-toggle button:nth-child(2)')
  await page.waitForFunction(() => document.querySelector('.resume-page:not(.is-measuring)')?.className.includes('density-compact'), null, { timeout: 10000 })
  console.log('[export-sheet] switched to compact OK')
  await page.click('.adm-popup .sheet-title .adm-button')
  await page.waitForTimeout(400)

  // 持久化：刷新后密度保留
  await page.reload()
  await settle()
  const persisted = await page.evaluate(() => {
    const r = JSON.parse(localStorage.getItem('resumecraft.resumes.v1')).find(x => x.id === 'sample-frontend')
    return { stored: r.density, paper: document.querySelector('.resume-page')?.className.includes('density-compact') }
  })
  console.log('[persist]', JSON.stringify(persisted))
  out.persist = persisted

  // 左侧栏双栏模板（紧凑 + 标准）
  await page.click('.canvas-view-toggle')
  await settle()
  await setTemplate('xu-033')
  await page.click('.canvas-view-toggle')
  await settle()
  await setDensity('compact')
  await layoutInfo('sidebar-compact')
  await page.screenshot({ path: 'dev/density-sidebar-compact.png', fullPage: true })
  await exportPdf('density-sidebar-compact')
  await setDensity('normal')
  await layoutInfo('sidebar-standard')
  await page.screenshot({ path: 'dev/density-sidebar-standard.png', fullPage: true })
  await exportPdf('density-sidebar-standard')

  // 深色横幅双栏模板（紧凑）
  await setTemplate('xu-015')
  await page.click('.canvas-view-toggle')
  await settle()
  await setDensity('compact')
  await layoutInfo('banner-compact')
  await page.screenshot({ path: 'dev/density-banner-compact.png', fullPage: true })
  await exportPdf('density-banner-compact')

  // 首页缩略图不受紧凑影响（is-mini 排除）
  await page.goto('http://localhost:5173/#/')
  await page.waitForSelector('.resume-paper.is-mini', { timeout: 10000 })
  const mini = await page.evaluate(() => {
    const el = document.querySelector('.resume-paper.is-mini .module-description p')
    return el ? getComputedStyle(el).fontSize : 'none'
  })
  console.log('[mini] description font-size:', mini)
  out.miniFontSize = mini
} catch (e) {
  errors.push(`script: ${e.message}`)
  await page.screenshot({ path: 'dev/density-failure.png', fullPage: true }).catch(() => {})
} finally {
  writeFileSync('dev/density-layouts.json', JSON.stringify(out, null, 2))
  console.log('[errors]', errors.length ? errors.join('\n') : 'none')
  await browser.close()
}