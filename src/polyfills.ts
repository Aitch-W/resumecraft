// Runtime shims for the old Chromium/WebKit kernels embedded in WeChat (X5/XWeb),
// Quark (U4) and other in-app browsers. The bundle syntax is lowered to ES2015 by
// the build, but these APIs are missing at runtime on those kernels and would throw
// during initial render (blank screen). Every shim is feature-detected, so modern
// browsers keep their native implementations and pay only a typeof check.
//
// This module is imported first in main.tsx and must not reference `globalThis`
// directly (it is one of the things we polyfill).

const g: any = typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : {}

function def(obj: any, name: string, value: any) {
  if (obj && typeof obj[name] === 'undefined') {
    Object.defineProperty(obj, name, { value, writable: true, configurable: true, enumerable: false })
  }
}

// --- globals -------------------------------------------------------------
if (typeof g.globalThis === 'undefined') g.globalThis = g

def(g, 'queueMicrotask', (cb: () => void) => {
  Promise.resolve().then(cb).catch((err: unknown) => setTimeout(() => { throw err }, 0))
})

if (typeof g.requestIdleCallback !== 'function') {
  g.requestIdleCallback = (cb: any) => setTimeout(() => cb({ didTimeout: false, timeRemaining: () => 50 }), 1)
  g.cancelIdleCallback = (id: number) => clearTimeout(id)
}

// --- crypto.randomUUID (Chrome 92+) --------------------------------------
const cryptoObj: any = g.crypto || (g.crypto = {})
if (typeof cryptoObj.randomUUID !== 'function') {
  const hex: string[] = []
  for (let i = 0; i < 256; i++) hex.push((i + 0x100).toString(16).slice(1))
  def(cryptoObj, 'randomUUID', () => {
    const b = new Uint8Array(16)
    if (typeof cryptoObj.getRandomValues === 'function') cryptoObj.getRandomValues(b)
    else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256)
    b[6] = (b[6] & 0x0f) | 0x40
    b[8] = (b[8] & 0x3f) | 0x80
    return hex[b[0]] + hex[b[1]] + hex[b[2]] + hex[b[3]] + '-' + hex[b[4]] + hex[b[5]] + '-' +
      hex[b[6]] + hex[b[7]] + '-' + hex[b[8]] + hex[b[9]] + '-' + hex[b[10]] + hex[b[11]] +
      hex[b[12]] + hex[b[13]] + hex[b[14]] + hex[b[15]]
  })
}

// --- String / Array / TypedArray helpers ---------------------------------
def(String.prototype, 'replaceAll', function (this: string, search: any, replacement: any) {
  if (typeof search === 'string') return this.split(search).join(replacement)
  return this.replace(search, replacement)
})

const atImpl = function (this: any, n: number) {
  const len = this.length >>> 0
  let idx = Math.trunc(n) || 0
  if (idx < 0) idx += len
  if (idx < 0 || idx >= len) return undefined
  return this[idx]
}
def(Array.prototype, 'at', atImpl)
def(String.prototype, 'at', atImpl)
const typedArrayProto: any = Object.getPrototypeOf(Uint8Array.prototype)
if (typedArrayProto) def(typedArrayProto, 'at', atImpl)

def(String.prototype, 'padStart', function (this: string, target: number, pad?: string) {
  const s = String(this)
  const fill = pad === undefined ? ' ' : String(pad)
  if (s.length >= target || fill.length === 0) return s
  let out = ''
  while (out.length < target - s.length) out += fill
  return out.slice(0, target - s.length) + s
})
def(String.prototype, 'padEnd', function (this: string, target: number, pad?: string) {
  const s = String(this)
  const fill = pad === undefined ? ' ' : String(pad)
  if (s.length >= target || fill.length === 0) return s
  let out = ''
  while (out.length < target - s.length) out += fill
  return s + out.slice(0, target - s.length)
})

def(String.prototype, 'matchAll', function (this: string, regexp: RegExp) {
  const flags = regexp.flags.indexOf('g') >= 0 ? regexp.flags : regexp.flags + 'g'
  const re = new RegExp(regexp.source, flags)
  const results: any[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(String(this))) !== null) {
    results.push(m)
    if (m.index === re.lastIndex) re.lastIndex++
  }
  return results[Symbol.iterator]()
})

def(Array.prototype, 'flat', function (this: any[], depth?: number) {
  const d = depth === undefined ? 1 : Math.floor(Number(depth))
  const flatten = (arr: any[], level: number): any[] => {
    const out: any[] = []
    for (let i = 0; i < arr.length; i++) {
      if (i in arr) {
        const v = arr[i]
        if (level > 0 && Array.isArray(v)) out.push(...flatten(v, level - 1))
        else out.push(v)
      }
    }
    return out
  }
  return flatten(this, d)
})
def(Array.prototype, 'flatMap', function (this: any[], cb: any, thisArg?: any) {
  const out: any[] = []
  for (let i = 0; i < this.length; i++) {
    if (i in this) {
      const v = cb.call(thisArg, this[i], i, this)
      if (Array.isArray(v)) out.push(...v)
      else out.push(v)
    }
  }
  return out
})
def(Array.prototype, 'includes', function (this: any[], item: any, from?: number) {
  return this.indexOf(item, from) >= 0
})

def(Object, 'fromEntries', (entries: any) => {
  const obj: any = {}
  for (const pair of entries) obj[pair[0]] = pair[1]
  return obj
})
def(Object, 'entries', (obj: any) => Object.keys(obj).map(k => [k, obj[k]]))
def(Object, 'values', (obj: any) => Object.keys(obj).map(k => obj[k]))

// --- Promise helpers -----------------------------------------------------
def(Promise.prototype, 'finally', function (this: Promise<any>, onFinally: any) {
  return this.then(
    (value: any) => Promise.resolve(onFinally()).then(() => value),
    (reason: any) => Promise.resolve(onFinally()).then(() => { throw reason }),
  )
})
def(Promise, 'allSettled', (items: any) => Promise.all(
  Array.from(items, (item: any) => Promise.resolve(item).then(
    (value: any) => ({ status: 'fulfilled', value }),
    (reason: any) => ({ status: 'rejected', reason }),
  )),
))
def(Promise, 'any', (items: any) => new Promise((resolve, reject) => {
  const arr = Array.from(items)
  const errors: any[] = []
  let pending = arr.length
  if (pending === 0) { reject(new (g.AggregateError || Error)([], 'All promises were rejected')); return }
  arr.forEach((item: any, i: number) => Promise.resolve(item).then(resolve, (reason: any) => {
    errors[i] = reason
    if (--pending === 0) reject(new (g.AggregateError || Error)(errors, 'All promises were rejected'))
  }))
}))

// --- ResizeObserver (Chrome 64+) -----------------------------------------
// Width-driven layout (resume pagination, thumbnails) only needs an initial
// measure plus updates on viewport resize/orientation change.
if (typeof g.ResizeObserver !== 'function') {
  const RO = function (this: any, callback: any) {
    this._cb = callback
    this._els = []
    this._handler = () => this._check()
  }
  RO.prototype._check = function (this: any) {
    if (!this._els.length) return
    const entries = this._els.map((el: any) => ({ target: el, contentRect: el.getBoundingClientRect() }))
    this._cb(entries, this)
  }
  RO.prototype.observe = function (this: any, el: any) {
    if (this._els.indexOf(el) < 0) this._els.push(el)
    window.addEventListener('resize', this._handler)
    window.addEventListener('orientationchange', this._handler)
    setTimeout(() => this._check(), 0)
  }
  RO.prototype.unobserve = function (this: any, el: any) {
    this._els = this._els.filter((e: any) => e !== el)
  }
  RO.prototype.disconnect = function (this: any) {
    window.removeEventListener('resize', this._handler)
    window.removeEventListener('orientationchange', this._handler)
    this._els = []
  }
  g.ResizeObserver = RO
}

// --- IntersectionObserver (Chrome 51+) -----------------------------------
// Used only for scroll-reveal; if absent, reveal content immediately.
if (typeof g.IntersectionObserver !== 'function') {
  const IO = function (this: any, callback: any) { this._cb = callback }
  IO.prototype.observe = function (this: any, el: any) {
    setTimeout(() => this._cb([{ target: el, isIntersecting: true, intersectionRatio: 1 }], this), 0)
  }
  IO.prototype.unobserve = function () { /* no-op */ }
  IO.prototype.disconnect = function () { /* no-op */ }
  IO.prototype.takeRecords = function () { return [] }
  g.IntersectionObserver = IO
}

// --- aspect-ratio (Chrome 88+) -------------------------------------------
// Resume sheets and thumbnails derive their height from aspect-ratio; on older
// kernels that property is ignored and they collapse to zero height. Flag the root
// so the padding-top fallbacks in App.css apply. Modern browsers never get the class.
try {
  const supports = g.CSS && g.CSS.supports
  const ok = supports && (g.CSS.supports('aspect-ratio', '1 / 1') || g.CSS.supports('aspect-ratio: 1 / 1'))
  if (!ok && g.document && g.document.documentElement) {
    g.document.documentElement.className += ' no-aspect-ratio'
  }
} catch { /* CSS.supports unavailable: leave layout to the browser */ }

export {}