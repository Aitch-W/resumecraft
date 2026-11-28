// Sites Edge Function business handler. The AI gateway is anonymous: public visitors
// (e.g. competition judges) are gated by captcha + per-IP/per-device daily quotas, not
// by Qoder login, so requireUser is intentionally never called. core.mjs routes by the
// '/api' suffix, which survives the gateway's function-name rewrite and any provider
// stripping of '/functions/v1'. Unknown paths fall through to core's 404.
import { createCore } from './core.mjs'
import { createDbStore } from './store-db.mjs'
import * as pack from './prompts/pack.mjs'

export function application({ db, env }) {
  const core = createCore({ store: createDbStore({ db }), pack, env })
  return async ctx => {
    const request = ctx.request
    const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
    return core.handle(request, { ip })
  }
}
