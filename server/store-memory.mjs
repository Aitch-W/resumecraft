export function createMemoryStore({ onChange } = {}) {
  const captchas = new Map()
  const passes = new Map()
  const sessions = new Map()
  const usage = new Map()
  const touch = () => onChange?.(Object.fromEntries(usage))
  return {
    loadUsage(obj) { for (const [k, v] of Object.entries(obj || {})) usage.set(k, v) },
    async putCaptcha(id, rec) { captchas.set(id, rec) },
    async takeCaptcha(id) { const r = captchas.get(id); captchas.delete(id); return r ?? null },
    async putPass(token, rec) { passes.set(token, rec) },
    async takePass(token) { const r = passes.get(token); passes.delete(token); return r ?? null },
    async putSession(token, rec) { sessions.set(token, rec) },
    // Atomic reserve: decrement remaining only while > 0, so concurrent grades cannot
    // overdraw the round and an exhausted session reads as null (403 upstream).
    async takeSession(token) {
      const r = sessions.get(token)
      if (!r || r.remaining <= 0) return null
      r.remaining -= 1
      return { ...r }
    },
    async getUsage(day, scope, key) { return usage.get(`${day}|${scope}|${key}`) || 0 },
    async incrUsage(day, scope, key) {
      const k = `${day}|${scope}|${key}`
      const n = (usage.get(k) || 0) + 1
      usage.set(k, n)
      touch()
      return n
    },
    async reset() { usage.clear(); captchas.clear(); passes.clear(); sessions.clear(); touch() },
    async prune(now) {
      for (const [k, v] of captchas) if (v.exp < now) captchas.delete(k)
      for (const [k, v] of passes) if (v.exp < now) passes.delete(k)
      for (const [k, v] of sessions) if (v.exp < now) sessions.delete(k)
    },
  }
}