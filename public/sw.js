// ResumeCraft service worker.
//
// Strict in-app WebViews (WeChat X5 / Quark U4) aggressively cache the page shell.
// The previous cache-first-for-everything strategy pinned an old index.html (and the
// pre-fix broken bundle it referenced) forever, so a redeploy never reached the phone.
//
// New strategy:
//   - HTML / navigation: network-first (force reload from origin), fall back to cache
//     only when offline. New deploys always win; offline still opens the last shell.
//   - Hashed static assets under /assets/: cache-first. A content change yields a new
//     hash and a new URL, so a cache hit is always the correct immutable file.
//   - /api and /functions (AI gateway, captcha, usage, health): never cached. A cached
//     captcha is already consumed and would loop 403s.
//   - Bump BUILD on every shell change. activate deletes any cache whose name is not
//     the current BUILD, evicting the stale (pre-fix) v2 cache on the first update.
//
// Written ES5/ES2015-style: this runs in the WebView's own engine, where the page
// polyfills in src/polyfills.ts are NOT loaded. Avoid Promise.allSettled and friends.
const BUILD = 'v3'
const RUNTIME = 'resumecraft-' + BUILD
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg']

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(RUNTIME).then(cache =>
      Promise.all(SHELL.map(url => cache.add(new Request(url, { cache: 'reload' })).catch(() => {})))
    ).then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== RUNTIME).map(key => caches.delete(key)))
    ).then(() => self.clients.claim())
  )
})

// Clone synchronously before the response is consumed by respondWith, then store async.
function stash(request, response) {
  const copy = response.clone()
  caches.open(RUNTIME).then(cache => cache.put(request, copy)).catch(() => {})
}

function isApi(pathname) {
  return pathname.indexOf('/api/') !== -1 || pathname.indexOf('/functions/') === 0
}
function isAsset(pathname) {
  return pathname.indexOf('/assets/') === 0
}
// HashRouter keeps routes in the URL hash, so navigations all resolve to "/".
function isShell(request, pathname) {
  return request.mode === 'navigate' || pathname === '/' || pathname.slice(-5) === '.html'
}

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (isApi(url.pathname)) return

  if (isAsset(url.pathname)) {
    event.respondWith(
      caches.match(request).then(hit => hit || fetch(request).then(response => {
        if (response.ok) stash(request, response)
        return response
      }))
    )
    return
  }

  if (isShell(request, url.pathname)) {
    event.respondWith(
      fetch(new Request(request, { cache: 'reload' })).then(response => {
        stash(request, response)
        return response
      }).catch(() =>
        caches.match(request).then(hit => hit || caches.match('/index.html'))
      )
    )
    return
  }

  // manifest / icon / other same-origin GETs: network-first with cache fallback offline.
  event.respondWith(
    fetch(request).then(response => {
      if (response.ok) stash(request, response)
      return response
    }).catch(() => caches.match(request))
  )
})

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})
