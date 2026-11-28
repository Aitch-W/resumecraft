// Sites Edge Function entry (logical name `app`, runtime edge, artifact v2).
// `_qoder/backend.mjs` is injected by the platform Worker at deployment; it is never
// packaged here. The database credential is platform-managed (QODER_DATABASE) and the
// AI key/base/model are application Secrets read via Deno.env, never sent to the browser.
import { createDatabaseClient, createSiteContext, errorResponse } from './_qoder/backend.mjs'
import { application } from './handler.mjs'
import { defaultEnv } from './core.mjs'

const env = defaultEnv({
  RC_DEV: Deno.env.get('RC_DEV'),
  AI_BASE_URL: Deno.env.get('AI_BASE_URL'),
  AI_API_KEY: Deno.env.get('AI_API_KEY'),
  AI_MODEL: Deno.env.get('AI_MODEL'),
})

const handle = application({ db: createDatabaseClient(), env })

Deno.serve(async (request: Request) => {
  let context
  try {
    context = createSiteContext(request)
    return await handle(context)
  } catch (error) {
    return errorResponse(error, context?.requestId)
  }
})
