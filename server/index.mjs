// ResumeCraft AI gateway (Node adapter). Security logic lives in core.mjs, shared with the Sites Edge Function.
// Zero runtime dependencies. Platform key lives only here (env), never sent to the browser.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createCore, defaultEnv } from './core.mjs'
import { createMemoryStore } from './store-memory.mjs'
import * as pack from './prompts/pack.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT || 8787)
const USAGE_FILE = path.join(__dirname, 'usage.json')

let saveTimer = null
const store = createMemoryStore({
  onChange: usage => {
    if (saveTimer) return
    saveTimer = setTimeout(() => { saveTimer = null; try { fs.writeFileSync(USAGE_FILE, JSON.stringify(usage)) } catch {} }, 500)
  },
})
try { store.loadUsage(JSON.parse(fs.readFileSync(USAGE_FILE, 'utf8'))) } catch {}

const env = defaultEnv(process.env)
env.dev = env.dev || process.argv.includes('--dev')
const core = createCore({ store, pack, env })

const readRaw = req => new Promise((resolve, reject) => {
  const chunks = []
  let size = 0
  req.on('data', chunk => { size += chunk.length; if (size > 2_000_000) { reject(new Error('body too large')); req.destroy(); return } chunks.push(chunk) })
  req.on('end', () => resolve(Buffer.concat(chunks)))
  req.on('error', reject)
})

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || 'unknown'
  try {
    const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : await readRaw(req)
    const request = new Request(u, { method: req.method, headers: req.headers, body })
    const out = await core.handle(request, { ip })
    const headers = {}
    out.headers.forEach((v, k) => { headers[k] = v })
    res.writeHead(out.status, headers)
    res.end(Buffer.from(await out.arrayBuffer()))
  } catch (err) {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ code: 'BAD_REQUEST', message: err.message }))
  }
})

server.listen(PORT, () => {
  console.log(`[resumecraft-ai] listening on :${PORT} dev=${env.dev} configured=${Boolean(env.aiBaseUrl && env.aiApiKey)} limits ip=${env.limitIp}/day device=${env.limitDevice}/day`)
})