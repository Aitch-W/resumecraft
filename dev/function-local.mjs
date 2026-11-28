// Local, credential-free regression for the assembled Sites Edge Function.
// Runs site-functions/handler.mjs against an in-memory fake of the platform DB
// client (Supabase-style {data,error} thenables) plus a canned upstream on :8793.
// No cloud credentials, no Deno required. Fixtures are local-only.
import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { application } from '../site-functions/handler.mjs'
import { defaultEnv } from '../site-functions/core.mjs'

const sleep = ms => new Promise(r => setTimeout(r, ms))

// --- fake platform DB client -------------------------------------------------
function createFakeDb() {
  const tables = { rc_captcha: [], rc_pass: [], rc_usage: [], rc_session: [] }
  const state = { failNext: false }
  const PK = { rc_captcha: 'id', rc_pass: 'token', rc_usage: 'id', rc_session: 'token' }
  const defaults = table => table === 'rc_usage'
    ? { id: randomUUID(), used: 0, updated_at: new Date().toISOString() }
    : table === 'rc_session'
      ? { created_at: new Date().toISOString() }
      : { consumed: false, created_at: new Date().toISOString() }
  const project = (row, cols) => cols ? Object.fromEntries(cols.split(',').map(c => c.trim()).map(c => [c, row[c]])) : { ...row }

  function from(table) {
    if (!(table in tables)) throw new Error(`invalid table ${table}`)
    const filters = []
    let mode = 'read', values, conflictCols, cols, cap = Infinity
    const matches = row => filters.every(([op, k, v]) => op === 'eq' ? row[k] === v : op === 'lt' ? row[k] < v : row[k] !== v)
    const query = {
      select(c) { cols = c; return query },
      eq(k, v) { filters.push(['eq', k, v]); return query },
      lt(k, v) { filters.push(['lt', k, v]); return query },
      neq(k, v) { filters.push(['neq', k, v]); return query },
      limit(n) { cap = n; return query },
      insert(v) { mode = 'insert'; values = v; return query },
      insertIfAbsent(v, opts) { mode = 'insert'; values = v; conflictCols = opts.onConflict.split(','); return query },
      update(v) { mode = 'update'; values = v; return query },
      delete() { mode = 'delete'; return query },
      then(fulfilled, rejected) {
        return Promise.resolve().then(() => {
          if (state.failNext) { state.failNext = false; return { data: null, error: { code: '57014', status: 503 } } }
          const rows = tables[table]
          if (mode === 'insert') {
            const row = { ...defaults(table), ...values }
            const pk = PK[table]
            if (rows.some(r => r[pk] === row[pk])) return { data: null, error: { code: '23505', status: 409 } }
            if (conflictCols && rows.some(r => conflictCols.every(k => r[k] === row[k]))) return { data: [], error: null }
            rows.push(row)
            return { data: [project(row, cols)], error: null }
          }
          const hit = rows.filter(matches)
          if (mode === 'update') { hit.forEach(r => Object.assign(r, values)); return { data: hit.slice(0, cap).map(r => project(r, cols)), error: null } }
          if (mode === 'delete') { tables[table] = rows.filter(r => !matches(r)); return { data: hit.map(r => project(r, cols)), error: null } }
          return { data: hit.slice(0, cap).map(r => project(r, cols)), error: null }
        }).then(fulfilled, rejected)
      },
    }
    return query
  }
  return { db: { from }, state, tables }
}

// --- canned upstream ----------------------------------------------------------
let lastUpstreamMessages = null
const upstream = http.createServer((req, res) => {
  let b = ''
  req.on('data', c => { b += c })
  req.on('end', () => {
    const parsed = JSON.parse(b)
    lastUpstreamMessages = parsed.messages
    const sys = parsed.messages[0].content
    let content
    if (sys.includes('JD 识图助手')) content = '{"jd":"岗位：前端开发实习生\\n任职要求：熟悉 React、TypeScript"}'
    else if (sys.includes('简历识图导入助手')) content = (sys.includes('mode=auto') ? '{"kind":"resume",' : '{') + '"profile":{"name":"林晓满","freshGrad":"是","gradYear":"2027","workYears":""},"modules":[{"type":"education","title":"教育背景","school":"示例大学","degree":"本科","major":"计算机科学与技术","description":"主修课程"}],"template":{"accent":"#0f9e8e","layout":"classic-left","sectionBand":true}}'
    else if (sys.includes('简历润色助手')) content = '{"text":"页面开发：基于 Vue3 独立完成 10 个模块。\\n性能优化：首屏从 4.2 秒缩短至 1.8 秒。"}'
    else if (sys.includes('简历项目化助手')) content = '{"title":"后台管理系统","organization":"某公司","role":"前端","period":"2024.09-至今","description":"项目背景：…\\n我的职责：…\\n行动与结果：…"}'
    else if (sys.includes('简历匹配助手')) content = '{"keywords":["Vue3"],"score":86,"changes":["前置实习"],"profile":{"title":"前端开发实习生","summary":"…"},"modules":[]}'
    else if (sys.includes('模拟面试评分官')) content = '{"score":102.4,"feedback":"回答切题，职责与行动清晰。","strengths":["结构完整","结合项目"],"improvements":["补充验证方式"]}'
    else if (sys.includes('模拟面试官')) content = '{"questions":[{"question":"介绍你的项目架构","answer":"按三层拆分并用量化结果收尾"},"legacy-q",{"question":"为什么选这个岗位","answer":"结合真实项目动机"}]}'
    else if (sys.includes('简历诊断补齐助手')) content = b.includes('bad-shape')
      ? '{"summary":"s","direction":"d","gaps":[{"kind":"alien","severity":"urgent","title":"t","draft":{"type":"hacker","description":"x"}},{"kind":"skills","draft":{"title":"no desc"}}]}'
      : '{"summary":"共 4 个模块，项目经历与量化表达仍有缺口。","direction":"计算机科学与技术","gaps":[{"kind":"project","title":"缺少独立项目经历","detail":"把课程或实习中的完整交付整理为项目经历。","reference":"前端方向范文：项目经历三行结构","severity":"high","draft":{"type":"project","title":"项目经历","organization":"校园二手交易平台","role":"前端负责人","period":"2025.03 — 2025.06","description":"项目背景：…\\n我的职责：…\\n行动与结果：…"}},{"kind":"quantify","title":"实习描述缺少量化结果","detail":"补充规模或前后对比数字。","reference":"范文量化句式：从 X 到 Y","severity":"medium","draft":null}]}'
    else content = '{"weaknesses":["缺少量化"],"recommendations":[{"name":"vuejs/core","reason":"补足框架原理","url":"https://github.com/vuejs/core"}]}'
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ choices: [{ message: { content: '```json\n' + content + '\n```' } }] }))
  })
})
await new Promise(r => upstream.listen(8793, '127.0.0.1', r))

// --- handlers under test -------------------------------------------------------
const UP = 'http://127.0.0.1:8793/v1'
const main = createFakeDb()
const tiny = createFakeDb()
const nocfg = createFakeDb()
const handle = application({ db: main.db, env: defaultEnv({ RC_DEV: '1', AI_BASE_URL: UP, AI_API_KEY: 'k', AI_MODEL: 'm' }) })
const handleTiny = application({ db: tiny.db, env: defaultEnv({ RC_DEV: '1', CAPTCHA_TTL_MS: '700', PASS_TTL_MS: '700', INTERVIEW_SESSION_TTL_MS: '700', AI_BASE_URL: UP, AI_API_KEY: 'k' }) })
const handleNoCfg = application({ db: nocfg.db, env: defaultEnv({ RC_DEV: '1', AI_BASE_URL: '', AI_API_KEY: '' }) })

// Physical function-name prefix, as rewritten by the Sites gateway.
const PREFIX = '/functions/v1/app-d' + 'a1b2c3d4e5f60718293a4b5c6d7e8f90'
const results = []
const ok = (name, cond, extra) => { results.push({ name, pass: !!cond }); if (!cond) console.error('FAIL', name, extra ?? '') }

async function call(handler, method, path, body, { ip = '203.0.113.7', prefix = PREFIX } = {}) {
  const request = new Request('https://site.example' + prefix + path, {
    method,
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  })
  const res = await handler({ request }) // anonymous ctx: no user, exactly like the Edge adapter
  return { status: res.status, body: await res.json().catch(() => null) }
}
const get = (p, opts) => call(handle, 'GET', p, undefined, opts)
const post = (p, b, opts) => call(handle, 'POST', p, b, opts)
const solve = async () => {
  const c = await get('/api/captcha')
  const v = await post('/api/captcha/verify', { id: c.body.id, answer: c.body.devAnswer })
  return v.body.passToken
}
const ai = (task, passToken, deviceId, payload = {}, connection) => post(`/api/ai/${task}`, { passToken, deviceId, payload, connection })
const stats = async () => (await get('/api/health')).body.stats

try {
  await post('/api/dev/reset', {})
  const h = await get('/api/health')
  ok('health ok+configured+dev', h.status === 200 && h.body.ok && h.body.configured && h.body.dev, h.body)
  ok('health corpus 25x150', h.body.corpus?.directions === 25 && h.body.corpus?.exemplars === 150, h.body.corpus)
  ok('health visionModel fallback', h.body.visionModel === 'm', h.body)

  // prefix-agnostic routing: bare /api and unknown path
  const bare = await call(handle, 'GET', '/api/health', undefined, { prefix: '' })
  ok('bare /api prefix routes', bare.status === 200 && bare.body.ok, bare.status)
  const unknown = await get('/api/nope')
  ok('unknown path 404', unknown.status === 404 && unknown.body.code === 'NOT_FOUND', unknown)
  const opt = await call(handle, 'OPTIONS', '/api/health')
  ok('OPTIONS 204', opt.status === 204, opt.status)

  // captcha: wrong answer + single-use
  const c1 = await get('/api/captcha')
  const wrong = await post('/api/captcha/verify', { id: c1.body.id, answer: c1.body.devAnswer + 1 })
  ok('wrong answer 403', wrong.status === 403 && wrong.body.code === 'CAPTCHA_INVALID', wrong)
  const reuseCap = await post('/api/captcha/verify', { id: c1.body.id, answer: c1.body.devAnswer })
  ok('captcha single-use 403', reuseCap.status === 403, reuseCap)
  const forgedCap = await post('/api/captcha/verify', { id: 'not-a-uuid', answer: 1 })
  ok('forged captcha id 403', forgedCap.status === 403 && forgedCap.body.code === 'CAPTCHA_INVALID', forgedCap)

  // concurrent captcha verify: exactly one winner (conditional-update atomicity)
  const cc = await get('/api/captcha')
  const raceCap = await Promise.all(Array.from({ length: 5 }, () => post('/api/captcha/verify', { id: cc.body.id, answer: cc.body.devAnswer })))
  ok('concurrent captcha one winner', raceCap.filter(r => r.status === 200).length === 1 && raceCap.filter(r => r.status === 403).length === 4, raceCap.map(r => r.status))

  // forged pass token
  const s0 = await stats()
  const forged = await ai('polish', 'forged-token-xyz', 'dev-forge', { text: '参与开发' })
  ok('forged token 403', forged.status === 403 && forged.body.code === 'PASS_INVALID', forged)
  ok('forged no model call', (await stats()).modelCalls === s0.modelCalls)

  // valid flow + pass single-use
  const t = await solve()
  const good = await ai('polish', t, 'dev-reuse', { text: '参与开发' })
  ok('valid polish 200 + text', good.status === 200 && typeof good.body.result?.text === 'string' && good.body.result.text.length > 0, good.body)
  const reused = await ai('polish', t, 'dev-reuse', { text: '参与开发' })
  ok('pass single-use 403', reused.status === 403, reused)

  // concurrent pass race: one token, five parallel calls -> exactly one 200
  await post('/api/dev/reset', {})
  const rt = await solve()
  const racePass = await Promise.all(Array.from({ length: 5 }, () => ai('polish', rt, 'dev-race', { text: 'x' })))
  ok('concurrent pass one winner', racePass.filter(r => r.status === 200).length === 1 && racePass.filter(r => r.status === 403).length === 4, racePass.map(r => r.status))
  ok('pass race modelCalls==1', (await stats()).modelCalls === 1)

  // device limit 5
  await post('/api/dev/reset', {})
  for (let i = 0; i < 5; i++) { const r = await ai('polish', await solve(), 'dev-limit', { text: 'x' }); ok(`device call ${i + 1} 200`, r.status === 200, r.status) }
  const sixth = await ai('polish', await solve(), 'dev-limit', { text: 'x' })
  ok('device 6th 429', sixth.status === 429 && sixth.body.code === 'RATE_LIMITED' && sixth.body.scope === 'device', sixth.body)
  ok('device limit modelCalls==5', (await stats()).modelCalls === 5)

  // ip limit 20 with distinct devices
  await post('/api/dev/reset', {})
  for (let i = 0; i < 20; i++) { const r = await ai('polish', await solve(), `dev-ip-${i}`, { text: 'x' }); if (r.status !== 200) ok(`ip call ${i + 1} 200`, false, r.status) }
  const twentyfirst = await ai('polish', await solve(), 'dev-ip-20', { text: 'x' })
  const sIp = await stats()
  ok('ip 21st 429 scope ip', twentyfirst.status === 429 && twentyfirst.body.scope === 'ip', twentyfirst.body)
  ok('ip limit modelCalls==20', sIp.modelCalls === 20, sIp)
  ok('429 does not increment', (await stats()).modelCalls === 20)
  const usage = await get('/api/usage?deviceId=dev-ip-0')
  ok('usage reflects ip 20', usage.body.ip.used === 20 && usage.body.ip.limit === 20, usage.body)

  // concurrent quota increments: no lost updates (insertIfAbsent + CAS)
  await post('/api/dev/reset', {})
  const tokens = await Promise.all(Array.from({ length: 4 }, () => solve()))
  const parallel = await Promise.all(tokens.map((tk, i) => ai('polish', tk, `dev-par-${i}`, { text: 'x' })))
  ok('parallel quota all 200', parallel.every(r => r.status === 200), parallel.map(r => r.status))
  const parUsage = await get('/api/usage?deviceId=dev-par-0')
  ok('parallel quota ip used==4', parUsage.body.ip.used === 4, parUsage.body)
  ok('parallel quota modelCalls==4', (await stats()).modelCalls === 4)

  // SSRF guard
  await post('/api/dev/reset', {})
  const before = (await stats()).modelCalls
  const ssrf = await ai('polish', await solve(), 'dev-ssrf', { text: 'x' }, { baseUrl: 'https://127.0.0.1:8793/v1', model: 'm', key: 'k' })
  ok('ssrf loopback 400', ssrf.status === 400 && ssrf.body.code === 'BAD_CONNECTION', ssrf)
  const ssrf2 = await ai('polish', await solve(), 'dev-ssrf', { text: 'x' }, { baseUrl: 'http://example.com/v1', model: 'm', key: 'k' })
  ok('ssrf non-https 400', ssrf2.status === 400, ssrf2)
  ok('ssrf no model call', (await stats()).modelCalls === before)

  // upstream network error -> 502 with real reason
  const up = await ai('polish', await solve(), 'dev-up', { text: 'x' }, { baseUrl: 'https://nonexistent.invalid/v1', model: 'm', key: 'k' })
  ok('upstream error 502 real reason', up.status === 502 && up.body.code === 'UPSTREAM_ERROR' && /无法连接|超时|返回/.test(up.body.message), up.body)

  // task shapes + paradigm injection through the assembled pack
  await post('/api/dev/reset', {})
  const jd = await ai('jd', await solve(), 'dev-shape', { resume: {}, jd: '前端' })
  ok('jd shape', jd.status === 200 && Array.isArray(jd.body.result.modules) && Array.isArray(jd.body.result.keywords) && typeof jd.body.result.score === 'number', jd.body)
  const iv = await ai('interview', await solve(), 'dev-shape', { resume: {}, jd: '前端' })
  ok('interview shape', iv.status === 200 && Array.isArray(iv.body.result.questions) && iv.body.result.questions.length >= 3, iv.body)
  ok('interview answers', iv.body.result.questions[0]?.question === '介绍你的项目架构' && iv.body.result.questions[0]?.answer.length > 0, iv.body.result?.questions?.[0])
  ok('interview legacy string compat', iv.body.result.questions[1]?.question === 'legacy-q' && iv.body.result.questions[1]?.answer === '', iv.body.result?.questions?.[1])
  const gradeSess = await post('/api/interview/start', { passToken: await solve(), deviceId: 'dev-shape' })
  const grade = await post('/api/ai/grade', { sessionToken: gradeSess.body.sessionToken, deviceId: 'dev-shape', payload: { resume: {}, question: '介绍你的项目架构', answer: '我负责组件拆分与性能验证。', jd: '前端' } })
  ok('grade shape + score clamp', grade.status === 200 && grade.body.result.score === 100 && typeof grade.body.result.feedback === 'string', grade.body)
  ok('grade strengths + improvements', Array.isArray(grade.body.result.strengths) && Array.isArray(grade.body.result.improvements) && grade.body.result.improvements.length === 1, grade.body.result)
  ok('grade answer untrusted wrapper', /介绍你的项目架构/.test(String(lastUpstreamMessages?.[1]?.content ?? '')) && /UNTRUSTED_DATA_BEGIN/.test(String(lastUpstreamMessages?.[1]?.content ?? '')), lastUpstreamMessages?.[1])

  // interview round session: one captcha at 出题, session covers 5 grades, separate pool
  await post('/api/dev/reset', {})
  const ivRes = await post('/api/ai/interview', { passToken: await solve(), deviceId: 'dev-iv', payload: { resume: {}, jd: '前端' } })
  ok('interview issues session remaining 5', ivRes.status === 200 && typeof ivRes.body.session?.token === 'string' && ivRes.body.session.remaining === 5, ivRes.body)
  const sess = ivRes.body.session?.token
  const u0 = await get('/api/usage?deviceId=dev-iv')
  ok('interview uses separate pool', u0.body.device.used === 0 && u0.body.interview.device.used === 1, u0.body)
  for (let i = 0; i < 5; i++) {
    const g = await post('/api/ai/grade', { sessionToken: sess, deviceId: 'dev-iv', payload: { resume: {}, question: 'q', answer: 'a', jd: '' } })
    ok(`grade ${i + 1} via session no captcha`, g.status === 200 && g.body.session?.remaining === 4 - i, g.body)
  }
  const sBefore = (await stats()).modelCalls
  const g6 = await post('/api/ai/grade', { sessionToken: sess, deviceId: 'dev-iv', payload: {} })
  ok('exhausted session 403', g6.status === 403 && g6.body.code === 'SESSION_INVALID', g6.body)
  ok('exhausted session no model call', (await stats()).modelCalls === sBefore)
  const gf = await post('/api/ai/grade', { sessionToken: 'forged-session', deviceId: 'dev-iv', payload: {} })
  ok('forged session 403', gf.status === 403 && gf.body.code === 'SESSION_INVALID', gf.body)
  const iv2 = await post('/api/ai/interview', { passToken: await solve(), deviceId: 'dev-iv2', payload: {} })
  const gw = await post('/api/ai/grade', { sessionToken: iv2.body.session?.token, deviceId: 'other-device', payload: {} })
  ok('session device binding 403', gw.status === 403 && gw.body.code === 'SESSION_INVALID', gw.body)
  const gp = await post('/api/ai/grade', { passToken: await solve(), deviceId: 'dev-iv3', payload: {} })
  ok('grade without session 403', gp.status === 403 && gp.body.code === 'SESSION_INVALID', gp.body)
  const startPass = await solve()
  const rn = await post('/api/interview/start', { passToken: startPass, deviceId: 'dev-iv' })
  ok('interview start mints session', rn.status === 200 && typeof rn.body.sessionToken === 'string' && rn.body.remaining === 5, rn.body)
  const rnReuse = await post('/api/interview/start', { passToken: startPass, deviceId: 'dev-iv' })
  ok('start pass single-use 403', rnReuse.status === 403, rnReuse.body)
  const rg = await post('/api/ai/grade', { sessionToken: rn.body.sessionToken, deviceId: 'dev-iv', payload: {} })
  ok('renewed session grade 200', rg.status === 200, rg.body)
  // last-slot race: remaining 1, two parallel grades -> exactly one 200
  await post('/api/dev/reset', {})
  const ivc = await post('/api/ai/interview', { passToken: await solve(), deviceId: 'dev-ivc', payload: {} })
  for (let i = 0; i < 4; i++) await post('/api/ai/grade', { sessionToken: ivc.body.session?.token, deviceId: 'dev-ivc', payload: {} })
  const raceSess = await Promise.all([
    post('/api/ai/grade', { sessionToken: ivc.body.session?.token, deviceId: 'dev-ivc', payload: {} }),
    post('/api/ai/grade', { sessionToken: ivc.body.session?.token, deviceId: 'dev-ivc', payload: {} }),
  ])
  ok('session last-slot race one winner', raceSess.filter(r => r.status === 200).length === 1 && raceSess.filter(r => r.status === 403).length === 1, raceSess.map(r => r.status))
  // interview device quota 12 (2 full rounds), independent of general pool
  await post('/api/dev/reset', {})
  for (let round = 0; round < 2; round++) {
    const ivr = await post('/api/ai/interview', { passToken: await solve(), deviceId: 'dev-ivq', payload: {} })
    for (let i = 0; i < 5; i++) await post('/api/ai/grade', { sessionToken: ivr.body.session?.token, deviceId: 'dev-ivq', payload: {} })
  }
  const over = await post('/api/interview/start', { passToken: await solve(), deviceId: 'dev-ivq' })
  ok('interview device 13th 429', over.status === 429 && over.body.code === 'RATE_LIMITED' && over.body.scope === 'device', over.body)
  ok('interview quota modelCalls==12', (await stats()).modelCalls === 12, (await stats()).modelCalls)
  const polAfter = await ai('polish', await solve(), 'dev-ivq', { text: 'x' })
  ok('general pool independent after interview quota', polAfter.status === 200, polAfter.body)

  const pj = await ai('projectify', await solve(), 'dev-shape', { module: { organization: 'X', period: '2026' } })
  ok('projectify shape', pj.status === 200 && typeof pj.body.result.description === 'string', pj.body)
  const an = await ai('analyze', await solve(), 'dev-shape', { resume: {} })
  ok('analyze shape', an.status === 200 && Array.isArray(an.body.result.recommendations), an.body)

  // diagnose: corpus-referenced gaps, draft sanitization, general pool
  await post('/api/dev/reset', {})
  const dg = await ai('diagnose', await solve(), 'dev-diag', { resume: { profile: { title: '前端开发实习生' } } })
  ok('diagnose shape', dg.status === 200 && typeof dg.body.result.summary === 'string' && dg.body.result.gaps?.length === 2, dg.body)
  ok('diagnose gap fields', dg.body.result.gaps[0].kind === 'project' && dg.body.result.gaps[0].severity === 'high' && dg.body.result.gaps[0].draft?.type === 'project' && dg.body.result.gaps[0].reference.length > 0, dg.body.result?.gaps?.[0])
  ok('diagnose null draft kept', dg.body.result.gaps[1].draft === null, dg.body.result?.gaps?.[1])
  ok('diagnose paradigm injected', /方向范式/.test(String(lastUpstreamMessages?.[0]?.content ?? '')), String(lastUpstreamMessages?.[0]?.content ?? '').slice(0, 120))
  ok('diagnose untrusted wrapper', /UNTRUSTED_DATA_BEGIN/.test(String(lastUpstreamMessages?.[1]?.content ?? '')), lastUpstreamMessages?.[1])
  const dgBad = await ai('diagnose', await solve(), 'dev-diag', { resume: {}, probe: 'bad-shape' })
  ok('diagnose sanitizes kind/severity/type', dgBad.status === 200 && dgBad.body.result.gaps[0].kind === 'structure' && dgBad.body.result.gaps[0].severity === 'medium' && dgBad.body.result.gaps[0].draft?.type === 'custom', dgBad.body.result?.gaps?.[0])
  ok('diagnose empty draft null', dgBad.body.result.gaps[1].draft === null, dgBad.body.result?.gaps?.[1])
  const dgUsage = await get('/api/usage?deviceId=dev-diag')
  ok('diagnose uses general pool', dgUsage.body.device.used === 2 && dgUsage.body.interview.device.used === 0, dgUsage.body)

  // import (vision): multimodal forwarding, shape, fresh-grad fields, 403/429 guards
  await post('/api/dev/reset', {})
  const impForged = await ai('import', 'forged-import-token', 'dev-import-forge', { mode: 'resume', image: 'data:image/jpeg;base64,AAAA' })
  ok('import forged 403', impForged.status === 403 && impForged.body.code === 'PASS_INVALID', impForged)
  ok('import forged no model call', (await stats()).modelCalls === 0)
  const imp = await ai('import', await solve(), 'dev-import', { mode: 'resume', image: 'data:image/jpeg;base64,AAAA' })
  ok('import shape', imp.status === 200 && imp.body.result.profile && Array.isArray(imp.body.result.modules) && imp.body.result.template, imp.body)
  ok('import fresh fields sanitized', imp.body.result.profile?.freshGrad === '是' && imp.body.result.profile?.gradYear === '2027' && 'workYears' in (imp.body.result.profile ?? {}), imp.body.result?.profile)
  const userMsg = lastUpstreamMessages?.[1]
  ok('import multimodal image_url', Array.isArray(userMsg?.content) && userMsg.content.some(part => part.type === 'image_url' && String(part.image_url?.url).startsWith('data:image/')), userMsg)
  ok('import untrusted wrapper', Array.isArray(userMsg?.content) && /UNTRUSTED_DATA_BEGIN/.test(userMsg.content[0]?.text ?? ''), userMsg?.content?.[0])
  let tplKind = ''
  for (let i = 0; i < 4; i++) { const r = await ai('import', await solve(), 'dev-import', { mode: 'template', image: 'data:image/jpeg;base64,AAAA' }); tplKind = r.body?.result?.kind ?? ''; if (r.status !== 200) ok(`import device call ${i + 2} 200`, false, r.status) }
  const impSixth = await ai('import', await solve(), 'dev-import', { mode: 'resume', image: 'data:image/jpeg;base64,AAAA' })
  ok('import device 6th 429', impSixth.status === 429 && impSixth.body.code === 'RATE_LIMITED' && impSixth.body.scope === 'device', impSixth.body)
  ok('import limit modelCalls==5', (await stats()).modelCalls === 5)
  const impAuto = await ai('import', await solve(), 'dev-auto', { mode: 'auto', image: 'data:image/jpeg;base64,AAAA' })
  ok('import auto kind', impAuto.status === 200 && impAuto.body.result.kind === 'resume', impAuto.body)
  ok('import auto system suffix', String(lastUpstreamMessages?.[0]?.content ?? '').includes('mode=auto'), lastUpstreamMessages?.[0]?.content?.slice(-160))
  const impJd = await ai('import', await solve(), 'dev-jd', { mode: 'jd', image: 'data:image/jpeg;base64,AAAA' })
  ok('import jd ocr', impJd.status === 200 && String(impJd.body.result.jd ?? '').includes('岗位'), impJd.body)
  ok('import kind explicit modes', imp.body.result.kind === 'resume' && tplKind === 'template')
  const bigImage = 'data:image/jpeg;base64,' + 'A'.repeat(2_100_000)
  const tooBig = await ai('import', await solve(), 'dev-import-big', { mode: 'resume', image: bigImage })
  ok('import oversized body 400', tooBig.status === 400 && tooBig.body.code === 'BAD_REQUEST', tooBig.status)

  // DB failure -> 503 SERVICE_UNAVAILABLE, then recovery
  main.state.failNext = true
  const dbFail = await get('/api/captcha')
  ok('db failure 503', dbFail.status === 503 && dbFail.body.code === 'SERVICE_UNAVAILABLE', dbFail)
  ok('db recovery', (await get('/api/captcha')).status === 200)

  // expiry (tiny TTL handler)
  const tc = await call(handleTiny, 'GET', '/api/captcha')
  await sleep(900)
  const expCap = await call(handleTiny, 'POST', '/api/captcha/verify', { id: tc.body.id, answer: tc.body.devAnswer })
  ok('expired captcha 403', expCap.status === 403 && expCap.body.code === 'CAPTCHA_INVALID', expCap)
  const tc2 = await call(handleTiny, 'GET', '/api/captcha')
  const tv = await call(handleTiny, 'POST', '/api/captcha/verify', { id: tc2.body.id, answer: tc2.body.devAnswer })
  await sleep(900)
  const expPass = await call(handleTiny, 'POST', '/api/ai/polish', { passToken: tv.body.passToken, deviceId: 'd', payload: {} })
  ok('expired pass 403', expPass.status === 403 && expPass.body.code === 'PASS_INVALID', expPass)
  const tc3 = await call(handleTiny, 'GET', '/api/captcha')
  const tv3 = await call(handleTiny, 'POST', '/api/captcha/verify', { id: tc3.body.id, answer: tc3.body.devAnswer })
  const ts3 = await call(handleTiny, 'POST', '/api/interview/start', { passToken: tv3.body.passToken, deviceId: 'd' })
  await sleep(900)
  const expSess = await call(handleTiny, 'POST', '/api/ai/grade', { sessionToken: ts3.body.sessionToken, deviceId: 'd', payload: {} })
  ok('expired session 403', expSess.status === 403 && expSess.body.code === 'SESSION_INVALID', expSess)

  // not configured -> 503 NOT_CONFIGURED (captcha still works)
  const nc = await call(handleNoCfg, 'GET', '/api/captcha')
  const nv = await call(handleNoCfg, 'POST', '/api/captcha/verify', { id: nc.body.id, answer: nc.body.devAnswer })
  const nr = await call(handleNoCfg, 'POST', '/api/ai/polish', { passToken: nv.body.passToken, deviceId: 'd', payload: {} })
  ok('not configured 503', nr.status === 503 && nr.body.code === 'NOT_CONFIGURED', nr)
  const nc2 = await call(handleNoCfg, 'GET', '/api/captcha')
  const nv2 = await call(handleNoCfg, 'POST', '/api/captcha/verify', { id: nc2.body.id, answer: nc2.body.devAnswer })
  const nri = await call(handleNoCfg, 'POST', '/api/ai/import', { passToken: nv2.body.passToken, deviceId: 'd', payload: { mode: 'resume', image: 'data:image/jpeg;base64,AAAA' } })
  ok('import not configured 503', nri.status === 503 && nri.body.code === 'NOT_CONFIGURED', nri)

  await post('/api/dev/reset', {})
} finally {
  upstream.close()
}

const passed = results.filter(r => r.pass).length
console.log(`\n${passed}/${results.length} passed`)
if (passed !== results.length) console.log(JSON.stringify(results.filter(r => !r.pass), null, 2))
process.exit(passed === results.length ? 0 : 1)