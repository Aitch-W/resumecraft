// 线上验收：公开地址实测 人机验证 → 真实模型润色 整条链路（无凭证，只走公开接口）。
const BASE = process.env.ACCEPT_BASE || 'https://resumecraft-lobqr7lajca.qoder.zone/functions/v1/app'
const DEVICE = 'acceptance-' + new Date().toISOString().slice(0, 10)

let pass = 0, fail = 0
const check = (name, ok, extra = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ' · ' + extra : ''}`) }
const get = async p => { const r = await fetch(BASE + p); return { status: r.status, body: await r.json() } }
const ORIGIN = new URL(BASE).origin
const post = async (p, obj) => {
  const r = await fetch(BASE + p, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ORIGIN }, body: JSON.stringify(obj) })
  return { status: r.status, body: await r.json() }
}

function solveCaptcha(svg) {
  const chars = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1]).join('').replace(/\s+/g, ' ')
  const m = chars.match(/(\d+)([+\-×])(\d+)/)
  if (!m) throw new Error('cannot parse captcha: ' + chars)
  const a = Number(m[1]), b = Number(m[3])
  return m[2] === '+' ? a + b : m[2] === '-' ? a - b : a * b
}

const health = await get('/api/health')
check('health 200', health.status === 200)
check('configured true', health.body.configured === true)
check('prod mode dev:false', health.body.dev === false)
check('model deepseek-chat', health.body.model === 'deepseek-chat', String(health.body.model))
check('corpus 25 dirs / 150 exemplars', health.body.corpus?.directions === 25 && health.body.corpus?.exemplars === 150, JSON.stringify(health.body.corpus))
check('limits 20/ip 5/device', health.body.limits?.ipPerDay === 20 && health.body.limits?.devicePerDay === 5)

const c1 = await get('/api/captcha')
check('captcha svg, no devAnswer leak', c1.status === 200 && typeof c1.body.svg === 'string' && !('devAnswer' in c1.body))
const wrong = await post('/api/captcha/verify', { id: c1.body.id, answer: solveCaptcha(c1.body.svg) + 1 })
check('wrong answer 403', wrong.status === 403 && wrong.body.code === 'CAPTCHA_INVALID')

const forged = await post('/api/ai/polish', { deviceId: DEVICE, passToken: 'forged-token', payload: { text: 'x' } })
check('forged pass 403', forged.status === 403 && forged.body.code === 'PASS_INVALID')

const c2 = await get('/api/captcha')
const verify = await post('/api/captcha/verify', { id: c2.body.id, answer: solveCaptcha(c2.body.svg) })
check('verify 200 + passToken', verify.status === 200 && !!verify.body.passToken)

const polish = await post('/api/ai/polish', {
  deviceId: DEVICE,
  passToken: verify.body.passToken,
  payload: { kind: 'internship', title: '前端开发实习生', text: '在公司里做页面，用了react，修了一些bug，页面变快了' },
})
check('polish 200 real model', polish.status === 200 && typeof polish.body.result?.text === 'string' && polish.body.result.text.length > 10,
  `device ${polish.body.usage?.device?.used}/${polish.body.usage?.device?.limit}`)
if (polish.status === 200) console.log('--- polished ---\n' + polish.body.result.text + '\n----------------')
else console.log('polish error:', polish.status, JSON.stringify(polish.body))

const reuse = await post('/api/ai/polish', { deviceId: DEVICE, passToken: verify.body.passToken, payload: { text: 'x' } })
check('pass single-use 403', reuse.status === 403 && reuse.body.code === 'PASS_INVALID')

const h2 = await get('/api/health')
console.log('stats (per-isolate, informational):', JSON.stringify(h2.body.stats))

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
