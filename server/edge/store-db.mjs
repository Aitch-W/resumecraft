// DB-backed store for the Sites Edge Function (function_backend access model).
// Captcha/pass tokens are single-use: an atomic conditional update flips consumed
// false->true, so only the request that wins the row lock receives it. Daily quotas
// use insertIfAbsent(used=1) then compare-and-set retry on unique conflict. Multiple
// SDK calls are not one transaction; the protected write itself rejects the race.
// Tables: app.rc_captcha, app.rc_pass, app.rc_usage, app.rc_session (see server/migrations).
export function createDbStore({ db }) {
  const iso = ms => new Date(ms).toISOString()
  const fail = r => {
    if (r && r.error) throw Object.assign(new Error(String(r.error.code || 'database_error')), { code: 'DB_ERROR', status: r.error.status || 503 })
    return (r && r.data) || []
  }
  let lastPrune = 0

  // Garbage collection is best-effort and throttled; expiry/consumed are enforced on
  // read regardless, so a prune failure must never break a request.
  async function gc(table, apply) {
    try { const q = db.from(table).delete(); apply(q); fail(await q) } catch { /* ignore */ }
  }

  return {
    async putCaptcha(id, rec) {
      fail(await db.from('rc_captcha').insert({ id, answer: rec.answer, consumed: false, expires_at: iso(rec.exp) }))
    },
    async takeCaptcha(id) {
      const data = fail(await db.from('rc_captcha').update({ consumed: true }).eq('id', id).eq('consumed', false).select('answer,expires_at'))
      return data.length ? { answer: data[0].answer, exp: Date.parse(data[0].expires_at) } : null
    },
    async putPass(token, rec) {
      fail(await db.from('rc_pass').insert({ token, consumed: false, expires_at: iso(rec.exp) }))
    },
    async takePass(token) {
      const data = fail(await db.from('rc_pass').update({ consumed: true }).eq('token', token).eq('consumed', false).select('expires_at'))
      return data.length ? { exp: Date.parse(data[0].expires_at) } : null
    },
    async putSession(token, rec) {
      fail(await db.from('rc_session').insert({ token, device: rec.device, remaining: rec.remaining, expires_at: iso(rec.exp) }))
    },
    // Reserve one grade atomically: read remaining>0 then compare-and-set decrement.
    // Only the request that wins the CAS receives the slot; exhausted/expired reads null.
    async takeSession(token) {
      for (let i = 0; i < 8; i++) {
        const cur = fail(await db.from('rc_session').select('device,remaining,expires_at').eq('token', token).limit(1))
        if (!cur.length || cur[0].remaining <= 0) return null
        const upd = await db.from('rc_session').update({ remaining: cur[0].remaining - 1 }).eq('token', token).eq('remaining', cur[0].remaining).select('device,remaining,expires_at')
        if (!upd.error && upd.data && upd.data.length) {
          const r = upd.data[0]
          return { device: r.device, remaining: r.remaining, exp: Date.parse(r.expires_at) }
        }
      }
      throw Object.assign(new Error('session_update_conflict'), { code: 'DB_ERROR', status: 503 })
    },
    async getUsage(day, scope, key) {
      const data = fail(await db.from('rc_usage').select('used').eq('day', day).eq('scope', scope).eq('scope_key', key).limit(1))
      return data.length ? data[0].used : 0
    },
    async incrUsage(day, scope, key) {
      const ins = await db.from('rc_usage').insertIfAbsent({ day, scope, scope_key: key, used: 1 }, { onConflict: 'day,scope,scope_key' }).select('used')
      if (ins.error) fail(ins)
      if (ins.data && ins.data.length) return ins.data[0].used
      for (let i = 0; i < 8; i++) {
        const cur = fail(await db.from('rc_usage').select('used').eq('day', day).eq('scope', scope).eq('scope_key', key).limit(1))
        const used = cur.length ? cur[0].used : 0
        const upd = await db.from('rc_usage').update({ used: used + 1, updated_at: iso(Date.now()) }).eq('day', day).eq('scope', scope).eq('scope_key', key).eq('used', used).select('used')
        if (!upd.error && upd.data && upd.data.length) return upd.data[0].used
      }
      throw Object.assign(new Error('quota_update_conflict'), { code: 'DB_ERROR', status: 503 })
    },
    async reset() {
      fail(await db.from('rc_captcha').delete().neq('id', '00000000-0000-0000-0000-000000000000'))
      fail(await db.from('rc_pass').delete().neq('token', '00000000-0000-0000-0000-000000000000'))
      fail(await db.from('rc_session').delete().neq('token', '00000000-0000-0000-0000-000000000000'))
      fail(await db.from('rc_usage').delete().neq('scope', '__none__'))
    },
    async prune(now) {
      if (now - lastPrune < 30000) return
      lastPrune = now
      const cutoff = iso(now)
      await gc('rc_captcha', q => q.lt('expires_at', cutoff))
      await gc('rc_pass', q => q.lt('expires_at', cutoff))
      await gc('rc_session', q => q.lt('expires_at', cutoff))
    },
  }
}
