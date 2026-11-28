// Assemble site-functions/ for Qoder Sites (functionDirectory upload root).
// Generated output only: edit sources under server/, then re-run this script.
// `_qoder/backend.mjs` is injected by the platform Worker at deploy time and is
// intentionally NOT packaged here.
import { cpSync, mkdirSync, rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'site-functions')

rmSync(out, { recursive: true, force: true })
mkdirSync(path.join(out, 'prompts'), { recursive: true })

const files = [
  ['server/core.mjs', 'core.mjs'],
  ['server/prompts/pack.mjs', 'prompts/pack.mjs'],
  ['server/prompts/corpus.mjs', 'prompts/corpus.mjs'],
  ['server/edge/store-db.mjs', 'store-db.mjs'],
  ['server/edge/handler.mjs', 'handler.mjs'],
  ['server/edge/index.ts', 'index.ts'],
]
for (const [src, dest] of files) cpSync(path.join(root, src), path.join(out, dest))

console.log(`[build-site-function] assembled ${files.length} files → site-functions/`)