import { createServer } from 'node:http'
import { writeFileSync } from 'node:fs'

createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', '*')
  if (req.method === 'OPTIONS') { res.end(); return }
  if (req.method === 'POST') {
    const chunks = []
    req.on('data', c => chunks.push(c))
    req.on('end', () => {
      const buf = Buffer.concat(chunks)
      const name = decodeURIComponent((req.url || '/save').replace(/^\//, '')) || 'out.pdf'
      writeFileSync(new URL(`../dev/${name.replace(/[^\w.-]/g, '_')}`, import.meta.url), buf)
      res.end(JSON.stringify({ ok: true, bytes: buf.length }))
      console.log('saved', name, buf.length)
    })
    return
  }
  res.end('ok')
}).listen(8795, () => console.log('pdf receiver on :8795'))