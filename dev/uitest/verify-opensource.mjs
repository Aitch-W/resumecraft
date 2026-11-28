// Headless regression: opensource branch (live / real-error / labeled-demo) + interview answer reveal.
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const APP = 'http://localhost:5173'
const LIVE = 'http://127.0.0.1:8792'
const ERR = 'http://127.0.0.1:8790'
const DEMO = 'http://127.0.0.1:8791'
const out = []
const log = (label, data) => { out.push({ label, data }); console.log(label, JSON.stringify(data)) }
const errors = []

const browser = await chromium.launch({ executablePath: EDGE, headless: true })

async function newPage(gateway) {
  const context = await browser.newContext({ viewport: { width: 480, height: 960 }, deviceScaleFactor: 2 })
  await context.addInitScript(base => { localStorage.setItem('resumecraft.ai-gateway.v1', base) }, gateway)
  const page = await context.newPage()
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
  page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`) })
  return { context, page }
}

async function solveCaptcha(page) {
  await page.waitForSelector('.ai-gate-sheet img.captcha-img[src^="data:"]', { timeout: 15000 })
  const src = await page.getAttribute('.ai-gate-sheet img.captcha-img', 'src')
  const svg = decodeURIComponent(src.replace('data:image/svg+xml;utf8,', ''))
  const expr = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1]).join('')
  const m = expr.replace(/\s/g, '').match(/^(\d+)([+\-×])(\d+)=\?$/)
  if (!m) throw new Error(`captcha parse failed: ${expr}`)
  const a = Number(m[1]), b = Number(m[3])
  const answer = m[2] === '+' ? a + b : m[2] === '-' ? a - b : a * b
  await page.fill('.captcha-answer input', String(answer))
  return answer
}

async function submitGate(page, label) {
  await solveCaptcha(page)
  await page.click(`.ai-gate-sheet button:has-text("${label}")`)
}

async function openSourceTab(page) {
  await page.click('.diagnose-entry')
  await page.waitForSelector('.diag-tabs')
  await page.click('.diag-tabs button:nth-child(2)')
  await page.click('button:has-text("从 GitHub 实时检索推荐")')
}

// --- A: live GitHub search through canned upstream ---
{
  const { context, page } = await newPage(LIVE)
  await page.goto(`${APP}/#/editor/sample-frontend`)
  await page.waitForSelector('.diagnose-entry')
  await openSourceTab(page)
  await submitGate(page, '验证并生成')
  await page.waitForSelector('.os-repo', { timeout: 30000 })
  const live = await page.evaluate(() => ({
    head: document.querySelector('.diag-summary-head strong')?.textContent,
    repos: [...document.querySelectorAll('.os-repo')].map(r => ({
      name: r.querySelector('.os-repo-head strong')?.textContent,
      stars: r.querySelector('.os-stars')?.textContent ?? null,
      lang: r.querySelector('.os-lang')?.textContent ?? null,
      reason: (r.querySelector('.os-reason')?.textContent ?? '').length,
      step: (r.querySelector('.os-step')?.textContent ?? '').length,
      link: Boolean(r.querySelector('.os-link')),
    })),
    demoChip: Boolean(document.querySelector('.demo-chip')),
    demoBanner: Boolean(document.querySelector('.demo-banner')),
  }))
  log('os-live', live)
  await page.screenshot({ path: 'dev/os-live.png', fullPage: true })
  await context.close()
}

// --- B: GitHub unreachable -> inline real error + retry, never demo ---
{
  const { context, page } = await newPage(ERR)
  await page.goto(`${APP}/#/editor/sample-frontend`)
  await page.waitForSelector('.diagnose-entry')
  await openSourceTab(page)
  await submitGate(page, '验证并生成')
  await page.waitForSelector('.os-error', { timeout: 30000 })
  const first = await page.evaluate(() => ({
    message: document.querySelector('.os-error p')?.textContent,
    retry: Boolean([...document.querySelectorAll('.os-error button')].find(b => b.textContent.includes('重试实时检索'))),
    repos: document.querySelectorAll('.os-repo').length,
    demoChip: Boolean(document.querySelector('.demo-chip')),
  }))
  log('os-error-first', first)
  await page.click('.os-error button:has-text("重试实时检索")')
  await submitGate(page, '验证并生成')
  await page.waitForSelector('.os-error', { timeout: 30000 })
  const second = await page.evaluate(() => ({
    message: document.querySelector('.os-error p')?.textContent,
    repos: document.querySelectorAll('.os-repo').length,
    demoChip: Boolean(document.querySelector('.demo-chip')),
    demoBanner: Boolean(document.querySelector('.demo-banner')),
  }))
  log('os-error-retry', second)
  await page.screenshot({ path: 'dev/os-error.png', fullPage: true })
  await context.close()
}

// --- C: quota exhausted -> 429 -> labeled fixed demo ---
{
  const { context, page } = await newPage(DEMO)
  await page.goto(`${APP}/#/editor/sample-frontend`)
  await page.waitForSelector('.diagnose-entry')
  await openSourceTab(page)
  await submitGate(page, '验证并生成')
  await page.waitForSelector('.os-repo', { timeout: 30000 })
  const demo = await page.evaluate(() => ({
    head: document.querySelector('.diag-summary-head strong')?.textContent,
    repos: document.querySelectorAll('.os-repo').length,
    demoChip: document.querySelector('.demo-chip')?.textContent ?? null,
    demoBanner: document.querySelector('.demo-banner')?.textContent ?? null,
  }))
  log('os-demo', demo)
  await page.screenshot({ path: 'dev/os-demo.png', fullPage: true })
  await context.close()
}

// --- D: interview QA reveal + full mock round (one captcha) + history ---
{
  const { context, page } = await newPage(LIVE)
  await page.goto(`${APP}/#/interview`)
  await page.waitForSelector('.interview-mode.qa-mode')
  await page.click('.interview-mode.qa-mode')
  await page.click('button:has-text("生成全部问答")')
  await submitGate(page, '验证并开始面试')
  await page.waitForSelector('.interview-qa details', { timeout: 30000 })
  await page.click('.interview-qa li:first-child details summary')
  const qa = await page.evaluate(() => {
    const d = document.querySelector('.interview-qa li:first-child details')
    return {
      summary: d.querySelector('summary')?.textContent,
      model: (d.querySelector('.qa-model p')?.textContent ?? '').length,
      modelHead: d.querySelector('.qa-model strong')?.textContent,
      points: (d.querySelector('.qa-points p')?.textContent ?? '').length,
      pointsHead: d.querySelector('.qa-points strong')?.textContent,
    }
  })
  log('qa-reveal', qa)
  await page.screenshot({ path: 'dev/qa-reveal.png', fullPage: true })

  await page.click('button:has-text("用这份简历模拟作答")')
  await page.click('button:has-text("出题并开始面试")')
  await submitGate(page, '验证并开始面试')
  await page.waitForSelector('.mock-answer-sheet', { timeout: 30000 })
  const verified = await page.evaluate(() => Boolean(document.querySelector('.interview-verified')))
  log('mock-verified', { verified })
  const grades = []
  for (let i = 0; i < 5; i++) {
    await page.fill('#interview-answer', `第${i + 1}题回答：我在校园二手交易平台里负责前端架构与性能优化，用组件复用和分页加载把搜索响应从 1.4 秒降到 0.4 秒，并用 Performance 面板实测验证。`)
    await page.click('button:has-text("提交回答并评分")')
    await page.waitForSelector('.grade-card', { timeout: 30000 })
    const gateDuringGrade = await page.evaluate(() => Boolean(document.querySelector('.ai-gate-sheet .captcha-img')))
    const card = await page.evaluate(() => ({
      score: document.querySelector('.grade-score strong')?.textContent,
      feedback: (document.querySelector('.grade-feedback')?.textContent ?? '').length,
    }))
    if (i === 0) {
      await page.click('.grade-card details summary')
      card.reveal = await page.evaluate(() => {
        const d = document.querySelector('.grade-card details')
        return { model: (d.querySelector('.qa-model p')?.textContent ?? '').length, points: (d.querySelector('.qa-points p')?.textContent ?? '').length }
      })
      await page.screenshot({ path: 'dev/mock-grade-reveal.png', fullPage: true })
    }
    grades.push({ ...card, gateDuringGrade })
    await page.click(i === 4 ? 'button:has-text("完成并保存本轮面试")' : 'button:has-text("下一题")')
    if (i < 4) await page.waitForSelector('.mock-answer-sheet textarea:not([disabled])', { timeout: 15000 })
  }
  log('mock-grades', grades)
  await page.waitForSelector('.result-average', { timeout: 15000 })
  const result = await page.evaluate(() => ({
    average: document.querySelector('.result-average strong')?.textContent,
    reviews: document.querySelectorAll('.mock-review-list > li').length,
    reveals: document.querySelectorAll('.mock-review-list details').length,
  }))
  log('mock-result', result)
  await page.screenshot({ path: 'dev/interview-result.png', fullPage: true })

  await page.goto(`${APP}/#/features`)
  await page.waitForSelector('.history-item')
  await page.click('.history-item')
  await page.waitForSelector('.tall-sheet details')
  await page.click('.tall-sheet li:first-child details summary')
  const history = await page.evaluate(() => {
    const d = document.querySelector('.tall-sheet li:first-child details')
    return {
      meta: document.querySelector('.history-meta')?.textContent,
      model: (d.querySelector('.qa-model p')?.textContent ?? '').length,
      points: (d.querySelector('.qa-points p')?.textContent ?? '').length,
    }
  })
  log('history-reveal', history)
  await context.close()
}

await browser.close()
fs.writeFileSync('dev/opensource-regression.json', JSON.stringify({ out, errors }, null, 2))
console.log('ERRORS:', JSON.stringify(errors))